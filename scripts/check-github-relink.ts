import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { getSupabase } from "../lib/supabase.ts";
import {
  saveGitHubConnection,
  relinkGitHubConnection,
} from "../lib/github-connection.ts";
import { getInstallationId } from "../lib/github-installation.ts";
import {
  getGitHubUserToken,
  getValidGitHubUserToken,
  updateGitHubUserToken,
} from "../lib/github-user-token.ts";
import type { GitHubUserToken } from "../lib/github-oauth.ts";

const HOUR = 60 * 60 * 1000;

//テスト用トークンを作成
function makeToken(
  name: string,
  accessExpiresIn: number,
  refreshExpiresIn: number,
): GitHubUserToken {
  return {
    accessToken: `${name}-access-token`,
    refreshToken: `${name}-refresh-token`,
    expiresAt: new Date(Date.now() + accessExpiresIn).toISOString(),
    refreshTokenExpiresAt: new Date(
      Date.now() + refreshExpiresIn,
    ).toISOString(),
  };
}

//GitHub再連携情報の一括更新を確認する処理
async function main() {
  const supabase = getSupabase();

  const testUserId = `github-relink-check-${randomUUID()}`;
  const unlinkedUserId = `github-unlinked-check-${randomUUID()}`;
  const testQuestId = `github-relink-quest-${randomUUID()}`;

  const githubUserId = 123456789;
  const installationId = 987654321;
  const newInstallationId = installationId + 1;

  const originalToken = makeToken("original", HOUR, 24 * HOUR);

  const expiredToken = makeToken("expired", -HOUR, -HOUR);

  const newToken = makeToken("relinked", 8 * HOUR, 180 * 24 * HOUR);

  try {
    //1. 新規連携情報の保存
    await saveGitHubConnection(
      testUserId,
      githubUserId,
      installationId,
      originalToken,
    );

    assert.equal(await getInstallationId(testUserId), installationId);

    const originalSaved = await getGitHubUserToken(testUserId);

    assert.ok(originalSaved);
    assert.equal(originalSaved.githubUserId, githubUserId);
    assert.equal(originalSaved.accessToken, originalToken.accessToken);
    assert.equal(originalSaved.refreshToken, originalToken.refreshToken);

    console.log("OK: 新規連携情報の保存");

    //テスト用クエストを作成
    const { error: questError } = await supabase.from("quests").insert({
      id: testQuestId,
      chapter: 1,
      sort_order: 999999,
      title: "GitHub再連携テスト",
    });

    if (questError) {
      throw new Error("テスト用クエストの作成に失敗しました");
    }

    //テスト用クエスト進捗を作成
    const { error: progressError } = await supabase
      .from("user_quest_progress")
      .insert({
        user_id: testUserId,
        quest_id: testQuestId,
        status: "cleared",
        cleared_at: new Date().toISOString(),
      });

    if (progressError) {
      throw new Error("テスト用クエスト進捗の作成に失敗しました");
    }

    const { data: originalProgress, error: originalProgressError } =
      await supabase
        .from("user_quest_progress")
        .select("*")
        .eq("user_id", testUserId)
        .eq("quest_id", testQuestId)
        .single();

    if (originalProgressError || !originalProgress) {
      throw new Error("クエスト進捗の取得に失敗しました");
    }

    //2. 期限切れトークンの検出
    await updateGitHubUserToken(testUserId, expiredToken);

    assert.deepEqual(await getValidGitHubUserToken(testUserId), {
      status: "relink_required",
    });

    console.log("OK: 期限切れトークンの検出");

    //3. 同じGitHubアカウントで再連携
    await relinkGitHubConnection(
      testUserId,
      githubUserId,
      newInstallationId,
      newToken,
    );

    const relinkedToken = await getGitHubUserToken(testUserId);

    assert.ok(relinkedToken);
    assert.equal(relinkedToken.githubUserId, githubUserId);

    console.log("OK: 同じGitHubアカウントでの再連携");

    //4. Installation IDの更新
    assert.equal(await getInstallationId(testUserId), newInstallationId);

    console.log("OK: Installation IDの更新");

    //5. アクセストークンの更新
    assert.equal(relinkedToken.accessToken, newToken.accessToken);

    console.log("OK: アクセストークンの更新");

    //6. リフレッシュトークンの更新
    assert.equal(relinkedToken.refreshToken, newToken.refreshToken);

    console.log("OK: リフレッシュトークンの更新");

    //7. トークンの有効期限の更新
    assert.equal(
      Date.parse(relinkedToken.expiresAt),
      Date.parse(newToken.expiresAt),
    );

    assert.equal(
      Date.parse(relinkedToken.refreshTokenExpiresAt),
      Date.parse(newToken.refreshTokenExpiresAt),
    );

    console.log("OK: トークンの有効期限の更新");

    //8. トークンの暗号化
    const { data: rawToken, error: rawError } = await supabase
      .from("github_user_tokens")
      .select("access_token,refresh_token")
      .eq("user_id", testUserId)
      .single();

    if (rawError || !rawToken) {
      throw new Error("暗号化データの取得に失敗しました");
    }

    assert.notEqual(rawToken.access_token, newToken.accessToken);

    assert.notEqual(rawToken.refresh_token, newToken.refreshToken);

    console.log("OK: 再連携後のトークンの暗号化");

    //9. 異なるGitHubアカウントでの再連携拒否
    const rejectedToken = makeToken("rejected", 8 * HOUR, 24 * HOUR);

    await assert.rejects(
      relinkGitHubConnection(
        testUserId,
        githubUserId + 1,
        newInstallationId + 1,
        rejectedToken,
      ),
      /GitHub再連携情報の更新に失敗しました/,
    );

    console.log("OK: 異なるGitHubアカウントでの再連携拒否");

    //10. 未連携ユーザーの再連携拒否
    const { error: userError } = await supabase.from("users").insert({
      id: unlinkedUserId,
    });

    if (userError) {
      throw new Error("未連携テストユーザーの作成に失敗しました");
    }

    await assert.rejects(
      relinkGitHubConnection(
        unlinkedUserId,
        githubUserId,
        installationId,
        rejectedToken,
      ),
      /GitHub再連携情報の更新に失敗しました/,
    );

    assert.equal(await getInstallationId(unlinkedUserId), null);

    assert.equal(await getGitHubUserToken(unlinkedUserId), null);

    console.log("OK: 未連携ユーザーの再連携拒否");

    //11. 更新拒否後の既存データの保持
    assert.equal(await getInstallationId(testUserId), newInstallationId);

    assert.deepEqual(await getGitHubUserToken(testUserId), relinkedToken);

    console.log("OK: 更新拒否後の既存データの保持");

    //12. クエスト進捗の保持
    const { data: currentProgress, error: currentProgressError } =
      await supabase
        .from("user_quest_progress")
        .select("*")
        .eq("user_id", testUserId)
        .eq("quest_id", testQuestId)
        .single();

    if (currentProgressError || !currentProgress) {
      throw new Error("再連携後のクエスト進捗の取得に失敗しました");
    }

    assert.deepEqual(currentProgress, originalProgress);

    console.log("OK: 再連携後のクエスト進捗の保持");

    //13. 再連携後のアクセストークン取得
    assert.deepEqual(await getValidGitHubUserToken(testUserId), {
      status: "ok",
      accessToken: newToken.accessToken,
    });

    console.log("OK: 再連携後のアクセストークン取得");
    //14. Installation IDが未登録のユーザーを再現
    const { error: resetInstallationError } = await supabase
      .from("users")
      .update({
        github_installation_id: null,
      })
      .eq("id", testUserId);

    if (resetInstallationError) {
      throw new Error("Installation IDの初期化に失敗しました");
    }

    assert.equal(await getInstallationId(testUserId), null);
    assert.deepEqual(await getGitHubUserToken(testUserId), relinkedToken);

    console.log("OK: トークンのみ保存されたユーザーの再現");

    //15. Installation ID未登録時の異なるアカウントの拒否
    await assert.rejects(
      relinkGitHubConnection(
        testUserId,
        githubUserId + 1,
        installationId,
        rejectedToken,
      ),
      /GitHub再連携情報の更新に失敗しました/,
    );

    assert.equal(await getInstallationId(testUserId), null);
    assert.deepEqual(await getGitHubUserToken(testUserId), relinkedToken);

    console.log("OK: Installation ID未登録時の異なるアカウントの拒否");

    //16. Installation ID未登録時の同じアカウントでの再連携
    const recoveredToken = makeToken("recovered", 8 * HOUR, 180 * 24 * HOUR);

    await relinkGitHubConnection(
      testUserId,
      githubUserId,
      installationId,
      recoveredToken,
    );

    assert.equal(await getInstallationId(testUserId), installationId);

    const recoveredSaved = await getGitHubUserToken(testUserId);

    assert.ok(recoveredSaved);
    assert.equal(recoveredSaved.githubUserId, githubUserId);
    assert.equal(recoveredSaved.accessToken, recoveredToken.accessToken);
    assert.equal(recoveredSaved.refreshToken, recoveredToken.refreshToken);

    assert.equal(
      Date.parse(recoveredSaved.expiresAt),
      Date.parse(recoveredToken.expiresAt),
    );

    assert.equal(
      Date.parse(recoveredSaved.refreshTokenExpiresAt),
      Date.parse(recoveredToken.refreshTokenExpiresAt),
    );

    console.log("OK: Installation ID未登録時の同じアカウントでの再連携");

    //17. Installation ID復旧後のクエスト進捗の保持
    const { data: recoveredProgress, error: recoveredProgressError } =
      await supabase
        .from("user_quest_progress")
        .select("*")
        .eq("user_id", testUserId)
        .eq("quest_id", testQuestId)
        .single();

    if (recoveredProgressError || !recoveredProgress) {
      throw new Error("再連携後のクエスト進捗の取得に失敗しました");
    }

    assert.deepEqual(recoveredProgress, originalProgress);

    console.log("OK: Installation ID復旧後のクエスト進捗の保持");
  } finally {
    //18. テストデータの削除
    const { error: deleteUserError } = await supabase
      .from("users")
      .delete()
      .in("id", [testUserId, unlinkedUserId]);

    if (deleteUserError) {
      throw new Error("テストユーザーの削除に失敗しました");
    }

    const { error: deleteQuestError } = await supabase
      .from("quests")
      .delete()
      .eq("id", testQuestId);

    if (deleteQuestError) {
      throw new Error("テスト用クエストの削除に失敗しました");
    }

    const { data: remainingUsers, error: remainingUserError } = await supabase
      .from("users")
      .select("id")
      .in("id", [testUserId, unlinkedUserId]);

    if (remainingUserError) {
      throw new Error("テストユーザーの削除確認に失敗しました");
    }

    assert.deepEqual(remainingUsers, []);

    assert.equal(await getGitHubUserToken(testUserId), null);

    assert.equal(await getGitHubUserToken(unlinkedUserId), null);

    const { data: remainingProgress, error: remainingProgressError } =
      await supabase
        .from("user_quest_progress")
        .select("user_id")
        .in("user_id", [testUserId, unlinkedUserId]);

    if (remainingProgressError) {
      throw new Error("クエスト進捗の削除確認に失敗しました");
    }

    assert.deepEqual(remainingProgress, []);

    const { data: remainingQuest, error: remainingQuestError } = await supabase
      .from("quests")
      .select("id")
      .eq("id", testQuestId)
      .maybeSingle();

    if (remainingQuestError) {
      throw new Error("テスト用クエストの削除確認に失敗しました");
    }

    assert.equal(remainingQuest, null);

    console.log("OK: テストデータの削除");
  }

  console.log("すべてのテストに成功しました");
}

main().catch((error: unknown) => {
  console.error("GitHub再連携情報の確認に失敗しました");
  console.error(error);
  process.exitCode = 1;
});
