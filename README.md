# team-production

チーム低気圧の制作物のリポジトリです。

## 開発に参加する前に

[開発ルール（docs/README.md）](docs/README.md) を必ず読むこと。
ドキュメントは `docs/` にまとめ、目次は [docs/README.md](docs/README.md) にある。

## 起動方法

### 1. Node.js を準備する（最初の 1 回だけ）

Node.js は **v26** を使う。

1. [nodejs.org](https://nodejs.org/) から **v26（LTS）** のインストーラーをダウンロードしてインストールする
2. ターミナルを開き直して、バージョンを確認する
   ```
   node -v
   ```
   `v26.x.x` と表示されれば OK

### 2. 依存パッケージをインストールする

リポジトリのフォルダで実行する。

```
npm install
```

- 最初の 1 回と、`git pull` で `package.json` が変わったときに実行する
- `EBADENGINE` という警告が出たら、Node.js のバージョンが v26 になっていない

### 3. Supabase（データベース）に接続する（最初の 1 回だけ）

ユーザーやクエストの進み具合は Supabase に保存している。接続するためのキーを、自分の PC に設定する。

1. Supabase のプロジェクトに招待してもらう（Discord でバックエンド担当に頼む）
2. `.env.example` をコピーして、同じ場所（リポジトリの一番上のフォルダ）に `.env.local` という名前で保存する
   ```
   cp .env.example .env.local
   ```
3. Supabase の管理画面の Project Settings を開き、`.env.local` の `=` の右側に値を貼り付ける

   | 名前                  | 管理画面での場所                                                                            |
   | --------------------- | ------------------------------------------------------------------------------------------- |
   | `SUPABASE_URL`        | Data API の「API URL」。**末尾の `/rest/v1` は削り**、`https://xxxx.supabase.co` の形にする |
   | `SUPABASE_SECRET_KEY` | API Keys の「Secret keys」。`sb_secret_` で始まるもの                                       |

4. 接続できているか確かめる
   ```
   npm run db:check
   ```
   `すべて OK` と表示されれば完了

- `SUPABASE_SECRET_KEY` は DB を制限なしで読み書きできる強い鍵。Discord や Issue に貼らない（キーを渡すのではなく、プロジェクトに招待して各自で確認してもらう）
- `.env.local` は `.gitignore` で除外されているので、コミットされない

#### テーブルを追加・変更するとき

テーブルの定義は [`supabase/migrations/`](supabase/migrations/) に SQL ファイルとして置いている。

1. `0002_add_xxx.sql` のように、次の番号を付けた SQL ファイルを追加する（すでにあるファイルは書き換えない。書き換えると、ファイルの内容と実際の DB の状態が食い違うため）
2. Supabase の管理画面の SQL Editor に貼り付けて実行する
3. SQL ファイルを PR に含める

### 4. 開発サーバーを起動する

```
npm run dev
```

ブラウザで http://localhost:3000 を開くと画面が表示される。止めるときはターミナルで `Ctrl + C` を押す。

### よく使うコマンド

| コマンド | やること |
|---|---|
| `npm run dev` | 開発サーバーを起動する（保存すると画面が自動で更新される） |
| `npm run lint` | コードの書き方をチェックする（PR を出す前に実行する） |
| `npm run typecheck` | TypeScript の型のまちがいをチェックする |
| `npm run format` | コードの書式を Prettier でそろえる（VS Code では保存時に自動で実行される） |
| `npm run format:check` | 書式がそろっているかだけを確かめる（ファイルは書き換えない） |
| `npm run build` | 本番用にビルドする（ビルドが通るかの確認に使う） |
| `npm run db:check` | Supabase に接続できているか確かめる |
| `npm run user:check` | ログインしたユーザーを `users` に登録する処理（`ensureUser`）を確かめる。テスト用ユーザーを作り、最後に削除する |
| `npm run quest:check -- <owner>/<repo> <クエストID>` | リポジトリがクエストを達成しているかを判定する（下を参照） |
| `npm run github:check` | GitHub App の認証とアクセス可能なリポジトリを確認する |
| `npm run github:encryption:check` | トークンの暗号化・復号の処理を確認する |
| `npm run github:oauth:check` | GitHub の認証 URL の生成と、トークンの取得・更新の処理を確認する（GitHub への通信は偽の返事に差し替える） |
| `npm run github:token:check` | ユーザーアクセストークンの保存・取得の処理を確認する（テスト用ユーザーを作り、最後に消す） |
| `npm run github:connection:check` | GitHub 連携情報（Installation ID とトークン）をまとめて保存する処理を確認する（テスト用ユーザーを作り、最後に消す） |
| `npm run github:user-installation:check` | ユーザー本人の Installation ID を探す処理を確認する（GitHub への通信は偽の返事に差し替える） |
| `npm run github:installation:check` | Installation ID の保存・取得処理を確認する |
| `npm run github:callback:check` | GitHub OAuth コールバック処理の正常系・異常系をモックテストで確認する |
| `npm run github:token:refresh:check` | 期限切れのユーザーアクセストークンを更新する処理を確認する（テスト用ユーザーを作り、最後に消す） |
| `npm run github:relink:check` | GitHub の再連携情報の更新と既存データの保持を確認する（テスト用データを作り、最後に削除する） |
| `npm run repo:create -- <owner>/<テンプレート>` | テンプレートから練習用リポジトリを作る（下を参照） |

### CI（自動チェック）

PR を出すと、GitHub Actions が `lint`・`typecheck`・`format:check` を自動で実行する（設定は [`.github/workflows/ci.yml`](.github/workflows/ci.yml)）。

- 結果は PR 画面の下のほうに表示される。✕ が付いたら「Details」から、どのチェックで失敗したかを確かめる
- 書式チェックで失敗したら、`npm run format` を実行してコミットし直す
- PR を出す前に、手元で同じ 3 つを実行しておくと安心

### GitHub App の動作確認

`.env.local` に以下の環境変数を設定する。

- `GITHUB_APP_ID`
- `GITHUB_APP_PRIVATE_KEY`
- `GITHUB_APP_INSTALLATION_ID`

GitHub App の認証を確認する。

    npm run github:check

Installation ID の保存・取得処理を確認する。

    npm run github:installation:check

保存・取得の確認では Supabase に接続し、テスト用ユーザーを作成する。
確認終了後、テスト用ユーザーは削除する。

確認スクリプトでは、`server-only` を使用しているサーバー側の関数を
Node.js から直接呼び出すため、`--conditions=react-server` を指定している。

### GitHub OAuth コールバックの動作確認

GitHub OAuth コールバックの処理は [`lib/github-callback.ts`](lib/github-callback.ts) にある。

コールバック処理の正常系・異常系を確認する。

    npm run github:callback:check

以下の処理を確認する。

- ログイン状態と認証情報の確認
- state とユーザー ID の一致確認
- 新規連携と再連携の分岐
- 同じ GitHub アカウントでの再連携
- 異なる GitHub アカウントでの再連携の拒否
- トークンと GitHub ユーザー情報の取得
- Installation ID の取得
- GitHub 連携情報の一括保存・一括更新処理の呼び出し
- エラー発生時のレスポンスと後続処理の制御
- マイページへのリダイレクト
- 認証用 Cookie の削除

21 項目のテスト結果が `OK` と表示されれば完了。

- 外部関数をモックに置き換えて確認するため、実際の Clerk・GitHub・Supabase には接続しない
- `.env.local` の設定や開発サーバーの起動は不要
- 実際の GitHub OAuth 連携の動作確認は別途行う

### GitHub 再連携の動作確認

GitHub の再連携処理は [`lib/github-callback.ts`](lib/github-callback.ts) と [`lib/github-connection.ts`](lib/github-connection.ts) にある。

再連携時は、連携済みの GitHub ユーザー ID と一致する場合のみ、Installation ID とトークンを更新する。

- 同じ GitHub アカウントでの再連携を許可する
- Installation ID が未登録でも、保存済みの GitHub ユーザー ID と一致する場合は再連携を許可する
- 異なる GitHub アカウントでの再連携は拒否する
- Installation ID とトークンを同じトランザクションで更新する
- トークンは暗号化して保存する
- 既存のクエスト進捗は保持する
- トークンの自動更新中に再連携が行われても、新しく保存されたトークンを古い更新結果で上書きしない

#### 確認方法

`.env.local` に以下の環境変数を設定する。

- `SUPABASE_URL`
- `SUPABASE_SECRET_KEY`
- `GITHUB_TOKEN_ENCRYPTION_KEY`

Supabase に [`0006_fix_github_relink.sql`](supabase/migrations/0006_fix_github_relink.sql) までのマイグレーションが適用されていることを確認する。

再連携情報の一括更新を確認する。

    npm run github:relink:check

以下の処理を確認する。

- 新規連携情報の保存
- 期限切れトークンの検出
- 同じ GitHub アカウントでの再連携
- Installation ID の更新
- アクセストークンの更新
- リフレッシュトークンの更新
- トークンの有効期限の更新
- 再連携後のトークンの暗号化
- 異なる GitHub アカウントでの再連携の拒否
- 未連携ユーザーの再連携の拒否
- 更新拒否後の既存データの保持
- 再連携後のクエスト進捗の保持
- 再連携後のアクセストークンの取得
- トークンのみ保存されたユーザーの再現
- Installation ID 未登録時の異なる GitHub アカウントでの再連携の拒否
- Installation ID 未登録時の同じ GitHub アカウントでの再連携
- Installation ID 復旧後のクエスト進捗の保持
- テストデータの削除

18 項目のテスト結果が `OK` と表示され、`すべてのテストに成功しました` と表示されれば完了。
- 実際の Supabase に接続するため、共有 DB で実行する場合は事前にチーム内で確認する
- テスト用のユーザー・クエスト・クエスト進捗を作成し、確認終了後に削除する
- ダミートークンを使用するため、実際の GitHub OAuth 認証や GitHub API へのアクセスは行わない
- 開発サーバーの起動は不要
- 実際の GitHub 再連携の動作確認はフロントエンドの実装後に行う

#### トークン自動更新との競合確認

    npm run github:token:refresh:check

トークンの自動更新に加えて、以下の競合時の動作を確認する。

- 自動更新中に保存された新しいトークンを上書きしない
- 自動更新中に連携情報が削除された場合は `not_linked` を返す
- 自動更新中に別の期限切れトークンへ変更された場合は `relink_required` を返す

### クエストの達成判定を手元で試す

クエストの達成条件は [`lib/quests/`](lib/quests/) に、判定の処理は [`lib/quest-check/`](lib/quest-check/) にある。GitHub App がなくても、自分のトークンで試せる。

1. GitHub の Settings → Developer settings → Fine-grained tokens で、トークンを作る
   - Repository access: 試すリポジトリだけを選ぶ
   - Permissions: Contents、Pull requests、Metadata を Read-only にする
2. `.env.local` の `GITHUB_TOKEN=` の右側に貼り付ける
3. 判定する
   ```
   npm run quest:check -- your-name/practice-repo chapter1-first-push
   ```
   条件ごとに `OK` / `NG` が表示される

- commit と push はまとめて判定する（GitHub から見えるのは push されたコミットだけのため）
- テンプレートから作ったときの最初のコミットは数えない

### 練習用リポジトリの作成を手元で試す

作成の処理は [`lib/practice-repo/`](lib/practice-repo/) にある。トークンの持ち主のアカウントに、テンプレートからリポジトリを作る。

1. 自分のアカウントにテンプレート用のリポジトリを作り、Settings の「Template repository」にチェックを入れる
2. `GITHUB_TOKEN` に、リポジトリを作れるトークンを設定する（fine-grained token なら Repository access を All repositories にし、Administration を Read and write、Contents を Read-only にする）
3. 作る
   ```
   npm run repo:create -- your-name/your-template --private
   ```

- リポジトリ名を省くと `gitbuddy-chapter1` になる。アプリでは public で作るが、試すときは `--private` を付けると公開リポジトリが増えない
- 同じテンプレートから作った同じ名前のリポジトリがすでにあれば、作らずにそれを使う

## デプロイ先

アプリは Vercel にデプロイしている（仮のデプロイ先。あとで変える可能性がある）。

- URL: https://gitbuddy-six.vercel.app
- `develop` に PR がマージされると、自動でデプロイされて上の URL が最新になる
- PR を出すと、Vercel のボットがその PR のプレビュー URL をコメントする。ただし、プレビューを開けるのは Vercel プロジェクトのオーナーだけ（他の人は、マージ後に上の URL で確かめる）
- 環境変数（Supabase などのキー）は Vercel の管理画面に登録している。追加・変更が必要なときは Discord でバックエンド担当に頼む（キーをリポジトリにコミットしない）
