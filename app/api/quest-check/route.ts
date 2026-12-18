import { auth } from "@clerk/nextjs/server";
import { Octokit } from "octokit";

import { getInstallationId } from "@/lib/github-installation";
import {
  getLinkedGitHubUserId,
  getValidGitHubUserToken,
} from "@/lib/github-user-token";
import { findUserInstallationId } from "@/lib/github-user-installation";
import { getPracticeRepo } from "@/lib/practice-repo/storage";
import { checkQuest, QuestCheckError } from "@/lib/quest-check";
import { isHttpError } from "@/lib/quest-check/conditions";
import { chapter1Quests } from "@/lib/quests/chapter1";

// 現在は第1章のみ対応
const CHAPTER = 1;

// フロントエンドのIDとバックエンドのIDを対応させる
const QUEST_ID_MAP: Readonly<Record<string, string>> = {
  "1": "chapter1-first-push",
  "2": "chapter1-create-branch",
  "3": "chapter1-first-pr",
};

// 達成判定処理のエラーに対応するHTTPステータス
const questErrorStatuses: Record<QuestCheckError["code"], number> = {
  unknown_quest: 404,
  repo_not_found: 404,
  forbidden: 403,
};

// エラーレスポンスを共通化
function errorResponse(error: string, status: number) {
  return Response.json({ error }, { status });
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
      return errorResponse("JSONでクエスト情報を指定してください", 415);
    }

    // 3. リクエストボディを取得
    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return errorResponse("リクエストのJSONが正しくありません", 400);
    }

    // 4. リクエストの形式を確認
    if (
      typeof body !== "object" ||
      body === null ||
      !("questId" in body) ||
      !("owner" in body) ||
      !("repo" in body)
    ) {
      return errorResponse("クエストIDとリポジトリ情報を指定してください", 400);
    }

    const { questId, owner, repo } = body;

    if (
      typeof questId !== "string" ||
      !questId.trim() ||
      typeof owner !== "string" ||
      !owner.trim() ||
      typeof repo !== "string" ||
      !repo.trim()
    ) {
      return errorResponse(
        "クエストIDまたはリポジトリ情報が正しくありません",
        400,
      );
    }

    // 5. クエストIDをバックエンド側のIDに変換
    const internalQuestId = Object.hasOwn(QUEST_ID_MAP, questId)
      ? QUEST_ID_MAP[questId]
      : questId;

    // 第1章のクエストであることを確認
    if (!chapter1Quests.some((quest) => quest.id === internalQuestId)) {
      return errorResponse("対応するクエストが見つかりません", 404);
    }

    // 6. GitHubアクセストークンを取得
    const token = await getValidGitHubUserToken(userId);

    if (token.status === "not_linked") {
      return errorResponse("先にGitHubと連携してください", 409);
    }

    if (token.status === "relink_required") {
      return errorResponse("GitHubと連携し直してください", 409);
    }

    const savedInstallationId = await getInstallationId(userId);
    const githubUserId = await getLinkedGitHubUserId(userId);

    if (savedInstallationId === null || githubUserId === null) {
      return errorResponse("GitHubと連携し直してください", 409);
    }

    const currentInstallationId = await findUserInstallationId(
      token.accessToken,
      githubUserId,
    );

    if (
      currentInstallationId === null ||
      currentInstallationId !== savedInstallationId
    ) {
      return errorResponse(
        "GitHub Appの連携が無効です。連携画面（/connect）から再連携してください",
        409,
      );
    }

    // 7. DBに保存された練習用リポジトリを取得
    const savedRepo = await getPracticeRepo(userId, CHAPTER);

    if (!savedRepo) {
      return errorResponse("先に練習用リポジトリを作成してください", 409);
    }

    // 8. リクエストされたリポジトリが本人のものか確認
    if (
      savedRepo.owner.toLowerCase() !== owner.toLowerCase() ||
      savedRepo.repo.toLowerCase() !== repo.toLowerCase()
    ) {
      return errorResponse("登録された練習用リポジトリと一致しません", 403);
    }

    // 9. GitHub APIクライアントを作成
    const octokit = new Octokit({
      auth: token.accessToken,
    });

    // 現在のGitHubユーザーと保存済み所有者を確認
    const { data: githubUser } = await octokit.rest.users.getAuthenticated();

    if (githubUser.login.toLowerCase() !== savedRepo.owner.toLowerCase()) {
      return errorResponse("練習用リポジトリの所有者が一致しません", 403);
    }

    // 10. 既存の達成判定処理を呼び出す
    const result = await checkQuest(
      octokit,
      {
        owner: savedRepo.owner,
        repo: savedRepo.repo,
      },
      internalQuestId,
    );

    // 11. フロントエンド側のIDで結果を返す
    return Response.json(
      {
        ...result,
        questId,
      },
      { status: 200 },
    );
  } catch (error) {
    // 達成判定処理で発生したエラー
    if (error instanceof QuestCheckError) {
      return errorResponse(error.message, questErrorStatuses[error.code]);
    }

    // GitHub認証エラー
    if (isHttpError(error, 401)) {
      return errorResponse("GitHubと連携し直してください", 409);
    }

    if (isHttpError(error, 403)) {
      return errorResponse("GitHubリポジトリを確認する権限がありません", 403);
    }

    // その他の予期しないエラー
    return errorResponse("クエストの達成判定に失敗しました", 500);
  }
}
