import "server-only";

import { getValidGitHubUserToken } from "./github-user-token";
import { getSupabase } from "./supabase";

export async function isGitHubConnected(userId: string): Promise<boolean> {
  const supabase = getSupabase();

  const { data, error } = await supabase
    .from("users")
    .select("github_installation_id")
    .eq("id", userId)
    .maybeSingle();

  if (error) {
    throw new Error("GitHub連携状態の取得に失敗しました");
  }

  if (!data?.github_installation_id) {
    return false;
  }

  const token = await getValidGitHubUserToken(userId);

  return token.status === "ok";
}
