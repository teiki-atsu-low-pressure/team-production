import type { Octokit } from "octokit";

import type { createPracticeRepo } from "./index.ts";
import type { getPracticeRepo, savePracticeRepo } from "./storage.ts";

type Dependencies = {
  getPracticeRepo: typeof getPracticeRepo;
  savePracticeRepo: typeof savePracticeRepo;
  createPracticeRepo: typeof createPracticeRepo;
};

export async function preparePracticeRepo(
  octokit: Octokit,
  userId: string,
  chapter: number,
  template: { owner: string; repo: string },
  deps: Dependencies,
  repoName?: string,
  githubLogin?: string,
) {
  const savedRepo = await deps.getPracticeRepo(userId, chapter);

  const login =
    githubLogin ?? (await octokit.rest.users.getAuthenticated()).data.login;

  if (savedRepo) {
    if (savedRepo.owner.toLowerCase() !== login.toLowerCase()) {
      return {
        status: 409,
        error: "保存済みリポジトリの所有者が一致しません",
      } as const;
    }

    const recoveredRepo = await deps.createPracticeRepo(octokit, {
      owner: login,
      name: savedRepo.repo,
      template,
    });

    if (
      recoveredRepo.owner.toLowerCase() !== savedRepo.owner.toLowerCase() ||
      recoveredRepo.name.toLowerCase() !== savedRepo.repo.toLowerCase()
    ) {
      return {
        status: 409,
        error: "復旧したリポジトリと保存情報が一致しません",
      } as const;
    }

    return {
      status: recoveredRepo.created ? 201 : 200,
      location: {
        owner: recoveredRepo.owner,
        repo: recoveredRepo.name,
      },
    } as const;
  }

  const repo = await deps.createPracticeRepo(octokit, {
    owner: login,
    template,
    name: repoName,
  });

  if (repo.owner.toLowerCase() !== login.toLowerCase()) {
    return {
      status: 409,
      error: "生成したリポジトリの所有者が一致しません",
    } as const;
  }

  const stored = await deps.savePracticeRepo(userId, chapter, {
    owner: repo.owner,
    repo: repo.name,
  });

  if (
    stored.owner.toLowerCase() !== login.toLowerCase() ||
    stored.repo.toLowerCase() !== repo.name.toLowerCase()
  ) {
    return {
      status: 409,
      error: "保存済みのリポジトリ情報が一致しません",
    } as const;
  }

  return {
    status: repo.created ? 201 : 200,
    location: stored,
  } as const;
}
