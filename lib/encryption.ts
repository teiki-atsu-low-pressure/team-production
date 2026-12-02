import "server-only";

import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

//暗号化方式と各データのサイズ
const ALGORITHM = "aes-256-gcm";
const KEY_LENGTH = 32;
const IV_LENGTH = 12;
const AUTH_TAG_LENGTH = 16;

//環境変数から暗号キーを取得する
function getEncryptionKey(): Buffer {
  const value = process.env.GITHUB_TOKEN_ENCRYPTION_KEY;

  if (!value) {
    throw new Error("暗号キーが設定されていません。");
  }
  const key = Buffer.from(value, "base64");

  if (key.length !== KEY_LENGTH) {
    throw new Error("暗号キーは32バイトである必要があります");
  }
  return key;
}
//GitHubのトークンを暗号化する。
export function encryptToken(token: string): string {
  if (!token) {
    throw new Error("暗号化するトークンが空です");
  }
  const key = getEncryptionKey();

  //暗号化するたびに異なる初期化ベクトルを作成する。
  const iv = randomBytes(IV_LENGTH);

  const cipher = createCipheriv(ALGORITHM, key, iv, {
    authTagLength: AUTH_TAG_LENGTH,
  });

  const encrypted = Buffer.concat([
    cipher.update(token, "utf8"),
    cipher.final(),
  ]);

  //データの改ざんを検出するための認証タグを取得
  const authTag = cipher.getAuthTag();

  //初期化ベクトル、認証タグ、暗号化データをまとめて返す
  return [
    iv.toString("base64"),
    authTag.toString("base64"),
    encrypted.toString("base64"),
  ].join(":");
}
//暗号化されたGitHubのトークン復号
export function decryptToken(encryptedToken: string): string {
  const key = getEncryptionKey();
  const parts = encryptedToken.split(":");

  if (parts.length !== 3) {
    throw new Error("暗号化データの形式が正しくありません");
  }
  const iv = Buffer.from(parts[0], "base64");
  const authTag = Buffer.from(parts[1], "base64");
  const encrypted = Buffer.from(parts[2], "base64");

  if (
    iv.length !== IV_LENGTH ||
    authTag.length !== AUTH_TAG_LENGTH ||
    encrypted.length === 0
  ) {
    throw new Error("暗号化データが正しくありません");
  }
  const decipher = createDecipheriv(ALGORITHM, key, iv, {
    authTagLength: AUTH_TAG_LENGTH,
  });
  decipher.setAuthTag(authTag);

  //認証タグを検証しながら復号
  const decrypted = Buffer.concat([
    decipher.update(encrypted),
    decipher.final(),
  ]);
  return decrypted.toString("utf8");
}
