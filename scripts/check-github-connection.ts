import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { getSupabase } from "../lib/supabase.ts";
import { saveGitHubConnection } from "../lib/github-connection.ts";
import { getInstallationId } from "../lib/github-installation.ts";

//GitHubのトークン情報を取得・個別保存
import {
  getGitHubUserToken,
  saveGitHubUserToken,
} from "../lib/github-user-token.ts";

//GitHubトークン情報の型
import type { GitHubUserToken } from "../lib/github-oauth.ts";

//GitHub連携情報の一括保存を確認する処理
async function main() {
  const supabase = getSupabase();
  const testUserId = `github-connection-check-${randomUUID()}`;
  const rollbackUserId = `github-rollback-check-${randomUUID()}`;
  const githubUserId = 123456789;
  const installationId = 987654321;
  const token: GitHubUserToken = {
    accessToken: "test-access-token",
    refreshToken: "test-refresh-token",
    expiresAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
    refreshTokenExpiresAt: new Date(
      Date.now() + 24 * 60 * 60 * 1000,
    ).toISOString(),
  };

  //途中でエラーが発生してもfinallyでテストデータを削除する
  try {
    await saveGitHubConnection(testUserId, githubUserId, installationId, token);
    console.log("OK: GitHub連携情報の一括保存");

    assert.equal(await getInstallationId(testUserId), installationId);
    console.log("OK: Installation IDの保存");

    const savedToken = await getGitHubUserToken(testUserId);

    assert.ok(savedToken);

    assert.equal(savedToken.githubUserId, githubUserId);
    assert.equal(savedToken.accessToken, token.accessToken);
    assert.equal(savedToken.refreshToken, token.refreshToken);
    assert.equal(Date.parse(savedToken.expiresAt), Date.parse(token.expiresAt));
    //リフレッシュトークンの有効期限が一致するか確認
    assert.equal(
      Date.parse(savedToken.refreshTokenExpiresAt),
      Date.parse(token.refreshTokenExpiresAt),
    );
    console.log("OK: トークン情報の保存と復号");

    const { data: rawToken, error: rawError } = await supabase
      .from("github_user_tokens")
      .select("access_token,refresh_token")
      .eq("user_id", testUserId)
      .single();

    //データの取得に失敗した場合はエラー
    if (rawError || !rawToken) {
      throw new Error("暗号化データの取得に失敗しました");
    }
    //暗号化されてないためテスト失敗
    assert.notEqual(rawToken.access_token, token.accessToken);
    assert.notEqual(rawToken.refresh_token, token.refreshToken);
    console.log("OK: トークンの暗号化");

    await assert.rejects(
      saveGitHubConnection(testUserId, githubUserId, installationId + 1, token),
      /GitHub連携情報の保存に失敗しました/,
    );
    console.log("OK: 重複連携の拒否");
    assert.equal(await getInstallationId(testUserId), installationId);
    assert.deepEqual(await getGitHubUserToken(testUserId), savedToken);
    console.log("OK: 既存の連携情報の保持");

    //テストユーザーに追加
    const { error: userError } = await supabase
      .from("users")
      .insert({ id: rollbackUserId });
    //usersテーブルにテストユーザーを追加
    if (userError) {
      throw new Error("テストユーザーの作成に失敗しました");
    }

    //Installation IDを保存せずにトークンを保存
    await saveGitHubUserToken(rollbackUserId, githubUserId, token);
    const originalToken = await getGitHubUserToken(rollbackUserId);
    assert.ok(originalToken);
    assert.equal(await getInstallationId(rollbackUserId), null);

    await assert.rejects(
      saveGitHubConnection(rollbackUserId, githubUserId, installationId, token),
      /GitHub連携情報の保存に失敗しました/,
    );
    console.log("OK: トークン重複による保存失敗");

    //Installation IDがnullに戻っていれば成功
    assert.equal(await getInstallationId(rollbackUserId), null);
    console.log("OK: Installation IDのロールバック");

    assert.deepEqual(await getGitHubUserToken(rollbackUserId), originalToken);
    console.log("OK: ロールバック後のトークン情報の保持");
  } finally {
    const { error: deleteError } = await supabase
      .from("users")
      .delete()
      .in("id", [testUserId, rollbackUserId]);

    if (deleteError) {
      throw new Error("テストデータの削除に失敗しました");
    }
    //通常テストのトークンが削除されたか確認
    assert.equal(await getGitHubUserToken(testUserId), null);
    //ロールバックテストのトークンが削除されたか確認
    assert.equal(await getGitHubUserToken(rollbackUserId), null);
    console.log("OK: テストデータの削除");
  }
  console.log("すべてのテストに成功しました");
}
main().catch(() => {
  console.error("GitHub連携情報の確認に失敗しました");
  process.exitCode = 1;
});
