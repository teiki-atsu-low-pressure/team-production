# バックエンド API 仕様書

GitBuddy のフロントエンドとバックエンドを接続するための仕様書です。

このドキュメントは現在の実装および本 PR の変更内容を基準とします。
API の仕様を変更した場合は、このドキュメントも更新してください。

## API 一覧

| メソッド | エンドポイント | 用途 | 状態 |
|---|---|---|---|
| GET | `/api/github/authorize` | GitHub OAuth 認証開始 | 実装済み |
| GET | `/api/github/callback` | GitHub OAuth コールバック | 実装済み |
| POST | `/api/practice-repo` | 練習用リポジトリの準備 | 実装済み |
| POST | `/api/quest-check` | クエスト達成判定 | 実装済み（画面未接続） |

## 共通仕様

### 認証

各 API は Clerk のログイン情報を使用してユーザーを識別する。

- 未ログインの場合は HTTP 401 を返す
- ユーザー ID はサーバー側で取得する
- フロントエンドからユーザー ID を送信する必要はない
- GitHub のアクセストークンはサーバー側で管理する
- アクセストークンや秘密鍵をブラウザに返さない

### エラーレスポンス

API のエラーレスポンスは以下の形式とする。

```json
{
  "error": "エラーメッセージ"
}
```

フロントエンドでは HTTP ステータスコードと
エラーメッセージを確認して処理を分岐する。

## GitHub OAuth 認証開始

### エンドポイント

`GET /api/github/authorize`

実装ファイル：
[app/api/github/authorize/route.ts](../app/api/github/authorize/route.ts)

### 用途

ログイン済みユーザーを GitHub の認証画面へ移動させる。

### リクエスト

リクエストボディおよびクエリパラメータは不要。

### 処理内容

1. Clerk のログイン状態を確認する
2. CSRF 対策用の state を生成する
3. PKCE 用の code verifier を生成する
4. GitHub の認証 URL を生成する
5. 認証に必要な情報を Cookie に保存する
6. GitHub の認証画面へリダイレクトする

### Cookie

| 名前 | 用途 |
|---|---|
| `github_oauth_state` | CSRF 対策 |
| `github_oauth_verifier` | PKCE による認証 |
| `github_oauth_user_id` | 認証開始時のユーザー確認 |

Cookie の有効期限は 600 秒とする。

- HttpOnly を有効にする
- SameSite は Lax とする
- 本番環境では Secure を有効にする
- Cookie のパスは `/api/github/callback` とする

### レスポンス

| ステータス | 内容 |
|---|---|
| 307 | GitHub の認証画面へリダイレクト |
| 401 | 未ログイン |
| 500 | GitHub 認証の開始に失敗 |

### 呼び出し例

ブラウザの画面遷移によって認証を開始する。

```ts
window.location.href = "/api/github/authorize";
```

外部の認証画面へ移動するため、通常の JSON API として
fetch で呼び出すのではなく、ブラウザを遷移させる。

## GitHub OAuth コールバック

### エンドポイント

`GET /api/github/callback`

実装ファイル：

- [app/api/github/callback/route.ts](../app/api/github/callback/route.ts)
- [lib/github-callback.ts](../lib/github-callback.ts)

### 用途

GitHub の認証結果を受け取り、ユーザーの連携情報を保存する。

### クエリパラメータ

| 名前 | 内容 |
|---|---|
| `code` | GitHub から返された認可コード |
| `state` | 認証開始時に生成した state |
| `error` | 認証失敗・キャンセル時のエラー情報 |

正常時は code と state が必要となる。

### 処理内容

1. Clerk のログイン状態を確認する
2. 認可コードと認証用 Cookie を確認する
3. state の一致を確認する
4. 認証開始時と同じユーザーであることを確認する
5. GitHub のアクセストークンを取得する
6. GitHub ユーザー情報を取得する
7. 連携済みの GitHub ユーザー ID を確認する
8. 本人の Installation ID を取得する
9. 新規連携または再連携の情報を保存する
10. 認証用 Cookie を削除する
11. ホーム画面へリダイレクトする

### 新規連携と再連携

- 未連携の場合は連携情報を新規保存する
- 同じ GitHub アカウントでの再連携を許可する
- 異なる GitHub アカウントへの再連携は拒否する
- Installation ID と暗号化したトークンを一括保存・更新する
- 再連携時も既存のクエスト進捗を保持する

### 正常時のレスポンス

HTTP 307 で以下の URL にリダイレクトする。

```text
/?github=connected
```

### エラーレスポンス

| ステータス | 内容 |
|---|---|
| 400 | 認証キャンセル、認証情報不足、state 不一致 |
| 401 | 未ログイン |
| 403 | ユーザー情報不一致、利用可能な GitHub App が存在しない |
| 409 | 連携済みの GitHub アカウントと一致しない |
| 502 | GitHub ユーザー情報の取得失敗、不正なユーザー ID |
| 500 | トークン取得・連携情報保存などの処理失敗 |

エラー発生時も認証用 Cookie を削除する。

### 注意事項

- フロントエンドから直接呼び出す必要はない
- GitHub の認証画面から自動的に呼び出される
- GitHub App は本人の個人アカウントにインストールする
- Organization の Installation ID は対象外とする
- 停止中のインストールは対象外とする
- GitHub App が未インストールの場合は連携を完了できない

## 練習用リポジトリの準備

### エンドポイント

`POST /api/practice-repo`

実装ファイル：

- [app/api/practice-repo/route.ts](../app/api/practice-repo/route.ts)
- [lib/practice-repo/index.ts](../lib/practice-repo/index.ts)
- [lib/practice-repo/storage.ts](../lib/practice-repo/storage.ts)

### 用途

GitHub のテンプレートから練習用リポジトリを作成する。

保存済みの練習用リポジトリが存在する場合は、
そのリポジトリ情報を返す。

### 利用条件

- Clerk にログインしていること
- GitHub との連携が完了していること
- 有効な GitHub ユーザーアクセストークンが存在すること
- Installation ID が登録されていること
- 第 1〜3 章のクエストであること

### リクエストヘッダー

```text
Content-Type: application/json
```

### リクエストボディ

```json
{
  "questId": "1"
}
```

| 項目 | 型 | 必須 | 内容 |
|---|---|---|---|
| `questId` | string | 必須 | クエスト ID |

プレイ画面のクエスト ID（`1`〜`9`）と、
第 1 章のクエスト定義に登録されている ID に対応する。

### リポジトリ情報

| 項目 | 内容 |
|---|---|
| 対象章 | 第 1〜3 章 |
| テンプレート所有者 | `teiki-atsu-low-pressure` |
| テンプレート名 | `gitbuddy-chapter1-template`、`gitbuddy-chapter2-template`、`gitbuddy-chapter3-template` |
| 練習用リポジトリ名 | `gitbuddy-chapter1`、`gitbuddy-chapter2`、`gitbuddy-chapter3` |
| 公開設定 | public |

ユーザーごと、章ごとに練習用リポジトリ情報を保存する。

| 対象章 | クエスト ID | テンプレート名 | 練習用リポジトリ名 |
|---|---|---|---|
| 第 1 章 | 1〜3 | `gitbuddy-chapter1-template` | `gitbuddy-chapter1` |
| 第 2 章 | 4〜6 | `gitbuddy-chapter2-template` | `gitbuddy-chapter2` |
| 第 3 章 | 7〜9 | `gitbuddy-chapter3-template` | `gitbuddy-chapter3` |

同じ章のクエストでは、同一の練習用リポジトリを再利用する。

GitHub の認証済みユーザーと保存済みリポジトリの所有者を照合し、
一致しない場合は HTTP 409 を返す。

### 処理内容

1. Clerk のログイン状態を確認する
2. Content-Type を確認する
3. JSON の形式を確認する
4. クエスト ID を確認する
5. GitHub のアクセストークンを確認する
6. Installation ID を確認する
7. GitHub ユーザー情報を取得する
8. 対象章の保存済みリポジトリ情報を取得する
9. 保存済みの場合は所有者を照合して情報を返す
10. テンプレートからリポジトリを作成または再利用する
11. リポジトリ情報を Supabase に保存する
12. リポジトリ情報を返す

### 正常時のレスポンス

```json
{
  "owner": "example-user",
  "repo": "gitbuddy-chapter1",
  "url": "https://github.com/example-user/gitbuddy-chapter1"
}
```

| 項目 | 型 | 内容 |
|---|---|---|
| `owner` | string | リポジトリの所有者 |
| `repo` | string | リポジトリ名 |
| `url` | string | リポジトリの URL |

### HTTP ステータス

| ステータス | 内容 |
|---|---|
| 200 | 既存リポジトリの情報を取得 |
| 201 | 新規リポジトリの作成に成功 |
| 400 | 不正な JSON、クエスト ID の不足 |
| 401 | 未ログイン |
| 403 | GitHub の操作権限不足 |
| 404 | 存在しないクエスト |
| 409 | GitHub 未連携、再連携が必要、リポジトリ名の競合、所有者の不一致 |
| 415 | Content-Type が application/json ではない |
| 500 | リポジトリ準備処理の失敗 |
| 502 | テンプレートが見つからない |
| 503 | リポジトリの初期化が完了していない |

### 呼び出し例

```ts
async function preparePracticeRepo(questId: string) {
  const response = await fetch("/api/practice-repo", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ questId }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.error ?? "練習用リポジトリの準備に失敗しました",
    );
  }

  return data;
}
```

HTTP 200 と 201 はどちらも正常終了として扱う。

### エラー発生時の対応

| 状況 | 対応 |
|---|---|
| 未ログイン | ログイン画面へ誘導する |
| GitHub 未連携 | GitHub 連携画面へ誘導する |
| 再連携が必要 | GitHub 連携画面へ誘導する |
| リポジトリ名の競合 | エラー内容を表示する |
| リポジトリの初期化待ち | 時間を置いて再試行する |
| 通信・サーバー障害 | エラー内容を表示し、再試行を案内する |

HTTP 409 は複数の原因で返されるため、
ステータスコードだけで再連携が必要と判断しないこと。

### 動作確認状況

- 全 3 章の練習用リポジトリ生成を確認済み
- 同じ章のリポジトリ再利用を確認済み
- 第 2 章の初回生成時間：13.4 秒
- 第 3 章の初回生成時間：10.8 秒
- 保存済みリポジトリの再利用時間：約 0.8〜1.3 秒
- 上記の時間はローカル開発環境での計測結果であり、保証値ではない

### 現在の制限事項


- 保存済みリポジトリの存在確認は行っていない
- GitHub 上でリポジトリを削除した場合の復旧処理は未反映
- Installation ID の登録有無を確認するが、実際のインストール状態までは確認していない
- クエストの達成判定はこの API では行わない

## クエスト達成判定

### エンドポイント

`POST /api/quest-check`

実装ファイル：

- [app/api/quest-check/route.ts](../app/api/quest-check/route.ts)
- [lib/quests/](../lib/quests/)
- [lib/quest-check/](../lib/quest-check/)

### 用途

GitHub 上の練習用リポジトリを参照し、
クエストに設定された達成条件を満たしているか判定する。

### 利用条件

- Clerk にログインしていること
- GitHub との連携が完了していること
- 有効な GitHub ユーザーアクセストークンが存在すること
- Installation ID が登録されていること
- 練習用リポジトリが準備されていること
- 第 1 章のクエストであること

### リクエストヘッダー

```text
Content-Type: application/json
```

### リクエストボディ

```json
{
  "questId": "1",
  "owner": "example-user",
  "repo": "gitbuddy-chapter1"
}
```

| 項目 | 型 | 必須 | 内容 |
|---|---|---|---|
| `questId` | string | 必須 | クエスト ID |
| `owner` | string | 必須 | リポジトリの所有者 |
| `repo` | string | 必須 | リポジトリ名 |

### 対応するクエスト ID

| プレイ画面の ID | バックエンドのクエスト ID | 判定条件 |
|---|---|---|
| `1` | `chapter1-first-push` | コミットの Push |
| `2` | `chapter1-create-branch` | ブランチの作成 |
| `3` | `chapter1-first-pr` | ブランチと Pull Request の作成 |

現在のバックエンドのクエスト定義は暫定的なものであり、
プレイ画面のミッション内容とは一致していない場合がある。

### 処理内容

1. Clerk のログイン状態を確認する
2. Content-Type を確認する
3. JSON の形式と必須項目を確認する
4. クエスト ID を確認する
5. GitHub のアクセストークンを確認する
6. Installation ID を確認する
7. 保存済みの練習用リポジトリ情報を取得する
8. リクエストされたリポジトリと保存済みの情報を照合する
9. GitHub ユーザー情報とリポジトリ所有者を確認する
10. GitHub API を使用して達成条件を判定する
11. 判定結果を返す

### 正常時のレスポンス

```json
{
  "questId": "1",
  "passed": true,
  "checks": [
    {
      "type": "commits_pushed",
      "passed": true,
      "message": "達成条件を満たしています"
    }
  ]
}
```

上記の message はレスポンス形式を示すための例とする。

| 項目 | 型 | 内容 |
|---|---|---|
| `questId` | string | リクエストされたクエスト ID |
| `passed` | boolean | すべての達成条件を満たしているか |
| `checks` | array | 各達成条件の判定結果 |
| `checks[].type` | string | 達成条件の種類 |
| `checks[].passed` | boolean | 個別の達成条件を満たしているか |
| `checks[].message` | string | 判定結果のメッセージ |

達成条件を満たしていない場合も HTTP 200 を返す。
その場合は passed が false となる。

### HTTP ステータス

| ステータス | 内容 |
|---|---|
| 200 | 達成判定処理の正常終了 |
| 400 | 不正な JSON、必須項目の不足 |
| 401 | 未ログイン |
| 403 | リポジトリ情報の不一致、GitHub の操作権限不足 |
| 404 | 存在しないクエスト、リポジトリが見つからない |
| 409 | GitHub 未連携、再連携が必要、練習用リポジトリ未準備 |
| 415 | Content-Type が application/json ではない |
| 500 | 達成判定処理の失敗 |

### 呼び出し例

```ts
async function checkQuest(
  questId: string,
  owner: string,
  repo: string,
) {
  const response = await fetch("/api/quest-check", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      questId,
      owner,
      repo,
    }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(
      data.error ?? "クエストの達成判定に失敗しました",
    );
  }

  return data;
}
```

### フロントエンドとの接続状況

練習用リポジトリの生成とクエスト達成判定の
モック切り替えを分離している。

| 機能 | 第 1 章 | 第 2・3 章 |
|---|---|---|
| GitHub アカウント連携 | 実 API | 実 API |
| 練習用リポジトリ生成 | 実 API | 実 API |
| エディター操作 | 疑似操作 | 疑似操作 |
| ターミナル操作 | 疑似操作 | 疑似操作 |
| クエスト達成判定 | 疑似操作に基づく判定 | 疑似操作に基づく判定 |

現在のプレイ画面では以下の変数で制御する。

- `USE_MOCK_REPO_API`：練習用リポジトリ生成の切り替え
- `USE_MOCK_QUEST_CHECK_API`：クエスト達成判定の切り替え

疑似ターミナルの操作は実際の GitHub リポジトリに
反映されないため、プレイ画面では実 API による
達成判定を有効化していない。

### 動作確認状況

- 未ログイン時に HTTP 401 が返ることを確認済み
- 全 3 章・全 9 話を疑似ターミナルでクリアできることを確認済み
- TypeScript、Lint、Build の確認済み
- 実 API の正常系・各エラーケースの検証は未完了

### 現在の制限事項

- 第 1 章のみ対応している
- バックエンドの達成条件は暫定的な定義である
- 現在のプレイ画面では達成判定 API を使用していない
- 疑似ターミナルの操作結果を直接判定する API ではない
- GitHub 上で確認できないローカル操作は直接判定できない
- クエスト進捗のデータベース保存はこの API では行わない
- 実 API の利用方針はチーム内で調整する

## データベース

テーブル定義は
[supabase/migrations/](../supabase/migrations/) を参照する。

| テーブル | 用途 |
|---|---|
| `users` | Clerk ユーザー情報・Installation ID |
| `github_user_tokens` | 暗号化された GitHub トークン |
| `quests` | クエスト情報 |
| `user_quest_progress` | ユーザーごとのクエスト進捗 |
| `practice_repos` | ユーザー・章ごとの練習用リポジトリ情報 |

テーブルが存在することと、画面からの保存処理が
実装されていることは区別する。

## 動作確認

### GitHub OAuth コールバック

```bash
npm run github:callback:check
```

### GitHub App のインストール情報取得

```bash
npm run github:user-installation:check
```
### クエスト達成判定 API

開発サーバーを起動する。

```bash
npm run dev
```

未ログイン状態で API を呼び出す。

```powershell
curl.exe -i -X POST http://localhost:3000/api/quest-check -H "Content-Type: application/json" -d "{}"
```

HTTP 401 と以下のレスポンスが返ることを確認する。

```json
{
  "error": "ログインが必要です"
}
```

### クエストプレイ画面

- 全 3 章の練習用リポジトリを生成できること
- GitHub 上の練習用リポジトリを開けること
- 疑似ターミナルで Git 操作を実行できること
- 全 9 話をクリアできること
- 達成条件を満たしていない場合はクリアできないこと
- 第 2 章・第 3 章の既存機能に影響がないこと


### 品質チェック

```bash
npm run typecheck
npm run lint
npm run build
npm run format:check
```

その他の確認方法や環境変数については、
[README.md](../README.md) を参照する。

## セキュリティ上の注意

- 秘密鍵やアクセストークンをコミットしない
- `.env.local` を公開しない
- GitHub トークンをフロントエンドへ渡さない
- ユーザー情報はサーバー側で認証する
- 共有データベースの変更は事前にチーム内で確認する
- テスト目的で他人のリポジトリを変更・削除しない

## 仕様書の更新

API の追加・変更時は以下の情報も更新する。

- エンドポイントと HTTP メソッド
- リクエストとレスポンスの形式
- HTTP ステータスコード
- 認証・利用条件
- エラー発生時の対応
- 実装状況と制限事項

未マージの PR の内容は、develop に反映された後に
実装済みとして記載する。