import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";

import { exchangeGitHubCode } from "../../../../lib/github-oauth";
import {
  getGitHubUserToken,
  saveGitHubUserToken,
} from "../../../../lib/github-user-token";
import { getSupabase } from "../../../../lib/supabase";

export const runtime = "nodejs";

//GitHubのユーザー情報
type GitHubUser = {
  id: number;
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

  return response;
}
//エラー時のレスポンス
function errorResponse(message: string, status: number) {
  return clearOAuthCookies(NextResponse.json({ error: message }, { status }));
}
export async function GET(request: NextRequest) {
  try {
    //Clerkのログイン状態を確認
    const { userId } = await auth();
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
    //認証開始時とユーザーが確認
    if (userId !== savedUserId) {
      return errorResponse("ユーザー情報が一致しません", 403);
    }
    //すでに連携済みか確認
    const existingToken = await getGitHubUserToken(userId);

    if (existingToken) {
      return errorResponse("すでにGitHubと連携しています", 409);
    }
    //認可コードからトークンを取得
    const token = await exchangeGitHubCode(code, codeVerifier);

    //GitHubのユーザー情報を取得
    const githubResponse = await fetch("https://api.github.com/user", {
      headers: {
        Authorization: `Bearer ${token.accessToken}`,
        Accept: "application/vnd.github+json",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });
    if (!githubResponse.ok) {
      return errorResponse("GitHubユーザー情報の取得に失敗しました", 502);
    }
    const githubUser = (await githubResponse.json()) as GitHubUser;
    //GitHubユーザーIDの確認
    if (!Number.isSafeInteger(githubUser.id) || githubUser.id <= 0) {
      return errorResponse("GitHubユーザーIDが正しくありません", 502);
    }
    //Supabaseにユーザー情報を登録
    const supabase = getSupabase();

    const { error: userError } = await supabase.from("users").upsert(
      { id: userId },
      {
        onConflict: "id",
        ignoreDuplicates: true,
      },
    );
    if (userError) {
      return errorResponse("ユーザー情報の保存に失敗しました", 500);
    }
    //トークンを暗号化して保存
    await saveGitHubUserToken(userId, githubUser.id, token);
    //認証完了後にマイページへ移動
    const redirectUrl = new URL("/mypage", request.url);
    redirectUrl.searchParams.set("github", "connected");
    return clearOAuthCookies(NextResponse.redirect(redirectUrl));
  } catch {
    return errorResponse("GitHub連携に失敗しました", 500);
  }
}
