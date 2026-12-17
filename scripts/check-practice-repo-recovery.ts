import assert from "node:assert/strict";
import type { Octokit } from "octokit";
import { preparePracticeRepo } from "../lib/practice-repo/prepare.ts";

import {
  createPracticeRepo,
  PracticeRepoError,
} from "../lib/practice-repo/index.ts";

const owner = "test-user";
const name = "gitbuddy-chapter1";

const template = {
  owner: "teiki-atsu-low-pressure",
  repo: "gitbuddy-chapter1-template",
};

const options = {
  owner,
  name,
  template,
};

const htmlUrl = `https://github.com/${owner}/${name}`;

function httpError(status: number) {
  return Object.assign(new Error(`HTTP ${status}`), {
    status,
  });
}

function createMock({
  exists = true,
  correctTemplate = true,
  getError = 0,
  createError = 0,
  race = false,
} = {}) {
  let repositoryExists = exists;

  const calls = {
    get: 0,
    create: 0,
    commits: 0,
  };

  const octokit = {
    rest: {
      repos: {
        get: async () => {
          calls.get++;

          if (getError) {
            throw httpError(getError);
          }

          if (!repositoryExists) {
            throw httpError(404);
          }

          return {
            data: {
              html_url: htmlUrl,
              template_repository: {
                full_name: correctTemplate
                  ? `${template.owner}/${template.repo}`
                  : "other-user/other-template",
              },
            },
          };
        },

        createUsingTemplate: async () => {
          calls.create++;

          if (createError) {
            throw httpError(createError);
          }

          if (race) {
            repositoryExists = true;
            throw httpError(422);
          }

          repositoryExists = true;

          return {
            data: {
              html_url: htmlUrl,
            },
          };
        },

        listCommits: async () => {
          calls.commits++;

          return {
            data: [{ sha: "test-commit" }],
          };
        },
      },
    },
  } as unknown as Octokit;

  return { octokit, calls };
}

// 1. 保存済みリポジトリが存在する
{
  const { octokit, calls } = createMock();

  const result = await createPracticeRepo(octokit, options);

  assert.equal(result.created, false);
  assert.equal(result.owner, owner);
  assert.equal(result.name, name);
  assert.equal(calls.create, 0);

  console.log("OK: 既存リポジトリを再利用する");
}

// 2. 削除済みリポジトリを再生成する
{
  const { octokit, calls } = createMock({
    exists: false,
  });

  const result = await createPracticeRepo(octokit, options);

  assert.equal(result.created, true);
  assert.equal(result.owner, owner);
  assert.equal(result.name, name);
  assert.equal(calls.create, 1);
  assert.equal(calls.commits, 1);

  console.log("OK: 削除済みリポジトリを再生成する");
}

// 3. 同名の別リポジトリを再利用しない
{
  const { octokit, calls } = createMock({
    correctTemplate: false,
  });

  await assert.rejects(
    () => createPracticeRepo(octokit, options),
    (error: unknown) =>
      error instanceof PracticeRepoError && error.code === "name_taken",
  );

  assert.equal(calls.create, 0);

  console.log("OK: 同名の別リポジトリを拒否する");
}

// 4. 権限不足の場合は生成しない
{
  const { octokit, calls } = createMock({
    getError: 403,
  });

  await assert.rejects(
    () => createPracticeRepo(octokit, options),
    (error: unknown) =>
      error instanceof PracticeRepoError && error.code === "forbidden",
  );

  assert.equal(calls.create, 0);

  console.log("OK: 権限不足時の生成を防止する");
}

// 5. GitHub APIの障害時は生成しない
{
  const { octokit, calls } = createMock({
    getError: 500,
  });

  await assert.rejects(() => createPracticeRepo(octokit, options), {
    status: 500,
  });

  assert.equal(calls.create, 0);

  console.log("OK: GitHub API障害時の生成を防止する");
}

// 6. テンプレートが見つからない
{
  const { octokit, calls } = createMock({
    exists: false,
    createError: 404,
  });

  await assert.rejects(
    () => createPracticeRepo(octokit, options),
    (error: unknown) =>
      error instanceof PracticeRepoError && error.code === "template_not_found",
  );

  assert.equal(calls.create, 1);

  console.log("OK: テンプレート取得失敗を検出する");
}

// 7. 同時生成による競合を処理する
{
  const { octokit, calls } = createMock({
    exists: false,
    race: true,
  });

  const result = await createPracticeRepo(octokit, options);

  assert.equal(result.created, false);
  assert.equal(result.name, name);
  assert.equal(calls.get, 2);
  assert.equal(calls.create, 1);

  console.log("OK: 生成競合時に既存リポジトリを再利用する");
}

// 8. 再生成時に権限不足が発生する
{
  const { octokit } = createMock({
    exists: false,
    createError: 403,
  });

  await assert.rejects(
    () => createPracticeRepo(octokit, options),
    (error: unknown) =>
      error instanceof PracticeRepoError && error.code === "forbidden",
  );

  console.log("OK: 再生成時の権限不足を検出する");
}
// APIのリポジトリ準備処理を確認する
function createPrepareMock(
  saved: { owner: string; repo: string } | null,
  created = false,
  fail = false,
) {
  const calls = {
    read: 0,
    save: 0,
    create: 0,
  };

  let stored = saved;

  const octokit = {
    rest: {
      users: {
        getAuthenticated: async () => ({
          data: { login: owner },
        }),
      },
    },
  } as unknown as Octokit;

  const deps: Parameters<typeof preparePracticeRepo>[4] = {
    getPracticeRepo: async (userId, chapter) => {
      assert.equal(userId, "test-clerk-user");
      assert.equal(chapter, 1);

      calls.read++;
      return stored;
    },

    savePracticeRepo: async (userId, chapter, location) => {
      assert.equal(userId, "test-clerk-user");
      assert.equal(chapter, 1);

      calls.save++;
      stored = location;
      return location;
    },

    createPracticeRepo: async (_octokit, options) => {
      calls.create++;

      assert.equal(options.owner, owner);
      assert.deepEqual(options.template, template);

      if (saved) {
        assert.equal(options.name, saved.repo);
      }

      if (fail) {
        throw new PracticeRepoError("forbidden", "テスト用の復旧エラー");
      }

      const repoName = options.name ?? name;

      return {
        owner,
        name: repoName,
        htmlUrl: `https://github.com/${owner}/${repoName}`,
        created,
      };
    },
  };

  const run = () =>
    preparePracticeRepo(octokit, "test-clerk-user", 1, template, deps);

  return {
    run,
    calls,
    getStored: () => stored,
  };
}

// 9. 所有者が異なる場合は復旧しない
{
  const mock = createPrepareMock({
    owner: "other-user",
    repo: name,
  });

  const result = await mock.run();

  assert.equal(result.status, 409);
  assert.equal(mock.calls.create, 0);
  assert.equal(mock.calls.save, 0);

  console.log("OK: 所有者が異なる場合は復旧を拒否する");
}

// 10. 復旧成功時に正しい情報を返す
{
  const saved = { owner, repo: name };
  const mock = createPrepareMock(saved, true);

  const result = await mock.run();

  assert.deepEqual(result, {
    status: 201,
    location: saved,
  });

  assert.equal(mock.calls.create, 1);
  assert.equal(mock.calls.save, 0);
  assert.deepEqual(mock.getStored(), saved);

  console.log("OK: 復旧成功時に正しい情報を返す");
}

// 11. 復旧失敗時は保存情報を維持する
{
  const saved = { owner, repo: name };
  const mock = createPrepareMock(saved, false, true);

  await assert.rejects(
    mock.run,
    (error: unknown) =>
      error instanceof PracticeRepoError && error.code === "forbidden",
  );

  assert.equal(mock.calls.save, 0);
  assert.deepEqual(mock.getStored(), saved);

  console.log("OK: 復旧失敗時に保存情報を維持する");
}

// 12. 新規作成時はDBに保存する
{
  const mock = createPrepareMock(null, true);

  const result = await mock.run();

  assert.deepEqual(result, {
    status: 201,
    location: { owner, repo: name },
  });

  assert.equal(mock.calls.create, 1);
  assert.equal(mock.calls.save, 1);
  assert.deepEqual(mock.getStored(), {
    owner,
    repo: name,
  });

  console.log("OK: 新規作成時にリポジトリ情報を保存する");
}

// 13. 既存リポジトリは再利用する
{
  const saved = { owner, repo: name };
  const mock = createPrepareMock(saved);

  const result = await mock.run();

  assert.deepEqual(result, {
    status: 200,
    location: saved,
  });

  assert.equal(mock.calls.save, 0);

  console.log("OK: 保存済みリポジトリを再利用する");
}

console.log("\n全13件のテストに成功しました");
