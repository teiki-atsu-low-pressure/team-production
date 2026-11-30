// GitHub App のインストール ID を保存・取得できるか確かめる。
// 実行方法: npm run github:installation:check

import { randomUUID } from "node:crypto";
import assert from "node:assert/strict";
import { getSupabase } from "../lib/supabase.ts";
import {
  saveInstallationId,
  getInstallationId,
} from "../lib/github-installation.ts";

const url = process.env.SUPABASE_URL;
const secretKey = process.env.SUPABASE_SECRET_KEY;
const installationId = Number(process.env.GITHUB_APP_INSTALLATION_ID);

if (!url || !secretKey) {
  console.error("NG: Supabaseの接続情報が設定されていません");
  process.exit(1);
}

if (!Number.isSafeInteger(installationId) || installationId <= 0) {
  console.error("NG: INstallation IDが正しくありません");
  process.exit(1);
}
const supabase = getSupabase();
const testUserId = `github-check-${randomUUID()}`;
let created = false;

try {
  //1テストユーザーを作成
  const { error: insertError } = await supabase
    .from("users")
    .insert({ id: testUserId });

  if (insertError) throw insertError;

  created = true;
  console.log("OK: テスト用ユーザーを作成できる");

  //2未連携の場合nullが返ってくることを確認
  assert.equal(await getInstallationId(testUserId), null);
  console.log("OK: 未連携の場合はnullが返る");

  //3Installation IDを保存
  await saveInstallationId(testUserId, installationId);
  console.log("OK: Installation IDを保存できる");

  //4Installation IDの取得
  const savedInstallationId = await getInstallationId(testUserId);
  assert.equal(savedInstallationId, installationId);
  console.log("OK: Installation IDを取得できる");

  //52回目の保存が失敗することを確認
  await assert.rejects(
    () => saveInstallationId(testUserId, installationId),
    /Installation IDの保存に失敗しました/,
  );
  //保存済みのInstallation IDが変更されていないか確認
  assert.equal(await getInstallationId(testUserId), installationId);
  console.log("OK: 2回目の保存は失敗する");
} catch (error) {
  console.error(`NG: ${error.message}`);
  process.exitCode = 1;
} finally {
  //6テストユーザー削除
  if (created) {
    const { error: deleteError } = await supabase
      .from("users")
      .delete()
      .eq("id", testUserId);

    if (deleteError) {
      console.error("NG: テスト用ユーザーを削除できません");
      console.error(`対象ユーザーID: ${testUserId}`);
      process.exitCode = 1;
    } else {
      console.log("OK: テスト用ユーザーを削除できる");
    }
  }
}
if (!process.exitCode) {
  console.log("すべてOK。Installation IDの動作確認に成功しました。");
}
