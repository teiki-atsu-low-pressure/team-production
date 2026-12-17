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

  // 一時的な通信エラーやDBエラーは例外として呼び出し元へ伝える。
  // 未連携・再連携が必要な場合のみfalseとして扱う。
  const token = await getValidGitHubUserToken(userId);

  return token.status === "ok";
}
