import "server-only";

import { getSupabase } from "./supabase.ts";
import { encryptToken, decryptToken } from "./encryption.ts";
import type { GitHubUserToken } from "./github-oauth.ts";

//インストールの待機時間（10分）
const PENDING_TIMEOUT_MS = 10 * 60 * 1000;

//インストール待機中の認証情報
export type PendingGitHubConnection = {
  attemptId: string;
  githubUserId: number;
  token: GitHubUserToken;
  pendingExpiresAt: string;
};
//GitHub認証開始時に認証試行を登録する
export async function startPendingGitHubConnection(
  userId: string,
  attemptId: string,
): Promise<void> {
  if (!userId.trim()) {
    throw new Error("ユーザーIDがありません");
  }

  const supabase = getSupabase();

  //未登録のユーザーを作成する
  const { error: userError } = await supabase.from("users").upsert(
    { id: userId },
    {
      onConflict: "id",
      ignoreDuplicates: true,
    },
  );

  if (userError) {
    throw new Error("ユーザー情報の作成に失敗しました");
  }

  const now = Date.now();

  //新しい認証試行を登録して以前の認証情報を無効化する
  const { error } = await supabase.from("github_pending_connections").upsert(
    {
      user_id: userId,
      attempt_id: attemptId,
      completed_at: null,
      github_user_id: null,
      access_token: null,
      refresh_token: null,
      expires_at: null,
      refresh_token_expires_at: null,
      created_at: new Date(now).toISOString(),
      pending_expires_at: new Date(now + PENDING_TIMEOUT_MS).toISOString(),
    },
    {
      onConflict: "user_id",
    },
  );

  if (error) {
    throw new Error("GitHub認証試行の登録に失敗しました");
  }
}
//認証情報を暗号化して一時保存
export async function savePendingGitHubConnection(
  userId: string,
  githubUserId: number,
  token: GitHubUserToken,
  attemptId: string,
): Promise<void> {
  if (!userId.trim()) {
    throw new Error("ユーザーIDがありません");
  }

  if (!Number.isSafeInteger(githubUserId) || githubUserId <= 0) {
    throw new Error("GitHubユーザーIDが正しくありません");
  }

  if (!token.accessToken || !token.refreshToken) {
    throw new Error("トークンがありません");
  }

  const now = Date.now();
  const expiresAt = Date.parse(token.expiresAt);
  const refreshExpiresAt = Date.parse(token.refreshTokenExpiresAt);

  if (
    !Number.isFinite(expiresAt) ||
    !Number.isFinite(refreshExpiresAt) ||
    expiresAt <= now ||
    refreshExpiresAt <= now
  ) {
    throw new Error("トークンの有効期限が正しくありません");
  }

  const supabase = getSupabase();

  //現在の認証試行と一致する場合だけ認証情報を保存する
  const { data, error } = await supabase
    .from("github_pending_connections")
    .update({
      github_user_id: githubUserId,
      access_token: encryptToken(token.accessToken),
      refresh_token: encryptToken(token.refreshToken),
      expires_at: token.expiresAt,
      refresh_token_expires_at: token.refreshTokenExpiresAt,
    })
    .eq("user_id", userId)
    .eq("attempt_id", attemptId)
    .gt("pending_expires_at", new Date().toISOString())
    .is("github_user_id", null)
    .is("completed_at", null)
    .select("attempt_id")
    .maybeSingle();

  if (error) {
    throw new Error("GitHub認証情報の一時保存に失敗しました");
  }

  if (!data) {
    throw new Error("認証試行が無効または期限切れです");
  }
}

//待機中の認証情報を取得
export async function getPendingGitHubConnection(
  userId: string,
  attemptId: string,
): Promise<PendingGitHubConnection | null> {
  if (!userId.trim()) {
    throw new Error("ユーザーIDがありません");
  }

  const supabase = getSupabase();

  const { data, error } = await supabase
    .from("github_pending_connections")
    .select(
      "attempt_id,github_user_id,access_token,refresh_token,expires_at,refresh_token_expires_at,pending_expires_at",
    )
    .eq("user_id", userId)
    .eq("attempt_id", attemptId)
    .gt("pending_expires_at", new Date().toISOString())
    .maybeSingle();

  if (error) {
    throw new Error("待機中のGitHub認証情報の取得に失敗しました");
  }

  if (
    !data ||
    !data.github_user_id ||
    !data.access_token ||
    !data.refresh_token ||
    !data.expires_at ||
    !data.refresh_token_expires_at
  ) {
    return null;
  }

  return {
    attemptId: data.attempt_id,
    githubUserId: data.github_user_id,
    token: {
      accessToken: decryptToken(data.access_token),
      refreshToken: decryptToken(data.refresh_token),
      expiresAt: data.expires_at,
      refreshTokenExpiresAt: data.refresh_token_expires_at,
    },
    pendingExpiresAt: data.pending_expires_at,
  };
}

//指定した待機情報を削除
export async function deletePendingGitHubConnection(
  userId: string,
  attemptId: string,
): Promise<void> {
  if (!userId.trim()) {
    throw new Error("ユーザーIDがありません");
  }

  const supabase = getSupabase();

  const { error } = await supabase
    .from("github_pending_connections")
    .delete()
    .eq("user_id", userId)
    .eq("attempt_id", attemptId)
    .is("completed_at", null);

  if (error) {
    throw new Error("待機中のGitHub認証情報の削除に失敗しました");
  }
}
//インストール完了後に正式な連携情報を保存する
export async function completePendingGitHubConnection(
  userId: string,
  attemptId: string,
  installationId: number,
): Promise<boolean> {
  if (!userId.trim()) {
    throw new Error("ユーザーIDがありません");
  }

  if (!Number.isSafeInteger(installationId) || installationId <= 0) {
    throw new Error("Installation IDが正しくありません");
  }

  const supabase = getSupabase();

  const { data, error } = await supabase.rpc(
    "complete_github_pending_connection",
    {
      p_user_id: userId,
      p_attempt_id: attemptId,
      p_installation_id: installationId,
    },
  );

  if (error) {
    throw new Error("GitHub連携情報の保存に失敗しました");
  }

  return data === true;
}

//期限切れの一時認証情報を削除する
export async function deleteExpiredPendingGitHubConnections(
  userId: string,
): Promise<void> {
  const supabase = getSupabase();

  const { error } = await supabase
    .from("github_pending_connections")
    .delete()
    .eq("user_id", userId)
    .lte("pending_expires_at", new Date().toISOString());

  if (error) {
    throw new Error("期限切れの認証情報の削除に失敗しました");
  }
}
//指定した認証試行が完了しているか確認する
export async function isPendingGitHubConnectionCompleted(
  userId: string,
  attemptId: string,
): Promise<boolean> {
  const supabase = getSupabase();

  const { data, error } = await supabase
    .from("github_pending_connections")
    .select("completed_at")
    .eq("user_id", userId)
    .eq("attempt_id", attemptId)
    .gt("pending_expires_at", new Date().toISOString())
    .maybeSingle();

  if (error) {
    throw new Error("GitHub連携の完了状態の取得に失敗しました");
  }

  return Boolean(data?.completed_at);
}
