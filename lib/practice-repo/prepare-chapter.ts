import type { Octokit } from "octokit";

import { createPracticeRepo } from "./index.ts";
import { preparePracticeRepo } from "./prepare.ts";
import type { getPracticeRepo, savePracticeRepo } from "./storage.ts";
import { getChapterConfig } from "../quests/chapters.ts";

type Dependencies = {
  getPracticeRepo: typeof getPracticeRepo;
  savePracticeRepo: typeof savePracticeRepo;
};

export async function prepareChapterRepo(
  octokit: Octokit,
  userId: string,
  githubLogin: string,
  questId: string,
  deps: Dependencies,
) {
  const config = getChapterConfig(questId);

  if (!config) {
    return {
      status: 404,
      error: "対応するクエストが見つかりません",
    } as const;
  }

  return preparePracticeRepo(
    octokit,
    userId,
    config.chapter,
    config.template,
    {
      ...deps,
      createPracticeRepo,
    },
    config.repoName,
    githubLogin,
  );
}
