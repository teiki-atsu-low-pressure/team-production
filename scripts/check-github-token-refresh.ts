// 期限切れのユーザーアクセストークンを更新する処理（getValidGitHubUserToken）を確かめる。
//
// DB は本物の Supabase を使い、テスト用ユーザーを作って最後に消す。
// GitHub へのトークン更新リクエストだけを偽の返事に差し替える（Supabase への通信はそのまま通す）。
// GITHUB_APP_CLIENT_ID などが .env.local にあれば、最後に本物の GitHub に無効なリフレッシュトークンを送り、
// 「連携し直しが必要」と判定されるエラーが返ることも確かめる。
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

import { getSupabase } from "../lib/supabase.ts";
import {
  GitHubTokenError,
  refreshGitHubToken,
  type GitHubUserToken,
} from "../lib/github-oauth.ts";
import {
  getGitHubUserToken,
  getValidGitHubUserToken,
  saveGitHubUserToken,
  updateGitHubUserToken,
  isExpiringSoon,
  isRefreshTokenExpired,
} from "../lib/github-user-token.ts";

const TOKEN_URL = "https://github.com/login/oauth/access_token";
const HOUR = 60 * 60 * 1000;

const hasRealOAuthConfig = Boolean(
  process.env.GITHUB_APP_CLIENT_ID &&
  process.env.GITHUB_APP_CLIENT_SECRET &&
  process.env.GITHUB_APP_CALLBACK_URL,
);

/** 今からの時間（ミリ秒）を ISO 形式の日時にする */
function fromNow(ms: number): string {
  return new Date(Date.now() + ms).toISOString();
}

function makeToken(
  name: string,
  accessExpiresIn: number,
  refreshExpiresIn = 180 * 24 * HOUR,
): GitHubUserToken {
  return {
    accessToken: `${name}-access-token`,
    refreshToken: `${name}-refresh-token`,
    expiresAt: fromNow(accessExpiresIn),
    refreshTokenExpiresAt: fromNow(refreshExpiresIn),
  };
}

/** GitHub がトークン更新に成功したときの返事 */
function refreshedResponse(name: string): Response {
  return Response.json({
    access_token: `${name}-access-token`,
    refresh_token: `${name}-refresh-token`,
    expires_in: 28800,
    refresh_token_expires_in: 15897600,
  });
}

const originalFetch = globalThis.fetch;
let tokenRequests: URLSearchParams[] = [];

/** GitHub へのトークン更新リクエストだけを handler で答え、ほかの通信はそのまま通す */
function mockGitHubToken(handler: () => Response | Promise<Response>): void {
  tokenRequests = [];
  globalThis.fetch = async (input, init) => {
    const url = input instanceof Request ? input.url : String(input);
    if (url === TOKEN_URL) {
      tokenRequests.push(new URLSearchParams(String(init?.body)));
      return handler();
    }
    return originalFetch(input, init);
  };
}

async function main(): Promise<void> {
  if (!hasRealOAuthConfig) {
    // 偽の返事で確かめる間は、値の中身は使われない
    process.env.GITHUB_APP_CLIENT_ID ??= "test-client-id";
    process.env.GITHUB_APP_CLIENT_SECRET ??= "test-client-secret";
    process.env.GITHUB_APP_CALLBACK_URL ??= "http://localhost:3000/callback";
  }

  const supabase = getSupabase();
  const userId = `github-token-refresh-check-${randomUUID()}`;
  let created = false;

  /** テスト用ユーザーのトークンを、指定した状態にする */
  async function setToken(token: GitHubUserToken): Promise<void> {
    await supabase.from("github_user_tokens").delete().eq("user_id", userId);
    await saveGitHubUserToken(userId, 123456789, token);
  }

  try {
    const { error } = await supabase.from("users").insert({ id: userId });
    if (error) {
      throw new Error("テスト用ユーザーの作成に失敗しました");
    }
    created = true;

    // 未連携
    mockGitHubToken(() => {
      throw new Error("GitHub に問い合わせてはいけない");
    });
    assert.deepEqual(await getValidGitHubUserToken(userId), {
      status: "not_linked",
    });
    console.log("OK: 未連携なら not_linked が返る");

    // 期限まで余裕がある
    await setToken(makeToken("fresh", 8 * HOUR));
    assert.deepEqual(await getValidGitHubUserToken(userId), {
      status: "ok",
      accessToken: "fresh-access-token",
    });
    assert.equal(tokenRequests.length, 0);
    console.log("OK: 期限まで余裕があれば、更新せずにそのまま返す");

    // 期限まで 5 分を切っている → 更新して DB を書き換える
    await setToken(makeToken("old", 60 * 1000));
    mockGitHubToken(() => refreshedResponse("new"));
    assert.deepEqual(await getValidGitHubUserToken(userId), {
      status: "ok",
      accessToken: "new-access-token",
    });
    assert.equal(tokenRequests.length, 1);
    assert.equal(tokenRequests[0].get("grant_type"), "refresh_token");
    assert.equal(tokenRequests[0].get("refresh_token"), "old-refresh-token");
    const saved = await getGitHubUserToken(userId);
    assert.ok(saved);
    assert.equal(saved.accessToken, "new-access-token");
    assert.equal(saved.refreshToken, "new-refresh-token");
    assert.ok(Date.parse(saved.expiresAt) > Date.now() + 7 * HOUR);
    console.log("OK: 期限が近ければ更新し、新しいトークンを DB に書き戻す");

    // すでに期限切れ → 同じく更新する
    await setToken(makeToken("expired", -HOUR));
    mockGitHubToken(() => refreshedResponse("new2"));
    assert.deepEqual(await getValidGitHubUserToken(userId), {
      status: "ok",
      accessToken: "new2-access-token",
    });
    console.log("OK: 期限切れなら更新する");

    // リフレッシュトークンも期限切れ → GitHub に問い合わせずに連携し直し
    await setToken(makeToken("dead", -HOUR, -HOUR));
    mockGitHubToken(() => {
      throw new Error("GitHub に問い合わせてはいけない");
    });
    assert.deepEqual(await getValidGitHubUserToken(userId), {
      status: "relink_required",
    });
    console.log("OK: リフレッシュトークンも切れていれば relink_required");

    // GitHub がリフレッシュトークンを断った（取り消し済みなど）→ 連携し直し
    await setToken(makeToken("revoked", -HOUR));
    mockGitHubToken(() => Response.json({ error: "bad_refresh_token" }));
    assert.deepEqual(await getValidGitHubUserToken(userId), {
      status: "relink_required",
    });
    console.log("OK: GitHub が bad_refresh_token を返したら relink_required");

    // 同時に届いた別のリクエストが先に更新していた → DB の新しいトークンを使う
    await setToken(makeToken("race", -HOUR));
    mockGitHubToken(async () => {
      await updateGitHubUserToken(userId, makeToken("other", 8 * HOUR));
      return Response.json({ error: "bad_refresh_token" });
    });
    assert.deepEqual(await getValidGitHubUserToken(userId), {
      status: "ok",
      accessToken: "other-access-token",
    });
    console.log("OK: 先に別のリクエストが更新していたら、そのトークンを使う");

    // DBへの保存が遅れている場合の競合確認
    await setToken(makeToken("delayed-race", -HOUR));

    let finishSave: Promise<void> | undefined;

    mockGitHubToken(() => {
      finishSave = (async () => {
        await new Promise<void>((resolve) => setTimeout(resolve, 500));

        await updateGitHubUserToken(userId, makeToken("delayed-new", 8 * HOUR));
      })();

      return Response.json({
        error: "bad_refresh_token",
      });
    });

    try {
      assert.deepEqual(await getValidGitHubUserToken(userId), {
        status: "ok",
        accessToken: "delayed-new-access-token",
      });
    } finally {
      await finishSave;
    }

    assert.equal(tokenRequests.length, 1);

    assert.equal(
      (await getGitHubUserToken(userId))?.refreshToken,
      "delayed-new-refresh-token",
    );

    console.log("OK: DB保存が遅れても再連携と誤判定しない");

    // 更新待機中に連携情報が削除された場合
    await setToken(makeToken("delayed-delete", -HOUR));

    let finishDelete: Promise<void> | undefined;

    mockGitHubToken(() => {
      finishDelete = (async () => {
        await new Promise<void>((resolve) => setTimeout(resolve, 500));

        const { error } = await supabase
          .from("github_user_tokens")
          .delete()
          .eq("user_id", userId);

        if (error) {
          throw new Error("テスト用トークンの削除に失敗しました");
        }
      })();

      return Response.json({
        error: "bad_refresh_token",
      });
    });

    try {
      assert.deepEqual(await getValidGitHubUserToken(userId), {
        status: "not_linked",
      });
    } finally {
      await finishDelete;
    }

    assert.equal(tokenRequests.length, 1);
    assert.equal(await getGitHubUserToken(userId), null);

    console.log("OK: 更新待機中に連携が削除されたら not_linked が返る");

    //自動更新中に別の処理がトークンを更新した場合
    await setToken(makeToken("before-relink", -HOUR));

    mockGitHubToken(async () => {
      await updateGitHubUserToken(userId, makeToken("relinked", 8 * HOUR));
      return refreshedResponse("old-refresh-result");
    });

    assert.deepEqual(await getValidGitHubUserToken(userId), {
      status: "ok",
      accessToken: "relinked-access-token",
    });

    assert.equal(tokenRequests.length, 1);

    const relinked = await getGitHubUserToken(userId);

    assert.ok(relinked);
    assert.equal(relinked.accessToken, "relinked-access-token");
    assert.equal(relinked.refreshToken, "relinked-refresh-token");

    console.log("OK: 自動更新中に保存された新しいトークンを上書きしない");

    //自動更新中に連携情報が削除された場合
    await setToken(makeToken("before-delete", -HOUR));

    mockGitHubToken(async () => {
      const { error } = await supabase
        .from("github_user_tokens")
        .delete()
        .eq("user_id", userId);

      if (error) {
        throw new Error("テスト用トークンの削除に失敗しました");
      }
      return refreshedResponse("delete-refresh-result");
    });

    assert.deepEqual(await getValidGitHubUserToken(userId), {
      status: "not_linked",
    });

    assert.equal(await getGitHubUserToken(userId), null);
    console.log("OK: 自動更新中に連携情報が削除された場合は not_linked が返る");

    //自動更新中に別の期限切れトークンに変更された場合
    await setToken(makeToken("before-expires-change", -HOUR));

    mockGitHubToken(async () => {
      await updateGitHubUserToken(
        userId,
        makeToken("changed-expired", -HOUR, -HOUR),
      );
      return refreshedResponse("expired-refresh-result");
    });
    assert.deepEqual(await getValidGitHubUserToken(userId), {
      status: "relink_required",
    });

    const changedExpired = await getGitHubUserToken(userId);

    assert.ok(changedExpired);
    assert.equal(changedExpired.accessToken, "changed-expired-access-token");
    assert.equal(changedExpired.refreshToken, "changed-expired-refresh-token");

    console.log(
      "OK: 変更後の期限切れトークンを上書きせず relink_required が返る",
    );

    // 通信の失敗 → 連携し直しにはせず、エラーにする
    await setToken(makeToken("network", -HOUR));
    mockGitHubToken(() => new Response(null, { status: 502 }));
    await assert.rejects(() => getValidGitHubUserToken(userId));
    assert.equal(
      (await getGitHubUserToken(userId))?.refreshToken,
      "network-refresh-token",
    );
    console.log("OK: 通信の失敗はエラーになり、保存済みのトークンは消えない");

    // アプリの設定の誤りなど、ほかの理由で断られた → 連携し直しにはせず、エラーにする
    mockGitHubToken(() =>
      Response.json({ error: "incorrect_client_credentials" }),
    );
    await assert.rejects(() => getValidGitHubUserToken(userId), {
      name: "GitHubTokenError",
      code: "incorrect_client_credentials",
    });
    console.log("OK: bad_refresh_token 以外で断られたらエラーになる");
  } finally {
    globalThis.fetch = originalFetch;
    if (created) {
      // github_user_tokens は on delete cascade で一緒に消える
      await supabase.from("users").delete().eq("id", userId);
    }
  }

  if (hasRealOAuthConfig) {
    await assert.rejects(
      () => refreshGitHubToken("gitbuddy-invalid-refresh-token"),
      (error) =>
        error instanceof GitHubTokenError && error.code === "bad_refresh_token",
    );
    console.log(
      "OK: 本物の GitHub も、無効なリフレッシュトークンに bad_refresh_token を返す",
    );
  } else {
    console.log(
      "SKIP: GITHUB_APP_CLIENT_ID などがないため、本物の GitHub での確認は飛ばした",
    );
  }
  // 不正なアクセストークン有効期限
  assert.equal(isExpiringSoon("invalid-date"), true);
  console.log("OK: 不正なアクセス有効期限は更新対象になる");

  // 空文字のアクセストークン有効期限
  assert.equal(isExpiringSoon(""), true);
  console.log("OK: 空文字のアクセス有効期限は更新対象になる");

  // 不正なリフレッシュトークン有効期限
  assert.equal(isRefreshTokenExpired("invalid-date"), true);
  console.log("OK: 不正なリフレッシュ有効期限を検出する");

  // 空文字のリフレッシュトークン有効期限
  assert.equal(isRefreshTokenExpired(""), true);
  console.log("OK: 空文字のリフレッシュ有効期限を検出する");

  // 正常な未来の有効期限
  assert.equal(isExpiringSoon(fromNow(HOUR)), false);
  assert.equal(isRefreshTokenExpired(fromNow(HOUR)), false);
  console.log("OK: 正常な未来の有効期限を正しく判定する");

  // 正常な過去の有効期限
  assert.equal(isExpiringSoon(fromNow(-HOUR)), true);
  assert.equal(isRefreshTokenExpired(fromNow(-HOUR)), true);
  console.log("OK: 期限切れの日時を正しく判定する");

  // 更新期限5分の前後を確認
  assert.equal(isExpiringSoon(fromNow(4 * 60 * 1000)), true);
  assert.equal(isExpiringSoon(fromNow(6 * 60 * 1000)), false);
  console.log("OK: 更新期限5分の前後を正しく判定する");

  console.log("すべてOK");
}

main().catch((error: unknown) => {
  console.error("NG:", error);
  process.exitCode = 1;
});
