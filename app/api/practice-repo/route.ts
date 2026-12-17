import { auth } from "@clerk/nextjs/server";
import { Octokit } from "octokit";

import { getInstallationId } from "@/lib/github-installation";
import { getValidGitHubUserToken } from "@/lib/github-user-token";
import { createPracticeRepo, PracticeRepoError } from "@/lib/practice-repo";
import { getPracticeRepo, savePracticeRepo } from "@/lib/practice-repo/storage";
import { isHttpError } from "@/lib/quest-check/conditions";
import { chapter1Quests } from "@/lib/quests/chapter1";

const CHAPTER = 1;
const chapter1Template = {
  owner: "teiki-atsu-low-pressure",
  repo: "gitbuddy-chapter1-template",
};

const repoErrorStatuses: Record<PracticeRepoError["code"], number> = {
  template_not_found: 502,
  name_taken: 409,
  forbidden: 403,
  not_ready: 503,
};

function errorResponse(error: string, status: number) {
  return Response.json({ error }, { status });
}

function repoResponse(location: { owner: string; repo: string }, status = 200) {
  const { owner, repo } = location;
  const url = `https://github.com/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;
  return Response.json({ owner, repo, url }, { status });
}

export async function POST(request: Request) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return errorResponse("ログインが必要です", 401);
    }

    const contentType = request.headers.get("content-type")?.split(";")[0];
    if (contentType?.trim().toLowerCase() !== "application/json") {
      return errorResponse("JSON でクエスト ID を指定してください", 415);
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return errorResponse("リクエストの JSON が正しくありません", 400);
    }
    const questId =
      typeof body === "object" && body !== null && "questId" in body
        ? body.questId
        : undefined;
    if (typeof questId !== "string" || !questId) {
      return errorResponse("クエスト ID を指定してください", 400);
    }

    // プレイ画面の番号と、既存の第1章クエスト定義の ID に対応する。
    if (
      !["1", "2", "3"].includes(questId) &&
      !chapter1Quests.some((quest) => quest.id === questId)
    ) {
      return errorResponse("第1章のクエストを指定してください", 404);
    }

    const token = await getValidGitHubUserToken(userId);
    if (token.status === "not_linked") {
      return errorResponse("先に GitHub と連携してください", 409);
    }
    if (
      token.status === "relink_required" ||
      (await getInstallationId(userId)) === null
    ) {
      return errorResponse("GitHub と連携し直してください", 409);
    }

    const savedRepo = await getPracticeRepo(userId, CHAPTER);
    if (savedRepo) {
      return repoResponse(savedRepo);
    }

    const octokit = new Octokit({ auth: token.accessToken });
    const { data: user } = await octokit.rest.users.getAuthenticated();
    const repo = await createPracticeRepo(octokit, {
      owner: user.login,
      template: chapter1Template,
    });
    const stored = await savePracticeRepo(userId, CHAPTER, {
      owner: repo.owner,
      repo: repo.name,
    });
    return repoResponse(stored, repo.created ? 201 : 200);
  } catch (error) {
    if (error instanceof PracticeRepoError) {
      return errorResponse(error.message, repoErrorStatuses[error.code]);
    }
    if (isHttpError(error, 401)) {
      return errorResponse("GitHub と連携し直してください", 409);
    }
    return errorResponse("練習用リポジトリの準備に失敗しました", 500);
  }
}
