import { auth } from "@clerk/nextjs/server";
import { Octokit } from "octokit";

import { getInstallationId } from "@/lib/github-installation";
import { getValidGitHubUserToken } from "@/lib/github-user-token";
import { createPracticeRepo, PracticeRepoError } from "@/lib/practice-repo";
import { getPracticeRepo, savePracticeRepo } from "@/lib/practice-repo/storage";
import { isHttpError } from "@/lib/quest-check/conditions";
import { getChapterConfig } from "@/lib/quests/chapters";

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
    // 1. Clerkのログイン状態を確認
    const { userId } = await auth();

    if (!userId) {
      return errorResponse("ログインが必要です", 401);
    }

    // 2. Content-Typeを確認
    const contentType = request.headers.get("content-type")?.split(";")[0];

    if (contentType?.trim().toLowerCase() !== "application/json") {
      return errorResponse("JSON でクエスト ID を指定してください", 415);
    }

    // 3. リクエストボディを取得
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

    if (typeof questId !== "string" || !questId.trim()) {
      return errorResponse("クエスト ID を指定してください", 400);
    }

    // 4. クエストIDから章ごとの設定を取得
    const config = getChapterConfig(questId);

    if (!config) {
      return errorResponse("対応するクエストが見つかりません", 404);
    }

    // 5. GitHubアクセストークンを取得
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

    // 6. GitHubユーザーを取得
    const octokit = new Octokit({
      auth: token.accessToken,
    });

    const { data: user } = await octokit.rest.users.getAuthenticated();

    // 7. 同じ章のリポジトリが保存されているか確認
    const savedRepo = await getPracticeRepo(userId, config.chapter);

    if (savedRepo) {
      // 別のGitHubアカウントへの再連携を考慮
      if (savedRepo.owner.toLowerCase() !== user.login.toLowerCase()) {
        return errorResponse(
          "保存済みの練習用リポジトリと現在のGitHubアカウントが一致しません",
          409,
        );
      }

      return repoResponse(savedRepo);
    }

    // 8. 章に対応するテンプレートからリポジトリを生成
    const repo = await createPracticeRepo(octokit, {
      owner: user.login,
      template: config.template,
      name: config.repoName,
    });

    // 9. Supabaseに章ごとのリポジトリ情報を保存
    const stored = await savePracticeRepo(userId, config.chapter, {
      owner: repo.owner,
      repo: repo.name,
    });

    // 同時実行時も保存済み所有者を確認
    if (stored.owner.toLowerCase() !== user.login.toLowerCase()) {
      return errorResponse(
        "保存済みの練習用リポジトリの所有者が一致しません",
        409,
      );
    }

    // 10. リポジトリ情報を返す
    return repoResponse(stored, repo.created ? 201 : 200);
  } catch (error) {
    if (error instanceof PracticeRepoError) {
      return errorResponse(error.message, repoErrorStatuses[error.code]);
    }

    if (isHttpError(error, 401)) {
      return errorResponse("GitHub と連携し直してください", 409);
    }

    if (isHttpError(error, 403)) {
      return errorResponse("練習用リポジトリを作成する権限がありません", 403);
    }

    return errorResponse("練習用リポジトリの準備に失敗しました", 500);
  }
}
