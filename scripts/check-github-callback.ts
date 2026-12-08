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

//テスト用の認証情報
const STATE = "test-state";
const CODE = "test-code";
const CODE_VERIFIER = "test-code-verifier";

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
];

//テスト用のリクエストを作成
function createRequest(
  query = `code=${CODE}&state=${STATE}`,
  cookies = [
    `github_oauth_state=${STATE}`,
    `github_oauth_verifier=${CODE_VERIFIER}`,
    `github_oauth_user_id=${USER_ID}`,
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
    //連携情報の一括保存を再現
    saveGitHubConnection: async (
      userId,
      githubUserId,
      installationId,
      token,
    ) => {
      verify(() => {
        assert.equal(userId, USER_ID);
        assert.equal(githubUserId, GITHUB_USER_ID);
        assert.equal(installationId, INSTALLATION_ID);
        assert.deepEqual(token, TOKEN);
      });
    },
    //再連携情報の一括更新を再現
    relinkGitHubConnection: async (
      userId,
      githubUserId,
      installationId,
      token,
    ) => {
      verify(() => {
        assert.equal(userId, USER_ID);
        assert.equal(githubUserId, GITHUB_USER_ID);
        assert.equal(installationId, INSTALLATION_ID);
        assert.deepEqual(token, TOKEN);
      });
    },
  };
  const functions = {
    ...defaults,
    ...overrides,
  };
  //外部関数の呼び出し順序を記録
  const dependencies: Dependencies = {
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
    saveGitHubConnection: async (...args) => {
      calls.push("saveGitHubConnection");
      return functions.saveGitHubConnection(...args);
    },
    relinkGitHubConnection: async (...args) => {
      calls.push("relinkGitHubConnection");
      return functions.relinkGitHubConnection(...args);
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
) {
  assert.equal(response.status, status);
  const body = await response.json();
  assert.deepEqual(body, {
    error: message,
  });

  //エラー時に画面遷移しないことを確認
  assert.equal(response.headers.get("location"), null);
  //エラー時も認証用のcookieを削除する
  checkCookies(response);
}
//異常系のテストを実行
async function testError(
  name: string,
  request: NextRequest,
  overrides: Partial<Dependencies>,
  status: number,
  message: string,
  expectedCalls: string[],
) {
  const { dependencies, calls, argumentErrors } = createDependencies(overrides);

  const response = await handleGitHubCallback(request, dependencies);

  await checkError(response, status, message);

  //外部関数の呼び出し順序を確認
  assert.deepEqual(calls, expectedCalls);

  //外部関数に正しい引数が渡されたか確認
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
  );
  //2.GitHub認証のキャンセル
  await testError(
    "GitHub認証のキャンセルを検出する",
    createRequest("error=access_denied"),
    {},
    400,
    "GitHub認証がキャンセルされました",
    ["auth"],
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
  );
  //5.stateの不一致
  await testError(
    "stateの不一致を検出する",
    createRequest(`code=${CODE}&state=invalid-state`),
    {},
    400,
    "認証情報が一致しません",
    ["auth"],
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
  await testError(
    "Installation IDが存在しない場合は保存しない",
    createRequest(),
    {
      findUserInstallationId: async () => null,
    },
    403,
    "利用可能なGitHub Appのインストールが見つかりません",
    [
      "auth",
      "getLinkedGitHubUserId",
      "exchangeGitHubCode",
      "fetch",
      "findUserInstallationId",
    ],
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
      saveGitHubConnection: async () => {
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
      "saveGitHubConnection",
    ],
  );
  //15.正常なGitHub連携
  const { dependencies, calls, argumentErrors } = createDependencies();
  const response = await handleGitHubCallback(createRequest(), dependencies);
  //マイページへのリダイレクトを確認
  assert.equal(response.status, 307);
  assert.equal(
    response.headers.get("location"),
    "http://localhost:3000/mypage?github=connected",
  );
  //外部関数が正しい順序で呼び出されたか確認
  assert.deepEqual(calls, [
    "auth",
    "getLinkedGitHubUserId",
    "exchangeGitHubCode",
    "fetch",
    "findUserInstallationId",
    "saveGitHubConnection",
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
    "http://localhost:3000/mypage?github=connected",
  );
  assert.deepEqual(relink.calls, [
    "auth",
    "getLinkedGitHubUserId",
    "exchangeGitHubCode",
    "fetch",
    "findUserInstallationId",
    "relinkGitHubConnection",
  ]);

  assert.deepEqual(relink.argumentErrors, []);
  console.log("OK: 同じGitHubアカウントで再連携できる");

  //18.再連携成功時のCookie削除
  checkCookies(relinkResponse);
  console.log("OK: 再連携成功時も認証用Cookieが削除される");

  //19.再連携時にInstallation IDが見つからない
  await testError(
    "再連携時にInstallation IDが存在しない場合は更新しない",
    createRequest(),
    {
      getLinkedGitHubUserId: async () => GITHUB_USER_ID,
      findUserInstallationId: async () => null,
    },
    403,
    "利用可能なGitHub Appのインストールが見つかりません",
    [
      "auth",
      "getLinkedGitHubUserId",
      "exchangeGitHubCode",
      "fetch",
      "findUserInstallationId",
    ],
  );
  //20.再連携情報の一括更新失敗
  await testError(
    "再連携情報の更新失敗時は画面遷移しない",
    createRequest(),
    {
      getLinkedGitHubUserId: async () => GITHUB_USER_ID,
      relinkGitHubConnection: async () => {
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
      "relinkGitHubConnection",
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

  console.log("すべてOK。GitHubコールバックの動作確認に成功しました");
}
main().catch((error) => {
  console.error("GitHubコールバックの動作確認に失敗しました");
  console.error(error);
  process.exitCode = 1;
});
