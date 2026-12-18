import assert from "node:assert/strict";
import type { Octokit } from "octokit";

import { prepareChapterRepo } from "../lib/practice-repo/prepare-chapter.ts";
import { PracticeRepoError } from "../lib/practice-repo/index.ts";
import { CHAPTER_CONFIG } from "../lib/quests/chapters.ts";

type Location = {
  owner: string;
  repo: string;
};

function createMock() {
  const owner = "test-user";
  const userId = "test-clerk-user";

  const repositories = new Map<string, string>();
  const database = new Map<string, Location>();

  const calls = {
    create: 0,
    save: 0,
  };

  let failSave = false;

  const octokit = {
    rest: {
      repos: {
        async get({ repo }: { repo: string }) {
          const template = repositories.get(repo);

          if (!template) {
            throw Object.assign(new Error("Not Found"), { status: 404 });
          }

          return {
            data: {
              owner: { login: owner },
              name: repo,
              html_url: `https://github.com/${owner}/${repo}`,
              template_repository: {
                full_name: template,
              },
            },
          };
        },

        async createUsingTemplate({
          template_owner,
          template_repo,
          name,
        }: {
          template_owner: string;
          template_repo: string;
          name: string;
        }) {
          calls.create++;

          repositories.set(name, `${template_owner}/${template_repo}`);

          return {
            data: {
              owner: { login: owner },
              name,
              html_url: `https://github.com/${owner}/${name}`,
            },
          };
        },

        async listCommits() {
          return {
            data: [{ sha: "test-commit" }],
          };
        },
      },
    },
  } as unknown as Octokit;

  const deps = {
    async getPracticeRepo(id: string, chapter: number) {
      return database.get(`${id}:${chapter}`) ?? null;
    },

    async savePracticeRepo(id: string, chapter: number, location: Location) {
      calls.save++;

      if (failSave) {
        failSave = false;
        throw new Error("練習用リポジトリ情報の保存に失敗しました");
      }

      const key = `${id}:${chapter}`;
      const existing = database.get(key);

      if (existing) return existing;

      database.set(key, location);
      return location;
    },
  };

  return {
    owner,
    userId,
    repositories,
    database,
    calls,

    failNextSave() {
      failSave = true;
    },

    prepare(questId: string, login = owner, id = userId) {
      return prepareChapterRepo(octokit, id, login, questId, deps);
    },
  };
}

async function main() {
  // 1～3. 全3章のリポジトリ生成
  const chapters = createMock();

  for (const [chapter, questId] of [
    [1, "1"],
    [2, "4"],
    [3, "7"],
  ] as const) {
    const result = await chapters.prepare(questId);
    const config = CHAPTER_CONFIG[chapter];

    assert.deepEqual(result, {
      status: 201,
      location: {
        owner: chapters.owner,
        repo: config.repoName,
      },
    });

    assert.equal(
      chapters.repositories.get(config.repoName),
      `${config.template.owner}/${config.template.repo}`,
    );

    console.log(`OK: 第${chapter}章のリポジトリを生成できる`);
  }

  // 4. 同じ章のリポジトリ再利用
  const reused = await chapters.prepare("2");

  assert.deepEqual(reused, {
    status: 200,
    location: {
      owner: chapters.owner,
      repo: "gitbuddy-chapter1",
    },
  });

  assert.equal(chapters.calls.create, 3);
  assert.equal(chapters.calls.save, 3);

  console.log("OK: 同じ章のリポジトリを重複生成しない");

  // 5. GitHub生成後のDB保存失敗
  const failure = createMock();

  failure.failNextSave();

  await assert.rejects(() => failure.prepare("1"), /保存に失敗しました/);

  assert.equal(failure.repositories.has("gitbuddy-chapter1"), true);

  assert.equal(failure.database.size, 0);
  assert.equal(failure.calls.create, 1);

  console.log("OK: GitHub生成後のDB保存失敗を検出できる");

  // 6. 保存失敗後の再実行
  const recovered = await failure.prepare("1");

  assert.deepEqual(recovered, {
    status: 200,
    location: {
      owner: failure.owner,
      repo: "gitbuddy-chapter1",
    },
  });

  assert.equal(failure.calls.create, 1);
  assert.equal(failure.calls.save, 2);
  assert.equal(failure.database.size, 1);

  console.log("OK: 保存失敗後も既存リポジトリを再利用できる");

  // 7. 異なるテンプレートの同名リポジトリ
  const collision = createMock();

  collision.repositories.set("gitbuddy-chapter1", "other-owner/other-template");

  await assert.rejects(
    () => collision.prepare("1"),
    (error: unknown) =>
      error instanceof PracticeRepoError && error.code === "name_taken",
  );

  assert.equal(collision.calls.create, 0);
  assert.equal(collision.calls.save, 0);

  console.log("OK: 異なるテンプレートの同名リポジトリを拒否する");

  // 8. 不正なクエストID
  const invalid = createMock();

  const invalidResult = await invalid.prepare("999");

  assert.equal(invalidResult.status, 404);
  assert.equal(invalid.calls.create, 0);
  assert.equal(invalid.calls.save, 0);

  console.log("OK: 不正なクエストIDを拒否する");

  // 9. 章ごとのDB管理
  assert.equal(chapters.database.size, 3);

  for (const chapter of [1, 2, 3] as const) {
    assert.equal(
      chapters.database.get(`${chapters.userId}:${chapter}`)?.repo,
      CHAPTER_CONFIG[chapter].repoName,
    );
  }

  console.log("OK: 章ごとのリポジトリ情報を分離できる");

  // 10. 所有者の不一致
  const mismatch = await chapters.prepare("1", "other-user");

  assert.equal(mismatch.status, 409);
  assert.equal(chapters.calls.create, 3);
  assert.equal(chapters.calls.save, 3);

  console.log("OK: 保存済みリポジトリの所有者不一致を拒否する");

  // 11. 所有者名の大文字・小文字
  const caseInsensitive = await chapters.prepare(
    "1",
    chapters.owner.toUpperCase(),
  );

  assert.equal(caseInsensitive.status, 200);

  console.log("OK: GitHubユーザー名の大文字・小文字の違いを許容する");
  // 12～14. 各章の削除済みリポジトリを復旧
  for (const [chapter, questId] of [
    [1, "1"],
    [2, "4"],
    [3, "7"],
  ] as const) {
    const mock = createMock();
    const config = CHAPTER_CONFIG[chapter];

    await mock.prepare(questId);

    mock.repositories.delete(config.repoName);

    const restored = await mock.prepare(questId);

    assert.deepEqual(restored, {
      status: 201,
      location: {
        owner: mock.owner,
        repo: config.repoName,
      },
    });

    assert.equal(mock.calls.create, 2);
    assert.equal(mock.calls.save, 1);

    assert.equal(
      mock.repositories.get(config.repoName),
      `${config.template.owner}/${config.template.repo}`,
    );

    console.log(`OK: 第${chapter}章の削除済みリポジトリを復旧できる`);
  }

  console.log("\nすべてOK. 練習用リポジトリ準備処理の確認に成功しました");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
