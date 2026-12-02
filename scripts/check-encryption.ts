import assert from "node:assert/strict";
import { encryptToken, decryptToken } from "../lib/encryption.ts";

function main(): void {
  //実際のGitHubトークンではなく、確認用の文字列を使用
  const token = "test-github-token";

  //暗号化できることを確認
  const encrypted = encryptToken(token);
  assert.notEqual(encrypted, token);
  console.log("OK: トークンを暗号化できる");

  //復号すると元の文字列に戻ることw確認
  const decrypted = decryptToken(encrypted);
  assert.equal(decrypted, token);
  console.log("OK: トークンを複合できる");

  //同じ文字列でも暗号化結果が異なることを確認
  const encryptedAgain = encryptToken(token);
  assert.notEqual(encrypted, encryptedAgain);
  console.log("OK: 暗号化するたび結果が異なる");

  //暗号化データを改ざん
  const parts = encrypted.split(":");
  const tampered = Buffer.from(parts[2], "base64");
  tampered[0] ^= 1;
  parts[2] = tampered.toString("base64");

  //改ざんされたデータの復号が失敗することを確認
  assert.throws(() => decryptToken(parts.join(":")));
  console.log("OK: 改ざんされたデータの復号は失敗する");

  //空のトークンを復号化できないことを確認
  assert.throws(() => encryptToken(""));
  console.log("OK: 空のトークンの暗号化は失敗する");

  //不正な形式のデータを復号できないことを確認
  assert.throws(() => decryptToken("invalid-data"));
  console.log("OK: 不正な形式のデータの復号は失敗する");
  console.log("すべてOK。暗号化・複合の動作確認に成功しました");
}
try {
  main();
} catch (error) {
  console.error("暗号化・複合の動作確認に失敗しました", error);
  process.exitCode = 1;
}
