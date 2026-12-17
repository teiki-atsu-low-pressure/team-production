import assert from "node:assert/strict";
import { NextRequest, NextResponse } from "next/server.js";
import { handleGitHubCallback } from "../lib/github-callback.ts";
import type { GitHubUserToken } from "../lib/github-oauth.ts";

//コールバック処理で使用する外部関数の型
type Dependencies = Parameters<typeof handleGitHubCallback>[1];

//テスト用ユーザー情報
const USER_ID = "test-user";
const GITHUB_USER_ID = 123456;
const INSTALLATION_ID = 654321;
const INSTALL_URL = "https://github.com/apps/gitbuddy-team/installations/new";

//テスト用の認証情報
const STATE = "test-state";
const CODE = "test-code";
const CODE_VERIFIER = "test-code-verifier";
const ATTEMPT_ID = "12345678-1234-4123-8123-123456789abc";

//テスト用のトークン
const TOKEN: GitHubUserToken = {
  accessToken: "test-access-token",
  refreshToken: "test-refresh-token",
  expiresAt: new Date(Date.now() + 3600000).toISOString(),
  refreshTokenExpiresAt: new Date(Date.now() + 86400000).toISOString(),
};

//認証用cookieの名前
const COOKIE_NAMES = [
  "github_oauth_state",
  "github_oauth_verifier",
  "github_oauth_user_id",
  "github_oauth_attempt_id",
];

//テスト用のリクエストを作成
function createRequest(
  query = `code=${CODE}&state=${STATE}`,
  cookies = [
    `github_oauth_state=${STATE}`,
    `github_oauth_verifier=${CODE_VERIFIER}`,
    `github_oauth_user_id=${USER_ID}`,
    `github_oauth_attempt_id=${ATTEMPT_ID}`,
  ].join("; "),
): NextRequest {
  return new NextRequest(`http://localhost:3000/api/github/callback?${query}`, {
    headers: {
      Cookie: cookies,
    },
  });
}

//外部関数のモックを作成
function createDependencies(overrides: Partial<Dependencies> = {}) {
  //外部関数の呼び出し履歴
  const calls: string[] = [];

  //テスト中に発生した引数の不一致を記録
  const argumentErrors: unknown[] = [];

  function verify(check: () => void) {
    try {
      check();
    } catch (error) {
      argumentErrors.push(error);
    }
  }
  const defaults: Dependencies = {
    //認証情報の一時保存を再現
    savePendingGitHubConnection: async (
      userId,
      githubUserId,
      token,
      attemptId,
    ) => {
      verify(() => {
        assert.equal(userId, USER_ID);
        assert.equal(githubUserId, GITHUB_USER_ID);
        assert.deepEqual(token, TOKEN);
        assert.equal(attemptId, ATTEMPT_ID);
      });
    },
    //インストール画面のURLを再現
    getGitHubInstallUrl: () => INSTALL_URL,
    //Clerkのログイン情報を再現
    auth: async () => ({
      userId: USER_ID,
    }),
    //未連携のユーザー再現
    getLinkedGitHubUserId: async (userId) => {
      verify(() => assert.equal(userId, USER_ID));
      return null;
    },

    //トークンの取得を再現
    exchangeGitHubCode: async (code, codeVerifier) => {
      verify(() => {
        assert.equal(code, CODE);
        assert.equal(codeVerifier, CODE_VERIFIER);
      });
      return TOKEN;
    },
    //GitHubユーザー情報の取得を再現
    fetch: async (input, init) => {
      verify(() => {
        assert.equal(String(input), "https://api.github.com/user");
        const headers = new Headers(init?.headers);

        assert.equal(
          headers.get("Authorization"),
          `Bearer ${TOKEN.accessToken}`,
        );
        assert.equal(headers.get("Accept"), "application/vnd.github+json");
      });
      return Response.json({
        id: GITHUB_USER_ID,
      });
    },
    //Installation IDの取得を再現
    findUserInstallationId: async (accessToken, githubUserId) => {
      verify(() => {
        assert.equal(accessToken, TOKEN.accessToken);
        assert.equal(githubUserId, GITHUB_USER_ID);
      });
      return INSTALLATION_ID;
    },
    //正式なGitHub連携情報の保存を再現
    completePendingGitHubConnection: async (
      userId,
      attemptId,
      installationId,
    ) => {
      verify(() => {
        assert.equal(userId, USER_ID);
        assert.equal(attemptId, ATTEMPT_ID);
        assert.equal(installationId, INSTALLATION_ID);
      });

      return true;
    },
  };
  const functions = {
    ...defaults,
    ...overrides,
  };
  //外部関数の呼び出し順序を記録
  const dependencies: Dependencies = {
    savePendingGitHubConnection: async (
      userId,
      githubUserId,
      token,
      attemptId,
    ) => {
      calls.push("savePendingGitHubConnection");

      await functions.savePendingGitHubConnection(
        userId,
        githubUserId,
        token,
        attemptId,
      );
    },
    getGitHubInstallUrl: () => {
      calls.push("getGitHubInstallUrl");
      return functions.getGitHubInstallUrl();
    },
    auth: async () => {
      calls.push("auth");
      return functions.auth();
    },
    getLinkedGitHubUserId: async (...args) => {
      calls.push("getLinkedGitHubUserId");
      return functions.getLinkedGitHubUserId(...args);
    },

    exchangeGitHubCode: async (...args) => {
      calls.push("exchangeGitHubCode");
      return functions.exchangeGitHubCode(...args);
    },
    fetch: async (...args) => {
      calls.push("fetch");
      return functions.fetch(...args);
    },
    findUserInstallationId: async (...args) => {
      calls.push("findUserInstallationId");
      return functions.findUserInstallationId(...args);
    },
    completePendingGitHubConnection: async (...args) => {
      calls.push("completePendingGitHubConnection");
      return functions.completePendingGitHubConnection(...args);
    },
  };
  return {
    dependencies,
    calls,
    argumentErrors,
  };
}
//認証用Cookieが削除されているか確認
function checkCookies(response: NextResponse) {
  for (const name of COOKIE_NAMES) {
    const cookie = response.cookies.get(name);
    assert.ok(cookie);
    assert.equal(cookie.value, "");
    assert.equal(cookie.maxAge, 0);
    assert.equal(cookie.path, "/api/github/callback");
    assert.equal(cookie.httpOnly, true);
    assert.equal(cookie.sameSite, "lax");
    assert.equal(cookie.secure ?? false, process.env.NODE_ENV === "production");
  }
}
//エラーレスポンスを確認
async function checkError(
  response: NextResponse,
  status: number,
  message: string,
  shouldClearCookies = true,
) {
  assert.equal(response.status, status);

  const body = await response.json();

  assert.deepEqual(body, {
    error: message,
  });

  //エラー時に画面遷移しないことを確認
  assert.equal(response.headers.get("location"), null);

  if (shouldClearCookies) {
    checkCookies(response);
  } else {
    for (const name of COOKIE_NAMES) {
      assert.equal(response.cookies.get(name), undefined);
    }

    assert.equal(response.headers.get("set-cookie"), null);
  }
} //異常系のテストを実行
async function testError(
  name: string,
  request: NextRequest,
  overrides: Partial<Dependencies>,
  status: number,
  message: string,
  expectedCalls: string[],
  shouldClearCookies = true,
) {
  const { dependencies, calls, argumentErrors } = createDependencies(overrides);

  const response = await handleGitHubCallback(request, dependencies);

  await checkError(response, status, message, shouldClearCookies);

  //外部関数の呼び出し順序を確認
  assert.deepEqual(calls, expectedCalls);

  //外部関数に正しい引数が渡されたか確認
  assert.deepEqual(argumentErrors, []);

  console.log(`OK: ${name}`);
}
//GitHub Appのインストール画面への遷移を確認
async function testInstallRedirect(
  name: string,
  overrides: Partial<Dependencies>,
) {
  const { dependencies, calls, argumentErrors } = createDependencies(overrides);

  const response = await handleGitHubCallback(createRequest(), dependencies);

  //インストール画面へのリダイレクトを確認
  assert.equal(response.status, 307);
  assert.equal(response.headers.get("location"), INSTALL_URL);

  //連携情報の保存・更新が実行されていないことを確認
  assert.deepEqual(calls, [
    "auth",
    "getLinkedGitHubUserId",
    "exchangeGitHubCode",
    "fetch",
    "findUserInstallationId",
    "savePendingGitHubConnection",
    "getGitHubInstallUrl",
  ]);

  //認証用Cookieの削除を確認
  checkCookies(response);
  assert.deepEqual(argumentErrors, []);

  console.log(`OK: ${name}`);
}
async function main(): Promise<void> {
  //1.未ログイン
  await testError(
    "未ログインのユーザーを拒否する",
    createRequest(),
    {
      auth: async () => ({
        userId: null,
      }),
    },
    401,
    "ログインが必要です",
    ["auth"],
    false,
  );

  //2.GitHub認証のキャンセル
  await testError(
    "正当なGitHub認証のキャンセルを検出する",
    createRequest(`error=access_denied&state=${STATE}`),
    {},
    400,
    "GitHub認証がキャンセルされました",
    ["auth"],
    true,
  );

  //2-1.キャンセル時のstate不足
  await testError(
    "stateがないキャンセルではCookieを削除しない",
    createRequest("error=access_denied"),
    {},
    400,
    "認証に必要な情報がありません",
    ["auth"],
    false,
  );

  //2-2.キャンセル時のstate不一致
  await testError(
    "stateが一致しないキャンセルではCookieを削除しない",
    createRequest("error=access_denied&state=invalid-state"),
    {},
    400,
    "認証情報が一致しません",
    ["auth"],
    false,
  );

  //2-3.キャンセル時のCookie不足
  await testError(
    "保存されたstateがないキャンセルではCookieを削除しない",
    createRequest(`error=access_denied&state=${STATE}`, ""),
    {},
    400,
    "認証に必要な情報がありません",
    ["auth"],
    false,
  );

  //2-4.キャンセル時のユーザーID不一致
  await testError(
    "ユーザーIDが異なるキャンセルではCookieを削除しない",
    createRequest(`error=access_denied&state=${STATE}`),
    {
      auth: async () => ({
        userId: "different-user",
      }),
    },
    403,
    "ユーザー情報が一致しません",
    ["auth"],
    false,
  );

  //3.認証情報の不足
  await testError(
    "認可コードの不足を検出する",
    createRequest(`state=${STATE}`),
    {},
    400,
    "認証に必要な情報がありません",
    ["auth"],
  );

  //4.Cookieの不足
  await testError(
    "認証用Cookieの不足を検出する",
    createRequest(`code=${CODE}&state=${STATE}`, ""),
    {},
    400,
    "認証に必要な情報がありません",
    ["auth"],
    false,
  );

  //5.stateの不一致
  await testError(
    "stateの不一致を検出する",
    createRequest(`code=${CODE}&state=invalid-state`),
    {},
    400,
    "認証情報が一致しません",
    ["auth"],
    false,
  );

  //6.ユーザーIDの不一致
  await testError(
    "ユーザーIDの不一致を検出する",
    createRequest(),
    {
      auth: async () => ({
        userId: "different-user",
      }),
    },
    403,
    "ユーザー情報が一致しません",
    ["auth"],
    false,
  );

  //7.異なるGitHubアカウントへの再連携
  await testError(
    "異なるGitHubアカウントへの再連携を拒否する",
    createRequest(),
    {
      getLinkedGitHubUserId: async () => GITHUB_USER_ID + 1,
    },
    409,
    "連携済みのGitHubアカウントと一致しません",
    ["auth", "getLinkedGitHubUserId", "exchangeGitHubCode", "fetch"],
  );
  //8.トークン取得失敗
  await testError(
    "トークン取得失敗を検出する",
    createRequest(),
    {
      exchangeGitHubCode: async () => {
        throw new Error("トークン取得失敗");
      },
    },
    500,
    "GitHub連携に失敗しました",
    ["auth", "getLinkedGitHubUserId", "exchangeGitHubCode"],
  );
  //9.GitHubユーザ情報の取得失敗
  await testError(
    "GitHubユーザー情報の取得失敗を検出する",
    createRequest(),
    {
      fetch: async () =>
        new Response(null, {
          status: 500,
        }),
    },
    502,
    "GitHubユーザー情報の取得に失敗しました",
    ["auth", "getLinkedGitHubUserId", "exchangeGitHubCode", "fetch"],
  );
  //10.不正なGitHubユーザーID
  await testError(
    "不正なGitHubユーザーIDを拒否する",
    createRequest(),
    {
      fetch: async () =>
        Response.json({
          id: -1,
        }),
    },
    502,
    "GitHubユーザーIDが正しくありません",
    ["auth", "getLinkedGitHubUserId", "exchangeGitHubCode", "fetch"],
  );
  //11.GitHubユーザー情報がnull
  await testError(
    "GitHubユーザー情報がnullの場合は拒否する",
    createRequest(),
    {
      fetch: async () => Response.json(null),
    },
    502,
    "GitHubユーザーIDが正しくありません",
    ["auth", "getLinkedGitHubUserId", "exchangeGitHubCode", "fetch"],
  );
  //12.Installation IDが見つからない
  await testInstallRedirect(
    "Installation IDが存在しない場合は一時保存してインストール画面へ移動する",
    {
      findUserInstallationId: async () => null,
    },
  );
  //13.Installation情報の取得失敗
  await testError(
    "Installation情報の取得失敗を検出する",
    createRequest(),
    {
      findUserInstallationId: async () => {
        throw new Error("Installation取得失敗");
      },
    },
    500,
    "GitHub連携に失敗しました",
    [
      "auth",
      "getLinkedGitHubUserId",
      "exchangeGitHubCode",
      "fetch",
      "findUserInstallationId",
    ],
  );
  //14.一括保存処理の失敗
  await testError(
    "一括保存失敗時は画面遷移しない",
    createRequest(),
    {
      completePendingGitHubConnection: async () => {
        throw new Error("一括保存失敗");
      },
    },
    500,
    "GitHub連携に失敗しました",
    [
      "auth",
      "getLinkedGitHubUserId",
      "exchangeGitHubCode",
      "fetch",
      "findUserInstallationId",
      "savePendingGitHubConnection",
      "completePendingGitHubConnection",
    ],
  );
  //15.正常なGitHub連携
  const { dependencies, calls, argumentErrors } = createDependencies();
  const response = await handleGitHubCallback(createRequest(), dependencies);
  //マイページへのリダイレクトを確認
  assert.equal(response.status, 307);
  assert.equal(
    response.headers.get("location"),
    "http://localhost:3000/?github=connected",
  );
  //外部関数が正しい順序で呼び出されたか確認
  assert.deepEqual(calls, [
    "auth",
    "getLinkedGitHubUserId",
    "exchangeGitHubCode",
    "fetch",
    "findUserInstallationId",
    "savePendingGitHubConnection",
    "completePendingGitHubConnection",
  ]);
  //外部関数に正しい引数が渡されたか確認
  assert.deepEqual(argumentErrors, []);
  console.log("OK: GitHub連携が正常に完了する");

  //16.認証用Cookieの削除
  checkCookies(response);
  console.log("OK: 認証用Cookieが削除される");
  //17.同じGitHubアカウントで再連携
  const relink = createDependencies({
    getLinkedGitHubUserId: async () => GITHUB_USER_ID,
  });
  const relinkResponse = await handleGitHubCallback(
    createRequest(),
    relink.dependencies,
  );
  assert.equal(relinkResponse.status, 307);
  assert.equal(
    relinkResponse.headers.get("location"),
    "http://localhost:3000/?github=connected",
  );
  assert.deepEqual(relink.calls, [
    "auth",
    "getLinkedGitHubUserId",
    "exchangeGitHubCode",
    "fetch",
    "findUserInstallationId",
    "savePendingGitHubConnection",
    "completePendingGitHubConnection",
  ]);

  assert.deepEqual(relink.argumentErrors, []);
  console.log("OK: 同じGitHubアカウントで再連携できる");

  //18.再連携成功時のCookie削除
  checkCookies(relinkResponse);
  console.log("OK: 再連携成功時も認証用Cookieが削除される");

  //19.再連携時にInstallation IDが見つからない
  await testInstallRedirect(
    "再連携時にInstallation IDが存在しない場合は一時保存してインストール画面へ移動する",
    {
      getLinkedGitHubUserId: async () => GITHUB_USER_ID,
      findUserInstallationId: async () => null,
    },
  );
  //20.再連携情報の一括更新失敗
  await testError(
    "再連携情報の更新失敗時は画面遷移しない",
    createRequest(),
    {
      getLinkedGitHubUserId: async () => GITHUB_USER_ID,
      completePendingGitHubConnection: async () => {
        throw new Error("一括更新失敗");
      },
    },
    500,
    "GitHub連携に失敗しました",
    [
      "auth",
      "getLinkedGitHubUserId",
      "exchangeGitHubCode",
      "fetch",
      "findUserInstallationId",
      "savePendingGitHubConnection",
      "completePendingGitHubConnection",
    ],
  );

  //21.連携済みGitHubユーザーIDの取得失敗
  await testError(
    "連携済みGitHubユーザーIDの取得失敗を検出する",
    createRequest(),
    {
      getLinkedGitHubUserId: async () => {
        throw new Error("GitHubユーザーID取得失敗");
      },
    },
    500,
    "GitHub連携に失敗しました",
    ["auth", "getLinkedGitHubUserId"],
  );

  //22.認証情報の一時保存失敗
  await testError(
    "認証情報の一時保存に失敗した場合は画面遷移しない",
    createRequest(),
    {
      findUserInstallationId: async () => null,
      savePendingGitHubConnection: async () => {
        throw new Error("一時保存失敗");
      },
    },
    500,
    "GitHub連携に失敗しました",
    [
      "auth",
      "getLinkedGitHubUserId",
      "exchangeGitHubCode",
      "fetch",
      "findUserInstallationId",
      "savePendingGitHubConnection",
    ],
  );

  //23.認証試行が無効または期限切れの場合
  await testError(
    "無効な認証試行では正式な連携を完了しない",
    createRequest(),
    {
      completePendingGitHubConnection: async () => false,
    },
    409,
    "認証試行が無効または期限切れです",
    [
      "auth",
      "getLinkedGitHubUserId",
      "exchangeGitHubCode",
      "fetch",
      "findUserInstallationId",
      "savePendingGitHubConnection",
      "completePendingGitHubConnection",
    ],
  );

  console.log("すべてOK。GitHubコールバックの動作確認に成功しました");
}
main().catch((error) => {
  console.error("GitHubコールバックの動作確認に失敗しました");
  console.error(error);
  process.exitCode = 1;
});
