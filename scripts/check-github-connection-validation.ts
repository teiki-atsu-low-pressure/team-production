import assert from "node:assert/strict";
import { validateGitHubConnection } from "../lib/github-connection-validation.ts";

type Dependencies = Parameters<typeof validateGitHubConnection>[1];

const userId = "test-clerk-user";
const githubUserId = 12345;
const installationId = 67890;
const accessToken = "test-access-token";

function httpError(status: number) {
  return Object.assign(new Error(`HTTP ${status}`), {
    status,
  });
}

function createMock(overrides: Partial<Dependencies> = {}) {
  const calls = {
    installation: 0,
    token: 0,
    user: 0,
    github: 0,
  };

  const deps: Dependencies = {
    getSavedInstallationId: async (id) => {
      assert.equal(id, userId);
      calls.installation++;
      return installationId;
    },

    getValidGitHubUserToken: async (id) => {
      assert.equal(id, userId);
      calls.token++;
      return {
        status: "ok",
        accessToken,
      };
    },

    getLinkedGitHubUserId: async (id) => {
      assert.equal(id, userId);
      calls.user++;
      return githubUserId;
    },

    findUserInstallationId: async (token, id) => {
      assert.equal(token, accessToken);
      assert.equal(id, githubUserId);
      calls.github++;
      return installationId;
    },

    ...overrides,
  };

  return {
    calls,
    run: () => validateGitHubConnection(userId, deps),
  };
}

// 1. 正常に連携済み
{
  const mock = createMock();

  assert.equal(await mock.run(), true);
  assert.equal(mock.calls.github, 1);

  console.log("OK: 正常なGitHub連携を確認する");
}

// 2. Installation IDが未登録
{
  const mock = createMock({
    getSavedInstallationId: async () => null,
  });

  assert.equal(await mock.run(), false);
  assert.equal(mock.calls.token, 0);
  assert.equal(mock.calls.github, 0);

  console.log("OK: Installation ID未登録を検出する");
}

// 3. GitHub未連携
{
  const mock = createMock({
    getValidGitHubUserToken: async () => ({
      status: "not_linked",
    }),
  });

  assert.equal(await mock.run(), false);
  assert.equal(mock.calls.github, 0);

  console.log("OK: GitHub未連携を検出する");
}

// 4. 再連携が必要
{
  const mock = createMock({
    getValidGitHubUserToken: async () => ({
      status: "relink_required",
    }),
  });

  assert.equal(await mock.run(), false);
  assert.equal(mock.calls.github, 0);

  console.log("OK: トークンの再連携要求を検出する");
}

// 5. GitHubユーザーIDが未登録
{
  const mock = createMock({
    getLinkedGitHubUserId: async () => null,
  });

  assert.equal(await mock.run(), false);
  assert.equal(mock.calls.github, 0);

  console.log("OK: GitHubユーザーID未登録を検出する");
}

// 6. 有効なインストールが存在しない
{
  const mock = createMock({
    findUserInstallationId: async () => null,
  });

  assert.equal(await mock.run(), false);

  console.log("OK: 有効なインストールがない状態を検出する");
}

// 7. Installation IDが変更されている
{
  const mock = createMock({
    findUserInstallationId: async () => 99999,
  });

  assert.equal(await mock.run(), false);

  console.log("OK: Installation IDの不一致を検出する");
}

// 8. アクセストークンが無効
{
  const mock = createMock({
    findUserInstallationId: async () => {
      throw httpError(401);
    },
  });

  assert.equal(await mock.run(), false);

  console.log("OK: 無効なアクセストークンを検出する");
}

// 9. GitHub APIの403・429・500
for (const status of [403, 429, 500]) {
  const mock = createMock({
    findUserInstallationId: async () => {
      throw httpError(status);
    },
  });

  await assert.rejects(mock.run, { status });

  console.log(`OK: HTTP ${status}を連携解除と誤判定しない`);
}

// 12. 通信障害
{
  const mock = createMock({
    findUserInstallationId: async () => {
      throw new Error("通信エラー");
    },
  });

  await assert.rejects(mock.run, /通信エラー/);

  console.log("OK: 通信障害を連携解除と誤判定しない");
}

// 13. DB障害
{
  const mock = createMock({
    getSavedInstallationId: async () => {
      throw new Error("DBエラー");
    },
  });

  await assert.rejects(mock.run, /DBエラー/);
  assert.equal(mock.calls.github, 0);

  console.log("OK: DB障害を連携解除と誤判定しない");
}

// 14. トークン取得時の障害
{
  const mock = createMock({
    getValidGitHubUserToken: async () => {
      throw new Error("トークン取得エラー");
    },
  });

  await assert.rejects(mock.run, /トークン取得エラー/);
  assert.equal(mock.calls.github, 0);

  console.log("OK: トークン取得障害を連携解除と誤判定しない");
}

console.log("\n全14件のテストに成功しました");
