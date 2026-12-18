import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";

import {
  getPendingGitHubConnection,
  completePendingGitHubConnection,
  deleteExpiredPendingGitHubConnections,
  isPendingGitHubConnectionCompleted,
} from "../../../../lib/github-pending-connection";

import { findUserInstallationId } from "../../../../lib/github-user-installation";

//キャッシュを使用しないレスポンス
function respond(status: string, code = 200) {
  return NextResponse.json(
    { status },
    {
      status: code,
      headers: {
        "Cache-Control": "no-store",
      },
    },
  );
}

//GitHub Appのインストール状況を確認する
export async function POST(request: NextRequest) {
  try {
    //別サイトからのリクエストを拒否する
    if (request.headers.get("origin") !== request.nextUrl.origin) {
      return respond("forbidden", 403);
    }

    //ログイン状態を確認する
    const { userId } = await auth();

    if (!userId) {
      return respond("unauthorized", 401);
    }

    //今回の認証試行IDを取得する
    const attemptId = request.nextUrl.searchParams.get("attemptId");

    if (
      !attemptId ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
        attemptId,
      )
    ) {
      return respond("invalid_attempt", 400);
    }
    //期限切れの認証情報を削除する
    await deleteExpiredPendingGitHubConnections(userId);

    //一時保存した認証情報を取得する
    const pending = await getPendingGitHubConnection(userId, attemptId);
    if (!pending) {
      //今回の認証試行が完了しているか確認する
      if (await isPendingGitHubConnectionCompleted(userId, attemptId)) {
        return respond("connected");
      }

      //認証処理の完了を待つ
      return respond("waiting");
    }

    //本人のGitHub Appインストール状況を確認する
    const installationId = await findUserInstallationId(
      pending.token.accessToken,
      pending.githubUserId,
    );

    //未インストールの場合は待機する
    if (installationId === null) {
      return respond("pending");
    }

    //正式なGitHub連携情報を保存する
    const completed = await completePendingGitHubConnection(
      userId,
      pending.attemptId,
      installationId,
    );

    if (!completed) {
      if (await isPendingGitHubConnectionCompleted(userId, attemptId)) {
        return respond("connected");
      }

      return respond("waiting");
    }

    //連携完了
    return respond("connected");
  } catch {
    return respond("error", 500);
  }
}
