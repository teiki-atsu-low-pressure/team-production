import assert from "node:assert/strict";
import { findUserInstallationId } from "../lib/github-user-installation.ts";

async function main() {
  //テスト用の情報
  const accessToken = "test-access-token";
  const githubUserId = 123456789;
  const installationId = 987654321;
  const appId = Number(process.env.GITHUB_APP_ID);

  if (!Number.isSafeInteger(appId) || appId <= 0) {
    throw new Error("GitHub App IDが設定されていません");
  }

  //テスト用のインストール情報
  const installation = {
    id: installationId,
    app_id: appId,
    account: {
      id: githubUserId,
      type: "User",
    },
    suspended_at: null,
  };
  //本来のfetchを保存
  const originalFetch = globalThis.fetch;
  //Github APIのレスポンスを再現
  function mockInstallations(installations: unknown[]) {
    globalThis.fetch = async () => {
      return Response.json({
        total_count: installations.length,
        installations,
      });
    };
  }
  try {
    //正常なInstallation IDを取得できるか確認
    globalThis.fetch = async (input, init) => {
      const url = new URL(String(input));
      const headers = new Headers(init?.headers);
      assert.equal(
        url.origin + url.pathname,
        "https://api.github.com/user/installations",
      );
      assert.equal(url.searchParams.get("per_page"), "100");
      assert.equal(url.searchParams.get("page"), "1");
      assert.equal(headers.get("Authorization"), `Bearer ${accessToken}`);
      return Response.json({
        total_count: 1,
        installations: [installation],
      });
    };
    assert.equal(
      await findUserInstallationId(accessToken, githubUserId),
      installationId,
    );
    console.log("OK: 正しいInstallation IDを取得できる");

    //未インストールの場合
    mockInstallations([]);

    assert.equal(await findUserInstallationId(accessToken, githubUserId), null);
    console.log("OK: 未インストールの場合はnullが返る");

    //異なるGithub Appの場合
    mockInstallations([
      {
        ...installation,
        app_id: appId + 1,
      },
    ]);
    assert.equal(await findUserInstallationId(accessToken, githubUserId), null);
    console.log("OK: 異なるGitHub Appは対象外になる");

    //他人のアカウントの場合
    mockInstallations([
      {
        ...installation,
        account: {
          id: githubUserId + 1,
          type: "User",
        },
      },
    ]);
    assert.equal(await findUserInstallationId(accessToken, githubUserId), null);
    console.log("OK: 他人のInstallation IDは取得しない");

    //Organizationの場合
    mockInstallations([
      {
        ...installation,
        account: {
          id: githubUserId,
          type: "Organization",
        },
      },
    ]);
    assert.equal(await findUserInstallationId(accessToken, githubUserId), null);
    console.log("OK: Organizationは対象外になる");

    //インストールが停止されている場合
    mockInstallations([
      {
        ...installation,
        suspended_at: new Date().toISOString(),
      },
    ]);
    assert.equal(await findUserInstallationId(accessToken, githubUserId), null);
    console.log("OK: 停止中のインストールは対象外になる");
    //不正なInstallation IDの場合
    mockInstallations([
      {
        ...installation,
        id: -1,
      },
    ]);

    assert.equal(await findUserInstallationId(accessToken, githubUserId), null);
    console.log("OK: 不正なInstallation IDは取得しない");

    //アカウント情報がない場合
    mockInstallations([
      {
        ...installation,
        account: null,
      },
    ]);
    assert.equal(await findUserInstallationId(accessToken, githubUserId), null);
    console.log("OK: アカウント情報がない場合は対象外になる");

    //複数ページに分かれている場合
    let requestCount = 0;

    globalThis.fetch = async (input) => {
      const url = new URL(String(input));
      requestCount++;

      assert.equal(url.searchParams.get("page"), String(requestCount));
      if (requestCount === 1) {
        return Response.json({
          total_count: 101,
          installations: Array.from({ length: 100 }, (_, index) => ({
            ...installation,
            id: index + 1,
            account: {
              id: githubUserId + 1,
              type: "User",
            },
          })),
        });
      }
      return Response.json({
        total_count: 101,
        installations: [installation],
      });
    };
    assert.equal(
      await findUserInstallationId(accessToken, githubUserId),
      installationId,
    );
    assert.equal(requestCount, 2);
    console.log("OK: 複数ページからInstallation IDを取得できる");

    //アクセストークンが空の場合
    await assert.rejects(
      () => findUserInstallationId("", githubUserId),
      /アクセストークンがありません/,
    );
    console.log("OK: 空のアクセストークンを拒否できる");

    //GitHubユーザーIDが不正な場合
    await assert.rejects(
      () => findUserInstallationId(accessToken, -1),
      /GitHubユーザーIDが正しくありません/,
    );
    console.log("OK: 不正なGitHubユーザーIDを拒否できる");

    //GitHub APIでエラーが発生した場合
    globalThis.fetch = async () => {
      return new Response(null, {
        status: 500,
      });
    };
    await assert.rejects(
      () => findUserInstallationId(accessToken, githubUserId),
      /インストール情報の取得に失敗しました/,
    );
    console.log("OK: GitHub APIのエラー検出できる");

    //不正なレスポンスが返された場合
    globalThis.fetch = async () => {
      return Response.json({
        total_count: 1,
        installations: null,
      });
    };
    await assert.rejects(
      () => findUserInstallationId(accessToken, githubUserId),
      /インストール情報の形式が正しくありません/,
    );
    console.log("OK: 不正なレスポンスを検出できる");
  } finally {
    //本来のfetchに戻す
    global.fetch = originalFetch;
  }
  console.log("すべてOK. Installation IDの取得・所有者確認に成功しました");
}
main().catch(() => {
  console.error("Installation IDの動作確認に失敗しました");
  process.exitCode = 1;
});
