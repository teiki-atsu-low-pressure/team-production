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

  getLinkedGitHubUserId: (userId: string) => Promise<number | null>;
  exchangeGitHubCode: (
    code: string,
    codeVerifier: string,
  ) => Promise<GitHubUserToken>;
  findUserInstallationId: (
    accessToken: string,
    githubUserId: number,
  ) => Promise<number | null>;
  saveGitHubConnection: (
    userId: string,
    githubUserId: number,
    installationId: number,
    token: GitHubUserToken,
  ) => Promise<void>;
  relinkGitHubConnection: (
    userId: string,
    githubUserId: number,
    installationId: number,
    token: GitHubUserToken,
  ) => Promise<void>;
  fetch: typeof fetch;
};

//認証用cookieを削除する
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

  return response;
}
//エラー時のレスポンス
function errorResponse(message: string, status: number) {
  return clearOAuthCookies(NextResponse.json({ error: message }, { status }));
}
//GitHub OAuthコールバック処理
export async function handleGitHubCallback(
  request: NextRequest,
  dependencies: GitHubCallbackDependencies,
): Promise<NextResponse> {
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

    if (error) {
      return errorResponse("GitHub認証がキャンセルされました", 400);
    }
    //Cookieに保存した認証情報を取得
    const savedState = request.cookies.get("github_oauth_state")?.value;
    const codeVerifier = request.cookies.get("github_oauth_verifier")?.value;
    const savedUserId = request.cookies.get("github_oauth_user_id")?.value;

    //必要な情報が存在するか確認
    if (!code || !state || !savedState || !codeVerifier || !savedUserId) {
      return errorResponse("認証に必要な情報がありません", 400);
    }
    //stateの一致を確認
    if (state !== savedState) {
      return errorResponse("認証情報が一致しません", 400);
    }
    //認証開始時と同じユーザーか確認
    if (userId !== savedUserId) {
      return errorResponse("ユーザー情報が一致しません", 403);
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
      return errorResponse("GitHubユーザー情報の取得に失敗しました", 502);
    }
    const githubUser = (await githubResponse.json()) as GitHubUser | null;

    //GitHubユーザーIDの確認
    if (
      !githubUser ||
      !Number.isSafeInteger(githubUser.id) ||
      githubUser.id <= 0
    ) {
      return errorResponse("GitHubユーザーIDが正しくありません", 502);
    }
    //異なるGitHubアカウントへの再連携を拒否
    if (
      existingGitHubUserId !== null &&
      existingGitHubUserId !== githubUser.id
    ) {
      return errorResponse("連携済みのGitHubアカウントと一致しません", 409);
    }
    //GitHubユーザー本人のInstallation IDを取得
    const installationId = await dependencies.findUserInstallationId(
      token.accessToken,
      githubUser.id,
    );
    //本人のアカウントにGitHub Appがインストールされているか確認
    if (installationId === null) {
      return errorResponse(
        "利用可能なGitHub Appのインストールが見つかりません",
        403,
      );
    }
    //新規連携と再連携の処理を分ける
    if (existingGitHubUserId === null) {
      //Installation ID と暗号化したトークンを一括保存
      await dependencies.saveGitHubConnection(
        userId,
        githubUser.id,
        installationId,
        token,
      );
    } else {
      //Installation IDと暗号化したトークンを一括更新
      await dependencies.relinkGitHubConnection(
        userId,
        githubUser.id,
        installationId,
        token,
      );
    }

    //認証完了後にマイページへ移動
    const redirectUrl = new URL("/mypage", request.url);
    redirectUrl.searchParams.set("github", "connected");
    return clearOAuthCookies(NextResponse.redirect(redirectUrl));
  } catch {
    return errorResponse("GitHub連携に失敗しました", 500);
  }
}
