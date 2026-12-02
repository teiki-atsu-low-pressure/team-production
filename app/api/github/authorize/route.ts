import { randomBytes } from "node:crypto";
import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

import { getGitHubAuthorizeUrl } from "@/lib/github-oauth";

export const runtime = "nodejs";

export async function GET() {
  try {
    //Clerkのログイン状態を確認
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json(
        { error: "ログインが必要です" },
        { status: 401 },
      );
    }
    //CSRF対策用のstateを生成
    const state = randomBytes(32).toString("base64url");
    //PKCE用のコードを生成
    const codeVerifier = randomBytes(32).toString("base64url");
    //GitHubの認証URLを生成
    const authorizeUrl = getGitHubAuthorizeUrl(state, codeVerifier);
    //GitHubの認証画面へ移動
    const response = NextResponse.redirect(authorizeUrl);
    //認証情報を一時的に保存するcookieの設定
    const cookieOptions = {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax" as const,
      maxAge: 600,
      path: "/api/github/callback",
    };
    //コールバック時に使用する情報を保存
    response.cookies.set("github_oauth_state", state, cookieOptions);
    response.cookies.set("github_oauth_verifier", codeVerifier, cookieOptions);
    response.cookies.set("github_oauth_user_id", userId, cookieOptions);

    return response;
  } catch {
    return NextResponse.json(
      { error: "GitHub認証の開始に失敗しました" },
      { status: 500 },
    );
  }
}
