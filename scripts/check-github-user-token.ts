import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

import { getSupabase } from "../lib/supabase.ts";
import {
  saveGitHubUserToken,
  getGitHubUserToken,
} from "../lib/github-user-token.ts";
import type { GitHubUserToken } from "../lib/github-oauth.ts";

async function main(): Promise<void> {
  const supabase = getSupabase();

  //確認用のユーザー情報を生成
  const testUserId = `github-token-check-${randomUUID()}`;
  const githubUserId = 123456789;

  //確認用のトークン情報を生成
  const token: GitHubUserToken = {
    accessToken: "test-access-token",
    refreshToken: "test-refresh-token",
    expiresAt: new Date(Date.now() + 28800 * 1000).toISOString(),
    refreshTokenExpiresAt: new Date(Date.now() + 15811200 * 1000).toISOString(),
  };

  let created = false;

  try {
    //テスト用ユーザーを作成
    const { error: createError } = await supabase.from("users").insert({
      id: testUserId,
    });

    if (createError) {
      throw new Error("テスト用ユーザーの作成に失敗しました");
    }

    created = true;
    console.log("OK: テスト用ユーザーを作成できる");

    //未連携の場合はnullが返ることを確認
    assert.equal(await getGitHubUserToken(testUserId), null);

    console.log("OK: 未連携の場合はnullが返る");

    //トークン情報を保存
    await saveGitHubUserToken(testUserId, githubUserId, token);

    console.log("OK: トークン情報を保存できる");

    //暗号化された状態で保存されていることを確認
    const { data, error } = await supabase
      .from("github_user_tokens")
      .select("access_token, refresh_token")
      .eq("user_id", testUserId)
      .single();

    if (error || !data) {
      throw new Error("保存されたトークンの確認に失敗しました");
    }

    assert.notEqual(data.access_token, token.accessToken);
    assert.notEqual(data.refresh_token, token.refreshToken);

    console.log("OK: トークンが暗号化されている");

    //トークン情報を取得して復号
    const saved = await getGitHubUserToken(testUserId);

    assert.ok(saved);
    assert.equal(saved.githubUserId, githubUserId);
    assert.equal(saved.accessToken, token.accessToken);
    assert.equal(saved.refreshToken, token.refreshToken);

    console.log("OK: トークンを取得・復号できる");

    //有効期限が正しく保存されていることを確認
    assert.equal(Date.parse(saved.expiresAt), Date.parse(token.expiresAt));

    assert.equal(
      Date.parse(saved.refreshTokenExpiresAt),
      Date.parse(token.refreshTokenExpiresAt),
    );

    console.log("OK: トークンの有効期限を取得できる");

    //2回目の保存が失敗することを確認
    await assert.rejects(() =>
      saveGitHubUserToken(testUserId, githubUserId, token),
    );

    console.log("OK: 2回目の保存は失敗する");

    //既存のトークン情報が変更されていないことを確認
    assert.deepEqual(await getGitHubUserToken(testUserId), saved);

    console.log("OK: 既存のトークン情報が保持される");
  } finally {
    if (created) {
      //テスト用ユーザーを削除
      const { error: deleteError } = await supabase
        .from("users")
        .delete()
        .eq("id", testUserId);

      if (deleteError) {
        throw new Error("テスト用ユーザーの削除に失敗しました");
      }

      console.log("OK: テスト用ユーザーを削除できる");

      //関連するトークン情報も削除されたことを確認
      assert.equal(await getGitHubUserToken(testUserId), null);

      console.log("OK: 関連するトークン情報も削除される");
    }
  }

  console.log("すべてOK。GitHubトークンの保存・取得の動作確認に成功しました");
}

main().catch(() => {
  console.error("GitHubトークンの保存・取得の動作確認に失敗しました");
  process.exitCode = 1;
});
