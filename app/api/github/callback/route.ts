import { auth } from "@clerk/nextjs/server";
import { NextRequest } from "next/server";

import { exchangeGitHubCode } from "../../../../lib/github-oauth";
import { getLinkedGitHubUserId } from "../../../../lib/github-user-token";
import { findUserInstallationId } from "../../../../lib/github-user-installation";
import { handleGitHubCallback } from "../../../../lib/github-callback";
import { getGitHubInstallUrl } from "../../../../lib/github";
import {
  savePendingGitHubConnection,
  completePendingGitHubConnection,
} from "../../../../lib/github-pending-connection";

export async function GET(request: NextRequest) {
  return handleGitHubCallback(request, {
    auth,
    getGitHubInstallUrl,
    savePendingGitHubConnection,
    completePendingGitHubConnection,
    getLinkedGitHubUserId,
    exchangeGitHubCode,
    findUserInstallationId,
    fetch,
  });
}
