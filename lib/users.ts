import "server-only";

import { getSupabase } from "./supabase.ts";

/**
 * ログインしたユーザーの行を users テーブルに用意する。
 *
 * 行がなければ作り、すでにあれば何もしない（作成日時なども書き換えない）。
 * 何度呼んでも、同時に呼ばれても、行は 1 つだけになる。
 *
 * users に行がないと、ほかのテーブル（github_user_tokens など）に書き込めないため、
 * ユーザーに紐づくデータを保存する前に呼ぶ。
 * 呼び出し元で、Clerk のログイン確認を済ませた userId を渡すこと。
 */
export async function ensureUser(userId: string): Promise<void> {
  if (!userId) {
    throw new Error("ユーザーIDがありません");
  }

  const supabase = getSupabase();

  // 「行があれば何もしない」を DB の 1 回の処理で行う（insert ... on conflict do nothing）。
  // 先に select で確かめてから insert すると、同時に呼ばれたときに片方が失敗するため
  const { error } = await supabase
    .from("users")
    .upsert({ id: userId }, { onConflict: "id", ignoreDuplicates: true });

  if (error) {
    throw new Error("ユーザーの登録に失敗しました");
  }
}
