import { auth } from "@clerk/nextjs/server";
import { NextRequest } from "next/server";

import { exchangeGitHubCode } from "../../../../lib/github-oauth";
import { getLinkedGitHubUserId } from "../../../../lib/github-user-token";
import { findUserInstallationId } from "../../../../lib/github-user-installation";
import {
  saveGitHubConnection,
  relinkGitHubConnection,
} from "../../../../lib/github-connection";
import { handleGitHubCallback } from "../../../../lib/github-callback";

//GitHub OAuthコールバックAPI
export async function GET(request: NextRequest) {
  //実際の外部関数を渡してコールバック処理を実行
  return handleGitHubCallback(request, {
    auth,
    getLinkedGitHubUserId,
    exchangeGitHubCode,
    findUserInstallationId,
    saveGitHubConnection,
    relinkGitHubConnection,
    fetch,
  });
}
