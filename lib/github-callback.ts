import "server-only";

import { NextRequest, NextResponse } from "next/server.js";
import type { GitHubUserToken } from "./github-oauth.ts";

//GitHubのユーザー情報
type GitHubUser = {
  id: number;
};

//コールバック処理で使用する外部関数テスト時にはモック関数を渡す
type GitHubCallbackDependencies = {
  auth: () => Promise<{ userId: string | null }>;
  getGitHubInstallUrl: () => string;

  savePendingGitHubConnection: (
    userId: string,
    githubUserId: number,
    token: GitHubUserToken,
    attemptId: string,
  ) => Promise<void>;

  getLinkedGitHubUserId: (userId: string) => Promise<number | null>;
  exchangeGitHubCode: (
    code: string,
    codeVerifier: string,
  ) => Promise<GitHubUserToken>;
  findUserInstallationId: (
    accessToken: string,
    githubUserId: number,
  ) => Promise<number | null>;
  completePendingGitHubConnection: (
    userId: string,
    attemptId: string,
    installationId: number,
  ) => Promise<boolean>;
  fetch: typeof fetch;
};

//認証用Cookieを削除する
function clearOAuthCookies(response: NextResponse) {
  const cookieOptions = {
    path: "/api/github/callback",
    maxAge: 0,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
  };

  response.cookies.set("github_oauth_state", "", cookieOptions);
  response.cookies.set("github_oauth_verifier", "", cookieOptions);
  response.cookies.set("github_oauth_user_id", "", cookieOptions);
  response.cookies.set("github_oauth_attempt_id", "", cookieOptions);

  return response;
}

//エラー時のレスポンス
//認証情報を検証できた場合のみCookieを削除する
function errorResponse(message: string, status: number, clearCookies = false) {
  const response = NextResponse.json({ error: message }, { status });

  return clearCookies ? clearOAuthCookies(response) : response;
}

//GitHub OAuthコールバック処理
export async function handleGitHubCallback(
  request: NextRequest,
  dependencies: GitHubCallbackDependencies,
): Promise<NextResponse> {
  //認証情報の検証が完了したか記録する
  let verified = false;

  try {
    //Clerkのログイン状態を確認
    const { userId } = await dependencies.auth();

    if (!userId) {
      return errorResponse("ログインが必要です", 401);
    }

    //GitHubから返された情報を取得
    const code = request.nextUrl.searchParams.get("code");
    const state = request.nextUrl.searchParams.get("state");
    const error = request.nextUrl.searchParams.get("error");

    //Cookieに保存した認証情報を取得
    const savedState = request.cookies.get("github_oauth_state")?.value;
    const codeVerifier = request.cookies.get("github_oauth_verifier")?.value;
    const savedUserId = request.cookies.get("github_oauth_user_id")?.value;

    //認証試行IDを取得する
    const attemptId = request.cookies.get("github_oauth_attempt_id")?.value;

    //stateが存在するか確認
    if (!state || !savedState) {
      return errorResponse("認証に必要な情報がありません", 400);
    }

    //キャンセル時もstateの一致を確認する
    if (state !== savedState) {
      return errorResponse("認証情報が一致しません", 400);
    }

    //認証開始時のユーザー情報を確認する
    if (!savedUserId) {
      return errorResponse("認証に必要な情報がありません", 400);
    }

    if (userId !== savedUserId) {
      return errorResponse("ユーザー情報が一致しません", 403);
    }

    //stateとユーザー情報の検証完了
    verified = true;

    //正当なGitHub認証のキャンセルを処理する
    if (error) {
      return errorResponse("GitHub認証がキャンセルされました", 400, verified);
    }

    //通常の認証に必要な情報が存在するか確認
    if (!code || !codeVerifier || !attemptId) {
      return errorResponse("認証に必要な情報がありません", 400, verified);
    }

    //連携済みのGitHubユーザーIDを取得
    const existingGitHubUserId =
      await dependencies.getLinkedGitHubUserId(userId);

    //認可コードからトークンを取得
    const token = await dependencies.exchangeGitHubCode(code, codeVerifier);

    //GitHubのユーザー情報を取得
    const githubResponse = await dependencies.fetch(
      "https://api.github.com/user",
      {
        headers: {
          Authorization: `Bearer ${token.accessToken}`,
          Accept: "application/vnd.github+json",
        },
        cache: "no-store",
        signal: AbortSignal.timeout(10000),
      },
    );

    if (!githubResponse.ok) {
      return errorResponse(
        "GitHubユーザー情報の取得に失敗しました",
        502,
        verified,
      );
    }

    const githubUser = (await githubResponse.json()) as GitHubUser | null;

    //GitHubユーザーIDの確認
    if (
      !githubUser ||
      !Number.isSafeInteger(githubUser.id) ||
      githubUser.id <= 0
    ) {
      return errorResponse("GitHubユーザーIDが正しくありません", 502, verified);
    }

    //異なるGitHubアカウントへの再連携を拒否
    if (
      existingGitHubUserId !== null &&
      existingGitHubUserId !== githubUser.id
    ) {
      return errorResponse(
        "連携済みのGitHubアカウントと一致しません",
        409,
        verified,
      );
    }

    //GitHubユーザー本人のInstallation IDを取得
    const installationId = await dependencies.findUserInstallationId(
      token.accessToken,
      githubUser.id,
    );

    //現在の認証試行に認証情報を一時保存する
    await dependencies.savePendingGitHubConnection(
      userId,
      githubUser.id,
      token,
      attemptId,
    );

    //GitHub Appが未インストールの場合
    if (installationId === null) {
      return clearOAuthCookies(
        NextResponse.redirect(dependencies.getGitHubInstallUrl()),
      );
    }

    //インストール済みの場合は正式な連携情報を保存する
    const completed = await dependencies.completePendingGitHubConnection(
      userId,
      attemptId,
      installationId,
    );

    if (!completed) {
      return errorResponse("認証試行が無効または期限切れです", 409, verified);
    }

    //認証完了後にホーム画面へ移動
    const redirectUrl = new URL("/", request.url);
    redirectUrl.searchParams.set("github", "connected");

    return clearOAuthCookies(NextResponse.redirect(redirectUrl));
  } catch {
    return errorResponse("GitHub連携に失敗しました", 500, verified);
  }
}
