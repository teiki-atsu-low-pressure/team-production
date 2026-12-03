import "server-only";

import { createHash } from "node:crypto";

//GitHubの認証に使用するURL
const AUTHORIZE_URL = "https://github.com/login/oauth/authorize";
const TOKEN_URL = "https://github.com/login/oauth/access_token";

//GitHubから取得するトークン情報
export type GitHubUserToken = {
  accessToken: string;
  refreshToken: string;
  expiresAt: string;
  refreshTokenExpiresAt: string;
};

//GitHub APIから返されるレスポンス
type GitHubTokenResponse = {
  access_token?: string;
  refresh_token?: string;
  expires_in?: number;
  refresh_token_expires_in?: number;
  error?: string;
};

//環境変数からGitHub Appの認証情報を取得する。
function getOAuthConfig() {
  const clientId = process.env.GITHUB_APP_CLIENT_ID;
  const clientSecret = process.env.GITHUB_APP_CLIENT_SECRET;
  const callbackUrl = process.env.GITHUB_APP_CALLBACK_URL;

  if (!clientId || !clientSecret || !callbackUrl) {
    throw new Error("GitHub Appの認証が設定されていません");
  }
  return {
    clientId,
    clientSecret,
    callbackUrl,
  };
}
//GitHubのユーザー認証URLを作成
export function getGitHubAuthorizeUrl(
  state: string,
  codeVerifier: string,
): string {
  if (!state || !codeVerifier) {
    throw new Error("認証に必要な情報がありません");
  }
  const { clientId, callbackUrl } = getOAuthConfig();

  //PKCEで使用するコードチャレンジを作成
  const codeChallenge = createHash("sha256")
    .update(codeVerifier)
    .digest("base64url");

  const url = new URL(AUTHORIZE_URL);

  url.searchParams.set("client_id", clientId);
  url.searchParams.set("redirect_uri", callbackUrl);
  url.searchParams.set("state", state);
  url.searchParams.set("code_challenge", codeChallenge);
  url.searchParams.set("code_challenge_method", "S256");

  return url.toString();
}
/**
 * GitHub がトークンの発行を断ったとき（レスポンスの error に理由が入っているとき）に投げる。
 * 通信の失敗とは分けて、呼ぶ側が理由（code）で対応を変えられるようにする。
 * 例: bad_refresh_token（リフレッシュトークンが切れた・使用済み・取り消された）
 */
export class GitHubTokenError extends Error {
  readonly code: string;

  constructor(code: string) {
    super("GitHubの認証に失敗しました");
    this.name = "GitHubTokenError";
    this.code = code;
  }
}

//GitHubにトークンの取得・更新リクエストを送信
async function requestToken(params: URLSearchParams): Promise<GitHubUserToken> {
  const { clientId, clientSecret } = getOAuthConfig();
  params.set("client_id", clientId);
  params.set("client_secret", clientSecret);

  const response = await fetch(TOKEN_URL, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: params,
    cache: "no-store",
    signal: AbortSignal.timeout(10000),
  });

  if (!response.ok) {
    throw new Error("GitHubとの通信に失敗しました");
  }
  const data = (await response.json()) as GitHubTokenResponse;

  if (data.error) {
    throw new GitHubTokenError(data.error);
  }

  //必要なトークン情報が取得できているか確認
  if (
    typeof data.access_token !== "string" ||
    !data.access_token ||
    typeof data.refresh_token !== "string" ||
    !data.refresh_token ||
    typeof data.expires_in !== "number" ||
    !Number.isFinite(data.expires_in) ||
    data.expires_in <= 0 ||
    typeof data.refresh_token_expires_in !== "number" ||
    !Number.isFinite(data.refresh_token_expires_in) ||
    data.refresh_token_expires_in <= 0
  ) {
    throw new Error("必要なトークン情報を取得できませんでした");
  }
  const now = Date.now();

  //有効期限を日時に変換して返す
  return {
    accessToken: data.access_token,
    refreshToken: data.refresh_token,
    expiresAt: new Date(now + data.expires_in * 1000).toISOString(),
    refreshTokenExpiresAt: new Date(
      now + data.refresh_token_expires_in * 1000,
    ).toISOString(),
  };
}
//認可コードからユーザーアクセストークン取得
export async function exchangeGitHubCode(
  code: string,
  codeVerifier: string,
): Promise<GitHubUserToken> {
  if (!code || !codeVerifier) {
    throw new Error("認証コードまたは認証情報がありません");
  }
  const { callbackUrl } = getOAuthConfig();

  const params = new URLSearchParams({
    code,
    code_verifier: codeVerifier,
    redirect_uri: callbackUrl,
  });
  return requestToken(params);
}
//リフレッシュトークンを使用してトークン更新
export async function refreshGitHubToken(
  refreshToken: string,
): Promise<GitHubUserToken> {
  if (!refreshToken) {
    throw new Error("リフレッシュトークンがありません");
  }
  const params = new URLSearchParams({
    grant_type: "refresh_token",
    refresh_token: refreshToken,
  });
  return requestToken(params);
}
