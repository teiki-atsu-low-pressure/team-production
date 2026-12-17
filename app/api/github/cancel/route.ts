import { auth } from "@clerk/nextjs/server";
import { NextRequest, NextResponse } from "next/server";

import {
  deletePendingGitHubConnection,
  isPendingGitHubConnectionCompleted,
} from "../../../../lib/github-pending-connection";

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

//GitHub連携を中止する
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

    //認証試行IDを確認する
    const attemptId = request.nextUrl.searchParams.get("attemptId");

    if (
      !attemptId ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
        attemptId,
      )
    ) {
      return respond("invalid_attempt", 400);
    }

    //未完了の認証試行だけ削除する
    await deletePendingGitHubConnection(userId, attemptId);

    //キャンセル直前に連携が完了した場合
    if (await isPendingGitHubConnectionCompleted(userId, attemptId)) {
      return respond("connected");
    }

    return respond("cancelled");
  } catch {
    return respond("error", 500);
  }
}
