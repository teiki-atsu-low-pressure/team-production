import assert from "node:assert/strict";
import { createHash, randomBytes } from "node:crypto";

import {
  getGitHubAuthorizeUrl,
  exchangeGitHubCode,
  refreshGitHubToken,
} from "../lib/github-oauth.ts";

async function main(): Promise<void> {
  //確認用の認証情報を生成
  const state = randomBytes(32).toString("base64url");
  const codeVerifier = randomBytes(32).toString("base64url");

  //GitHubの認証URLを生成
  const url = new URL(getGitHubAuthorizeUrl(state, codeVerifier));
  assert.equal(url.origin, "https://github.com");
  assert.equal(url.pathname, "/login/oauth/authorize");
  assert.equal(
    url.searchParams.get("client_id"),
    process.env.GITHUB_APP_CLIENT_ID,
  );
  assert.equal(
    url.searchParams.get("redirect_uri"),
    process.env.GITHUB_APP_CALLBACK_URL,
  );
  assert.equal(url.searchParams.get("state"), state);
  console.log("OK: GitHubの認証URLを生成できる");

  //PKCEのコードチャレンジを確認
  const expectedChallenge = createHash("sha256")
    .update(codeVerifier)
    .digest("base64url");

  assert.equal(url.searchParams.get("code_challenge"), expectedChallenge);
  assert.equal(url.searchParams.get("code_challenge_method"), "S256");
  console.log("OK: PKCEのコードチャレンジを生成できる");

  //認証URLに秘密情報が含まれていないこと確認
  assert.equal(url.searchParams.has("client_secret"), false);
  assert.equal(url.searchParams.has("code_verifier"), false);

  console.log("OK: 認証URLに秘密情報が含まれていない");

  //本来のfetchを保存
  const originalFetch = globalThis.fetch;
  try {
    //GitHub APIの正常なレスポンスを再現
    globalThis.fetch = async (input, init) => {
      assert.equal(
        String(input),
        "https://github.com/login/oauth/access_token",
      );
      assert.equal(init?.method, "POST");
      const headers = new Headers(init?.headers);
      assert.equal(headers.get("Accept"), "application/json");
      const params = new URLSearchParams(String(init?.body));
      assert.equal(params.get("client_id"), process.env.GITHUB_APP_CLIENT_ID);
      assert.ok(
        params.get("client_secret") === process.env.GITHUB_APP_CLIENT_SECRET,
      );
      if (params.get("grant_type") === "refresh_token") {
        assert.equal(params.get("refresh_token"), "test-refresh-token");
        return Response.json({
          access_token: "updated-access-token",
          refresh_token: "updated-refresh-token",
          expires_in: 28800,
          refresh_token_expires_in: 15811200,
        });
      }
      assert.equal(params.get("code"), "test-code");
      assert.equal(params.get("code_verifier"), codeVerifier);
      assert.equal(
        params.get("redirect_uri"),
        process.env.GITHUB_APP_CALLBACK_URL,
      );
      return Response.json({
        access_token: "test-access-token",
        refresh_token: "test-refresh-token",
        expires_in: 28800,
        refresh_token_expires_in: 15811200,
      });
    };
    //認可コードからトークンを取得
    const token = await exchangeGitHubCode("test-code", codeVerifier);
    assert.equal(token.accessToken, "test-access-token");
    assert.equal(token.refreshToken, "test-refresh-token");
    console.log("OK: ユーザーアクセストークンを取得できる");

    //アクセストークンとリフレッシュトークンの有効期限を確認
    const accessExpiresAt = Date.parse(token.expiresAt);
    const refreshExpiresAt = Date.parse(token.refreshTokenExpiresAt);

    assert.ok(accessExpiresAt > Date.now());
    assert.ok(refreshExpiresAt > accessExpiresAt);
    assert.equal(refreshExpiresAt - accessExpiresAt, (15811200 - 28800) * 1000);
    console.log("OK: トークンの有効期限を正しく設定できる");

    //リフレッシュトークンを更新
    const updated = await refreshGitHubToken(token.refreshToken);
    assert.equal(updated.accessToken, "updated-access-token");
    assert.equal(updated.refreshToken, "updated-refresh-token");
    console.log("OK: トークンを更新できる");

    //GitHub APIの認証エラーを再現
    globalThis.fetch = async () =>
      Response.json({
        error: "bad_verification_code",
      });
    await assert.rejects(() =>
      exchangeGitHubCode("invalid-code", codeVerifier),
    );
    console.log("OK: 認証エラーを検出できる");
    //GitHub APIの通信エラーを再現
    globalThis.fetch = async () => new Response(null, { status: 500 });
    await assert.rejects(() => exchangeGitHubCode("test-code", codeVerifier));
    console.log("OK: 通信エラーを検出できる");
    //必要な情報が不足しているレスポンスを再現
    globalThis.fetch = async () =>
      Response.json({
        access_token: "test-access-token",
      });
    await assert.rejects(() => exchangeGitHubCode("test-code", codeVerifier));
    console.log("OK: 不正なレスポンスを検出できる");
  } finally {
    //fetchを元の状態に戻す。
    globalThis.fetch = originalFetch;
  }
  console.log("すべてOK。GitHub OAuthの動作確認に成功しました");
}
main().catch(() => {
  console.error("GitHub OAuthの動作確認に失敗しました");
  process.exitCode = 1;
});
