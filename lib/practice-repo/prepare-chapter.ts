import type { Octokit } from "octokit";

import { createPracticeRepo } from "./index.ts";
import type { getPracticeRepo, savePracticeRepo } from "./storage.ts";
import { getChapterConfig } from "../quests/chapters.ts";

type Location = {
  owner: string;
  repo: string;
};

type Dependencies = {
  getPracticeRepo: typeof getPracticeRepo;
  savePracticeRepo: typeof savePracticeRepo;
};

type Result =
  | {
      status: 200 | 201;
      location: Location;
    }
  | {
      status: 404 | 409;
      error: string;
    };

export async function prepareChapterRepo(
  octokit: Octokit,
  userId: string,
  githubLogin: string,
  questId: string,
  deps: Dependencies,
): Promise<Result> {
  const config = getChapterConfig(questId);

  if (!config) {
    return {
      status: 404,
      error: "対応するクエストが見つかりません",
    };
  }

  const savedRepo = await deps.getPracticeRepo(userId, config.chapter);

  if (savedRepo) {
    if (savedRepo.owner.toLowerCase() !== githubLogin.toLowerCase()) {
      return {
        status: 409,
        error:
          "保存済みの練習用リポジトリと現在のGitHubアカウントが一致しません",
      };
    }

    return {
      status: 200,
      location: savedRepo,
    };
  }

  const repo = await createPracticeRepo(octokit, {
    owner: githubLogin,
    template: config.template,
    name: config.repoName,
  });

  const stored = await deps.savePracticeRepo(userId, config.chapter, {
    owner: repo.owner,
    repo: repo.name,
  });

  if (stored.owner.toLowerCase() !== githubLogin.toLowerCase()) {
    return {
      status: 409,
      error: "保存済みの練習用リポジトリの所有者が一致しません",
    };
  }

  return {
    status: repo.created ? 201 : 200,
    location: stored,
  };
}
