import "server-only";

//Github Appのインストール情報
type GitHubInstallation = {
  id: number;
  app_id: number;
  account: {
    id: number;
    type: string;
  } | null;
  suspended_at: string | null;
};

//GitHub APIから返されるインストール一覧
type GitHubInstallationResponse = {
  total_count: number;
  installations: GitHubInstallation[];
};

//GitHub App Idを取得
function getGitHubAppId(): number {
  const appId = Number(process.env.GITHUB_APP_ID);
  if (!Number.isSafeInteger(appId) || appId <= 0) {
    throw new Error("GitHub App IDが正しくありません");
  }
  return appId;
}

//GitHubユーザーが所有するInstallation IDを取得
//呼び出し元でユーザー認証とGitHubユーザーIDの確認を行う
export async function findUserInstallationId(
  accessToken: string,
  githubUserId: number,
): Promise<number | null> {
  //アクセストークンの管理
  if (!accessToken) {
    throw new Error("アクセストークンがありません");
  }
  //GitHubユーザーIDの確認
  if (!Number.isSafeInteger(githubUserId) || githubUserId <= 0) {
    throw new Error("GitHubユーザーIDが正しくありません");
  }
  const appId = getGitHubAppId();

  //1ページ当たりの取得件数
  const perPage = 100;
  let page = 1;

  while (true) {
    //ユーザーがアクセス可能なインストール一覧のURL
    const url = new URL("https://api.github.com/user/installations");

    url.searchParams.set("per_page", String(perPage));
    url.searchParams.set("page", String(page));
    //GitHub APIからインストール一覧を取得
    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: "application/vnd.github+json",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) {
      throw Object.assign(
        new Error("GitHub Appのインストール情報の取得に失敗しました"),
        { status: response.status },
      );
    }
    const data = (await response.json()) as GitHubInstallationResponse;

    //レスポンスの形式を確認
    if (
      !Array.isArray(data.installations) ||
      !Number.isSafeInteger(data.total_count) ||
      data.total_count < 0
    ) {
      throw new Error("インストール情報の形式が正しくありません");
    }

    //本人の個人アカウントにインストールされているか確認
    const installation = data.installations.find(
      (item) =>
        item.app_id === appId &&
        item.account?.id === githubUserId &&
        item.account?.type === "User" &&
        item.suspended_at === null &&
        Number.isSafeInteger(item.id) &&
        item.id > 0,
    );
    //条件に一致するInstallation IDを返す
    if (installation) {
      return installation.id;
    }
    //すべてのインストール情報を確認した場合
    if (
      data.installations.length < perPage ||
      page * perPage >= data.total_count
    ) {
      return null;
    }
    //次のページを取得
    page++;
  }
}
