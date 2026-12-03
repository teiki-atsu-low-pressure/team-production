import "server-only";

import { getSupabase } from "./supabase.ts";
import { encryptToken, decryptToken } from "./encryption.ts";
import type { GitHubUserToken } from "./github-oauth.ts";

//GitHubユーザーIDを含むトークン情報
export type GitHubUserTokenData = GitHubUserToken & {
  githubUserId: number;
};

//GitHubのトークン情報を暗号化して保存
//呼び出し元でユーザーの認証とGitHubアカウントの確認
export async function saveGitHubUserToken(
  userId: string,
  githubUserId: number,
  token: GitHubUserToken,
): Promise<void> {
  if (!userId) {
    throw new Error("ユーザーIDがありません");
  }
  if (!Number.isSafeInteger(githubUserId) || githubUserId <= 0) {
    throw new Error("GitHubユーザーIDが正しくありません");
  }
  const supabase = getSupabase();
  //トークンを暗号化して保存
  const { error } = await supabase.from("github_user_tokens").insert({
    user_id: userId,
    github_user_id: githubUserId,
    access_token: encryptToken(token.accessToken),
    refresh_token: encryptToken(token.refreshToken),
    expires_at: token.expiresAt,
    refresh_token_expires_at: token.refreshTokenExpiresAt,
    updated_at: new Date().toISOString(),
  });
  if (error) {
    throw new Error("GitHubトークンの保存に失敗しました");
  }
}
//保存されたGitHubのトークン情報を取得
//呼び出し元でユーザー認証
export async function getGitHubUserToken(
  userId: string,
): Promise<GitHubUserTokenData | null> {
  if (!userId) {
    throw new Error("ユーザーIDがありません");
  }
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from("github_user_tokens")
    .select(
      "github_user_id,access_token,refresh_token,expires_at,refresh_token_expires_at",
    )
    .eq("user_id", userId)
    .maybeSingle();
  if (error) {
    throw new Error("GitHubトークンの取得に失敗しました");
  }
  //未連携の場合はnullを返す
  if (!data) {
    return null;
  }
  //暗号化されたトークンを復号して返す
  return {
    githubUserId: data.github_user_id,
    accessToken: decryptToken(data.access_token),
    refreshToken: decryptToken(data.refresh_token),
    expiresAt: data.expires_at,
    refreshTokenExpiresAt: data.refresh_token_expires_at,
  };
}
