import "server-only";

import { getSupabase } from "./supabase.ts";
import { encryptToken, decryptToken } from "./encryption.ts";
import {
  GitHubTokenError,
  refreshGitHubToken,
  type GitHubUserToken,
} from "./github-oauth.ts";

/** アクセストークンの期限がこれより近ければ、使う前に更新する */
const REFRESH_MARGIN_MS = 5 * 60 * 1000;

/** getValidGitHubUserToken の結果 */
export type ValidGitHubUserToken =
  | { status: "ok"; accessToken: string }
  /** まだ GitHub と連携していない */
  | { status: "not_linked" }
  /** リフレッシュトークンが切れた・取り消されたため、連携し直してもらう必要がある */
  | { status: "relink_required" };

//GitHubユーザーIDを含むトークン情報
export type GitHubUserTokenData = GitHubUserToken & {
  githubUserId: number;
};

//自動更新時の競合確認に使用するトークン情報
type GitHubUserTokenSnapshot = GitHubUserTokenData & {
  encryptedRefreshToken: string;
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
async function getGitHubUserTokenSnapshot(
  userId: string,
): Promise<GitHubUserTokenSnapshot | null> {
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
    encryptedRefreshToken: data.refresh_token,
  };
}
//保存されたGitHubのトークン情報を取得
//呼び出し元でユーザー認証
export async function getGitHubUserToken(
  userId: string,
): Promise<GitHubUserTokenData | null> {
  const saved = await getGitHubUserTokenSnapshot(userId);

  if (!saved) {
    return null;
  }
  return {
    githubUserId: saved.githubUserId,
    accessToken: saved.accessToken,
    refreshToken: saved.refreshToken,
    expiresAt: saved.expiresAt,
    refreshTokenExpiresAt: saved.refreshTokenExpiresAt,
  };
}

//連携済みのGitHubユーザーIDを取得
//呼び出し元でユーザー認証
export async function getLinkedGitHubUserId(
  userId: string,
): Promise<number | null> {
  if (!userId.trim()) {
    throw new Error("ユーザーIDがありません");
  }
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from("github_user_tokens")
    .select("github_user_id")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    throw new Error("GitHubユーザーIDの取得に失敗しました");
  }
  if (!data) {
    return null;
  }
  return data.github_user_id;
}

//更新したトークン情報で、保存済みの行を暗号化して書き換える
//一度使ったリフレッシュトークンは無効になるため、更新したら必ず呼ぶ
export async function updateGitHubUserToken(
  userId: string,
  token: GitHubUserToken,
): Promise<void> {
  if (!userId) {
    throw new Error("ユーザーIDがありません");
  }
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from("github_user_tokens")
    .update({
      access_token: encryptToken(token.accessToken),
      refresh_token: encryptToken(token.refreshToken),
      expires_at: token.expiresAt,
      refresh_token_expires_at: token.refreshTokenExpiresAt,
      updated_at: new Date().toISOString(),
    })
    .eq("user_id", userId)
    .select("user_id");
  if (error) {
    throw new Error("GitHubトークンの更新に失敗しました");
  }
  if (data.length === 0) {
    throw new Error("更新するGitHubトークンがありません");
  }
}
//取得時からトークンが変更されていない場合のみ更新する
async function updateGitHubUserTokenIfUnchanged(
  userId: string,
  saved: GitHubUserTokenSnapshot,
  token: GitHubUserToken,
): Promise<boolean> {
  if (!userId) {
    throw new Error("ユーザーIDがありません");
  }

  const supabase = getSupabase();

  const { data, error } = await supabase
    .from("github_user_tokens")
    .update({
      access_token: encryptToken(token.accessToken),
      refresh_token: encryptToken(token.refreshToken),
      expires_at: token.expiresAt,
      refresh_token_expires_at: token.refreshTokenExpiresAt,
      updated_at: new Date().toISOString(),
    })
    .eq("user_id", userId)
    .eq("github_user_id", saved.githubUserId)
    .eq("refresh_token", saved.encryptedRefreshToken)
    .select("user_id");

  if (error) {
    throw new Error("GitHubトークンの更新に失敗しました");
  }
  //他の処理が先に更新していた場合はfalseを返す
  return data.length > 0;
}

export function isExpiringSoon(expiresAt: string): boolean {
  const expiresAtMs = Date.parse(expiresAt);

  return (
    !Number.isFinite(expiresAtMs) ||
    expiresAtMs - Date.now() <= REFRESH_MARGIN_MS
  );
}

export function isRefreshTokenExpired(expiresAt: string): boolean {
  const expiresAtMs = Date.parse(expiresAt);

  return !Number.isFinite(expiresAtMs) || expiresAtMs <= Date.now();
}

/**
 * API から GitHub を呼ぶときに使う、有効なアクセストークンを返す。
 * 期限が近ければリフレッシュトークンで更新し、DB も書き換える。
 * リフレッシュトークンはこの中だけで扱い、呼び出し元には渡さない。
 *
 * 通信の失敗など一時的なエラーは throw する（連携し直しにはしない）。
 * 呼び出し元でユーザー認証
 */
export async function getValidGitHubUserToken(
  userId: string,
): Promise<ValidGitHubUserToken> {
  const saved = await getGitHubUserTokenSnapshot(userId);
  if (!saved) {
    return { status: "not_linked" };
  }
  if (!isExpiringSoon(saved.expiresAt)) {
    return { status: "ok", accessToken: saved.accessToken };
  }
  if (isRefreshTokenExpired(saved.refreshTokenExpiresAt)) {
    return { status: "relink_required" };
  }

  try {
    const token = await refreshGitHubToken(saved.refreshToken);
    const updated = await updateGitHubUserTokenIfUnchanged(
      userId,
      saved,
      token,
    );
    if (updated) {
      return { status: "ok", accessToken: token.accessToken };
    }
    //他の処理が先に更新していた場合は最新情報を取得する
    const latest = await getGitHubUserToken(userId);

    if (!latest) {
      return { status: "not_linked" };
    }

    if (!isExpiringSoon(latest.expiresAt)) {
      return { status: "ok", accessToken: latest.accessToken };
    }
    return { status: "relink_required" };
  } catch (error) {
    if (
      !(error instanceof GitHubTokenError) ||
      error.code !== "bad_refresh_token"
    ) {
      throw error;
    }
    // 別のリクエストによるトークン更新とDB保存の完了を待つ
    for (let attempt = 0; attempt <= 10; attempt++) {
      const latest = await getGitHubUserTokenSnapshot(userId);

      if (!latest) {
        return { status: "not_linked" };
      }

      if (
        latest.githubUserId === saved.githubUserId &&
        latest.encryptedRefreshToken !== saved.encryptedRefreshToken &&
        !isExpiringSoon(latest.expiresAt)
      ) {
        return {
          status: "ok",
          accessToken: latest.accessToken,
        };
      }

      if (
        latest.githubUserId !== saved.githubUserId ||
        latest.encryptedRefreshToken !== saved.encryptedRefreshToken
      ) {
        return { status: "relink_required" };
      }

      if (attempt < 10) {
        await new Promise<void>((resolve) => setTimeout(resolve, 200));
      }
    }

    return { status: "relink_required" };
  }
}
