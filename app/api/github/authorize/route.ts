import { randomBytes } from "node:crypto";
import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";

import { getGitHubAuthorizeUrl } from "@/lib/github-oauth";
import { startPendingGitHubConnection } from "@/lib/github-pending-connection";

export async function POST(request: NextRequest) {
  try {
    //別サイトからのリクエストを拒否する
    if (request.headers.get("origin") !== request.nextUrl.origin) {
      return NextResponse.json(
        { error: "アクセスが拒否されました" },
        { status: 403 },
      );
    }

    //Clerkのログイン状態を確認
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json(
        { error: "ログインが必要です" },
        { status: 401 },
      );
    }

    //認証試行IDを取得する
    const attemptId = request.nextUrl.searchParams.get("attemptId");

    if (
      !attemptId ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
        attemptId,
      )
    ) {
      return NextResponse.json(
        { error: "認証試行IDが正しくありません" },
        { status: 400 },
      );
    }

    //CSRF対策用のstateを生成
    const state = randomBytes(32).toString("base64url");

    //PKCE用のコードを生成
    const codeVerifier = randomBytes(32).toString("base64url");

    //GitHubの認証URLを生成
    const authorizeUrl = getGitHubAuthorizeUrl(state, codeVerifier);

    //認証試行をDBに登録する
    await startPendingGitHubConnection(userId, attemptId);

    //認証URLを返す
    const response = NextResponse.json(
      {
        authorizeUrl: String(authorizeUrl),
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      },
    );

    //認証情報を一時的に保存するCookieの設定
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
    response.cookies.set("github_oauth_attempt_id", attemptId, cookieOptions);

    return response;
  } catch {
    return NextResponse.json(
      { error: "GitHub認証の開始に失敗しました" },
      { status: 500 },
    );
  }
}
