import "server-only";

import { getSupabase } from "../supabase.ts";

type PracticeRepoLocation = { owner: string; repo: string };

/** 認証済みユーザーの練習用リポジトリを、章を指定して取得する。 */
export async function getPracticeRepo(
  userId: string,
  chapter: number,
): Promise<PracticeRepoLocation | null> {
  const { data, error } = await getSupabase()
    .from("practice_repos")
    .select("owner, name")
    .eq("user_id", userId)
    .eq("chapter", chapter)
    .maybeSingle();

  if (error) {
    throw new Error("練習用リポジトリ情報の取得に失敗しました");
  }

  return data ? { owner: data.owner, repo: data.name } : null;
}

/** 同じ章で同時に保存された場合も、先に保存されたリポジトリを返す。 */
export async function savePracticeRepo(
  userId: string,
  chapter: number,
  { owner, repo }: PracticeRepoLocation,
): Promise<PracticeRepoLocation> {
  const { data, error } = await getSupabase()
    .from("practice_repos")
    .upsert(
      { user_id: userId, chapter, owner, name: repo },
      { onConflict: "user_id,chapter", ignoreDuplicates: true },
    )
    .select("owner, name")
    .maybeSingle();

  if (error) {
    throw new Error("練習用リポジトリ情報の保存に失敗しました");
  }
  if (data) {
    return { owner: data.owner, repo: data.name };
  }

  const savedRepo = await getPracticeRepo(userId, chapter);
  if (!savedRepo) {
    throw new Error("保存済みの練習用リポジトリが見つかりません");
  }
  return savedRepo;
}
