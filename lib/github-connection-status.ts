import "server-only";

import { cache } from "react";
import {
  getLinkedGitHubUserId,
  getValidGitHubUserToken,
} from "./github-user-token";
import { findUserInstallationId } from "./github-user-installation";
import { getSupabase } from "./supabase";
import { validateGitHubConnection } from "./github-connection-validation";

// DBに保存されているInstallation IDを取得する
async function getSavedInstallationId(userId: string): Promise<number | null> {
  const supabase = getSupabase();

  const { data, error } = await supabase
    .from("users")
    .select("github_installation_id")
    .eq("id", userId)
    .maybeSingle();

  if (error) {
    throw new Error("GitHub連携状態の取得に失敗しました");
  }

  return data?.github_installation_id ?? null;
}

// GitHubの連携状態を確認する
export const isGitHubConnected = cache(
  async (userId: string): Promise<boolean> => {
    return validateGitHubConnection(userId, {
      getSavedInstallationId,
      getLinkedGitHubUserId,
      getValidGitHubUserToken,
      findUserInstallationId,
    });
  },
);
