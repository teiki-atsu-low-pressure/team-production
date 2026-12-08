import "server-only";

import { getSupabase } from "./supabase.ts";
import { encryptToken } from "./encryption.ts";
import type { GitHubUserToken } from "./github-oauth.ts";

//GitHub連携情報を一括保存
//呼び出し元でユーザー認証とGitHubアカウントの所有権を確認
export async function saveGitHubConnection(
  userId: string,
  githubUserId: number,
  installationId: number,
  token: GitHubUserToken,
): Promise<void> {
  //ユーザーIDの確認
  if (!userId.trim()) {
    throw new Error("ユーザーIDがありません");
  }
  //GitHubユーザーIDの確認
  if (!Number.isSafeInteger(githubUserId) || githubUserId <= 0) {
    throw new Error("GitHubユーザーIDが正しくありません");
  }
  //Installation IDの確認
  if (!Number.isSafeInteger(installationId) || installationId <= 0) {
    throw new Error("Installation IDが正しくありません");
  }
  //トークンの確認
  if (!token.accessToken || !token.refreshToken) {
    throw new Error("トークンがありません");
  }
  //トークンの有効期限を確認
  const expiresAt = Date.parse(token.expiresAt);
  const refreshTokenExpiresAt = Date.parse(token.refreshTokenExpiresAt);
  const now = Date.now();

  if (
    !Number.isFinite(expiresAt) ||
    !Number.isFinite(refreshTokenExpiresAt) ||
    expiresAt <= now ||
    refreshTokenExpiresAt <= now
  ) {
    throw new Error("トークンの有効期限が正しくありません");
  }

  //トークンを暗号化
  const encryptedAccessToken = encryptToken(token.accessToken);
  const encryptedRefreshToken = encryptToken(token.refreshToken);

  //Supabaseに接続
  const supabase = getSupabase();
  //Installation IDとトークンを一括保存
  const { error } = await supabase.rpc("save_github_connection", {
    p_user_id: userId,
    p_github_user_id: githubUserId,
    p_installation_id: installationId,
    p_access_token: encryptedAccessToken,
    p_refresh_token: encryptedRefreshToken,
    p_expires_at: token.expiresAt,
    p_refresh_token_expires_at: token.refreshTokenExpiresAt,
  });
  //保存に失敗した場合
  if (error) {
    throw new Error("GitHub連携情報の保存に失敗しました");
  }
}
//GitHub再連携情報を一括更新
//呼び出し元でユーザー認証とGitHubアカウントの所有権を確認
export async function relinkGitHubConnection(
  userId: string,
  githubUserId: number,
  installationId: number,
  token: GitHubUserToken,
): Promise<void> {
  //ユーザーIDの確認
  if (!userId.trim()) {
    throw new Error("ユーザーIDがありません");
  }
  //GitHubユーザーIDの確認
  if (!Number.isSafeInteger(githubUserId) || githubUserId <= 0) {
    throw new Error("GitHubユーザーIDが正しくありません");
  }
  //Installation IDの確認
  if (!Number.isSafeInteger(installationId) || installationId <= 0) {
    throw new Error("Installation IDが正しくありません");
  }
  //トークンの確認
  if (!token.accessToken || !token.refreshToken) {
    throw new Error("トークンがありません");
  }
  //トークンの有効期限を確認
  const expiresAt = Date.parse(token.expiresAt);
  const refreshTokenExpiresAt = Date.parse(token.refreshTokenExpiresAt);
  const now = Date.now();

  if (
    !Number.isFinite(expiresAt) ||
    !Number.isFinite(refreshTokenExpiresAt) ||
    expiresAt <= now ||
    refreshTokenExpiresAt <= now
  ) {
    throw new Error("トークンの有効期限が正しくありません");
  }

  //トークンを暗号化
  const encryptedAccessToken = encryptToken(token.accessToken);
  const encryptedRefreshToken = encryptToken(token.refreshToken);

  //Supabaseに接続
  const supabase = getSupabase();
  //Installation IDとトークンを一括更新
  const { error } = await supabase.rpc("relink_github_connection", {
    p_user_id: userId,
    p_github_user_id: githubUserId,
    p_installation_id: installationId,
    p_access_token: encryptedAccessToken,
    p_refresh_token: encryptedRefreshToken,
    p_expires_at: token.expiresAt,
    p_refresh_token_expires_at: token.refreshTokenExpiresAt,
  });
  //更新に失敗した場合
  if (error) {
    throw new Error("GitHub再連携情報の更新に失敗しました");
  }
}
