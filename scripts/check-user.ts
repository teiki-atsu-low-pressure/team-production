import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

import { getSupabase } from "../lib/supabase.ts";
import { ensureUser } from "../lib/users.ts";

// ensureUser の動きを、本物の Supabase に対して確かめる。
// テスト用のユーザーを作り、最後に削除する。

async function main(): Promise<void> {
  const supabase = getSupabase();
  const testUserId = `user-check-${randomUUID()}`;

  // テスト用ユーザーの行を数え、作成日時を返す
  async function getRows(): Promise<{ created_at: string }[]> {
    const { data, error } = await supabase
      .from("users")
      .select("created_at")
      .eq("id", testUserId);
    if (error || !data) {
      throw new Error("users テーブルを読めませんでした");
    }
    return data;
  }

  try {
    assert.equal((await getRows()).length, 0);

    // 1 回目：行が作られる
    await ensureUser(testUserId);
    const first = await getRows();
    assert.equal(first.length, 1);
    console.log("OK: 行がなければ作られる");

    // 2 回目：行は増えず、作成日時も変わらない
    await ensureUser(testUserId);
    const second = await getRows();
    assert.equal(second.length, 1);
    assert.equal(second[0].created_at, first[0].created_at);
    console.log("OK: 2 回目は何もしない（行は 1 つのまま、作成日時も同じ）");

    // 同時に呼んでも失敗せず、行は 1 つのまま
    await Promise.all([
      ensureUser(testUserId),
      ensureUser(testUserId),
      ensureUser(testUserId),
    ]);
    assert.equal((await getRows()).length, 1);
    console.log("OK: 同時に呼んでも失敗せず、行は 1 つのまま");

    // ユーザー ID が空ならエラーにする
    await assert.rejects(() => ensureUser(""));
    console.log("OK: ユーザー ID が空ならエラーになる");
  } finally {
    // テスト用ユーザーを削除（作られていなければ何も消えない）
    const { error } = await supabase
      .from("users")
      .delete()
      .eq("id", testUserId);
    if (error) {
      throw new Error("テスト用ユーザーの削除に失敗しました");
    }
    console.log("OK: テスト用ユーザーを削除した");
  }

  console.log("すべて OK。ensureUser の動作確認に成功しました");
}

main().catch((error: unknown) => {
  console.error("ensureUser の動作確認に失敗しました");
  console.error(error);
  process.exitCode = 1;
});
