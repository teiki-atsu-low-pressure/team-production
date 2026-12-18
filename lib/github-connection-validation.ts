import type {
  getLinkedGitHubUserId,
  getValidGitHubUserToken,
} from "./github-user-token.ts";
import type { findUserInstallationId } from "./github-user-installation.ts";
import { isHttpError } from "./quest-check/conditions.ts";

type Dependencies = {
  getSavedInstallationId: (userId: string) => Promise<number | null>;
  getLinkedGitHubUserId: typeof getLinkedGitHubUserId;
  getValidGitHubUserToken: typeof getValidGitHubUserToken;
  findUserInstallationId: typeof findUserInstallationId;
};

// 保存情報と実際のGitHub Appの状態を確認する
export async function validateGitHubConnection(
  userId: string,
  deps: Dependencies,
): Promise<boolean> {
  const savedInstallationId = await deps.getSavedInstallationId(userId);

  if (!savedInstallationId) {
    return false;
  }

  const token = await deps.getValidGitHubUserToken(userId);

  if (token.status !== "ok") {
    return false;
  }

  const githubUserId = await deps.getLinkedGitHubUserId(userId);

  if (githubUserId === null) {
    return false;
  }

  try {
    const installationId = await deps.findUserInstallationId(
      token.accessToken,
      githubUserId,
    );

    return installationId !== null && installationId === savedInstallationId;
  } catch (error) {
    // 無効なアクセストークンの場合は再連携を促す
    if (isHttpError(error, 401)) {
      return false;
    }

    // 一時的な障害は連携解除として扱わない
    throw error;
  }
}
