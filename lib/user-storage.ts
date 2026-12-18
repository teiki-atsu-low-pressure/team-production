/**
 * ClerkのユーザーIDを利用して、
 * ユーザーごとに異なる保存キーを生成する。
 */
export function getUserStorageKey(userId: string, key: string): string {
  if (!userId.trim()) {
    throw new Error("ユーザーIDが指定されていません");
  }

  return `gitbuddy:${encodeURIComponent(userId)}:${key}`;
}
