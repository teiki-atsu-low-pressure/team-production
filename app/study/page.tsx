"use client";

import Link from "next/link";
import { useState, useRef } from "react";
import { Layout } from "../../components/Layout";

type Category = "すべて" | "GitHub" | "ターミナル" | "Gitコマンド" | "その他";

type Term = {
  id: string;
  name: string;
  category: Exclude<Category, "すべて">;
  description: string;
  points: string[];
  relatedIds: string[];
};

const CATEGORIES: Category[] = [
  "すべて",
  "GitHub",
  "ターミナル",
  "Gitコマンド",
  "その他",
];

const TERMS: Term[] = [
  // ===== GitHub =====
  {
    id: "github",
    name: "GitHub",
    category: "GitHub",
    description:
      "コードの管理や共同開発ができる、世界最大級の開発プラットフォームです。リポジトリを作成して、コードを保存したり、他の人と共有したりできます。変更履歴がすべて残るため、誤ってコードを消してしまった場合でも過去の状態へ簡単に戻すことができます。個人開発のポートフォリオ公開から、大規模なチーム開発やオープンソースプロジェクトまで幅広く活用されています。",
    points: [
      "開発者同士でコードを共有できる（世界中のエンジニアと協力して開発を進められる）",
      "プルリクエストで変更を提案し、マージ前にレビューや議論ができる",
      "イシューを使ってバグ報告やタスク管理をスムーズに行える",
      "GitHub Actions などの機能でテストやデプロイを自動化することも可能",
      "学習や実務開発のどちらにも幅広く使われており、ポートフォリオとしても活用される",
      "Markdown記法を使って README.md にわかりやすいドキュメントを残せる",
    ],
    relatedIds: ["repository", "pr", "issue", "github-flow"],
  },
  {
    id: "repository",
    name: "リポジトリ",
    category: "GitHub",
    description:
      "ソースコードや画像、設定ファイル、そしてそれらの「変更履歴（いつ・誰が・どこを直したか）」をまとめて保存しておく保管庫のことです。フォルダの進化版のようなイメージで、プロジェクトごとに1つのリポジトリを作って管理します。",
    points: [
      "自分のPCにある「ローカルリポジトリ」と、GitHub上にある「リモートリポジトリ」の2種類がある",
      "プロジェクトごとに1つのリポジトリを作成するのが基本ルール",
      "誤ってファイルを消したり壊したりしても、履歴から過去の状態に復元できる",
      "公開範囲を「Public（全員に公開）」と「Private（自分や招待メンバーのみ）」から選べる",
    ],
    relatedIds: ["github", "local-remote", "commit", "fork"],
  },
  {
    id: "local-remote",
    name: "ローカル / リモート",
    category: "GitHub",
    description:
      "自分のPC内にある作業環境と保管庫が「ローカル」、GitHubなどインターネット上にある共有の保管庫が「リモート」です。普段の編集やセーブ（コミット）はローカルで行い、区切りがついたらリモートへ送信してチームに共有します。",
    points: [
      "ファイルの編集や git commit はすべてローカルリポジトリ上で行う",
      "ローカルの変更をチームに共有するには git push でリモートへ送信する",
      "他のメンバーが行った最新の変更を受け取るには git pull でリモートから取得する",
      "ネットワークが繋がっていない場所でも、ローカルだけで編集やコミット作業ができる",
    ],
    relatedIds: ["repository", "cmd-push", "cmd-pull"],
  },
  {
    id: "staging",
    name: "ステージング（index）",
    category: "GitHub",
    description:
      "編集したファイルのうち、「次のコミット（記録）に含める変更」を一時的に置いておく準備エリアのことです。レジに持っていく前の「買い物カゴ」のような役割をしており、関係のある変更だけをまとめてきれいに記録できます。",
    points: [
      "git add . で編集した変更をまとめてステージングエリアへ追加する",
      "特定のファイルだけを追加したいときは git add ファイル名 と指定する",
      "コミットする前に git diff --staged を実行すると、カゴの中身（差分）を確認できる",
      "誤って追加したときは git restore --staged . で編集を消さずにカゴから戻せる",
    ],
    relatedIds: ["cmd-add", "commit", "cmd-restore"],
  },
  {
    id: "commit",
    name: "コミット",
    category: "GitHub",
    description:
      "ステージングされたファイルの追加や変更を、ローカルリポジトリに正式な履歴として記録する操作のことです。ゲームの「セーブポイント」を作るイメージで、あとから見返したり、その時点の状態に戻したりできるようになります。",
    points: [
      "「何を変更したか」が分かるメッセージ（例：ログインボタンの色を修正）を添えて記録する",
      "コミットごとに一意のID（ハッシュ値）が発行され、変更内容が確実に管理される",
      "1つのコミットには1つの目的の変更だけをまとめるのがきれいな運用のコツ",
      "コミットしただけではGitHub上には反映されないため、共有するときは git push が必要",
    ],
    relatedIds: ["repository", "staging", "cmd-commit", "branch"],
  },
  {
    id: "branch",
    name: "ブランチ",
    category: "GitHub",
    description:
      "開発の履歴を枝分かれさせて、本番用の安全なコード（mainブランチなど）に影響を与えずに作業するための仕組みです。複数のメンバーが別々の機能やバグ修正を同時に進めても、お互いの作業を邪魔せずに開発できます。",
    points: [
      "機能追加やバグ修正ごとに新しいブランチ（feature/〜、fix/〜など）を作って作業する",
      "作業中に失敗しても、他のブランチや本番用のコードには一切影響が出ない",
      "作業が完了してレビューが通ったら、元のブランチへ合流（マージ）させる",
      "名前は「何の作業をするブランチか」が一目で分かる英語名にするのがおすすめ",
    ],
    relatedIds: ["other-main", "cmd-branch", "cmd-switch", "merge"],
  },
  {
    id: "merge",
    name: "マージ",
    category: "GitHub",
    description:
      "枝分かれさせて作業していたブランチの変更内容を、別のブランチ（mainやdevelopなど）に統合・合流させる操作のことです。複数の機能開発や修正を1つのリポジトリにまとめていくために使います。",
    points: [
      "チーム開発ではプルリクエスト（PR）がレビュー・承認された後に行うのが一般的",
      "GitHub上のボタンからマージすれば、ローカルでコマンドを打たなくても合流できる",
      "別々の箇所を編集していればGitが自動で合流させてくれる",
      "同じファイルの同じ箇所を複数人が編集していると競合（コンフリクト）が起きる",
    ],
    relatedIds: ["branch", "pr", "conflict"],
  },
  {
    id: "conflict",
    name: "コンフリクト（競合）",
    category: "GitHub",
    description:
      "複数人が同じファイルの同じ箇所を別々の内容で編集してしまい、Gitが「どちらのコードを採用すればいいか」を自動で判断できなくなった状態です。エラーではなく、安全に統合するための確認サインです。",
    points: [
      "コンフリクトが起きるとファイル内に <<<<<<< / ======= / >>>>>>> のマーカーが挿入される",
      "両方の変更内容を見比べ、残すべき正しいコードに手動で書き換える",
      "不要なマーカー記号の行をすべて消し忘れてコミットしないよう注意する",
      "解消できたら git add と git commit・git push を行って競合解決を完了させる",
    ],
    relatedIds: ["other-conflict-marker", "merge", "cmd-commit"],
  },
  {
    id: "pr",
    name: "プルリクエスト (PR)",
    category: "GitHub",
    description:
      "自分が作業用ブランチで変更したコードを「メインのコードに取り込んでください」とチームメンバーに依頼・提案するGitHubの機能です。変更内容の差分を見ながらコメントをやり取りし、コードの品質を高めます。",
    points: [
      "取り込む前に他のメンバーにコードを確認（コードレビュー）してもらえる",
      "バグの混入や設計ミスを防ぎ、チーム全員でコードの理解を共有できる",
      "タイトルや本文に「何を変更したか」「なぜ直したか」を書くとレビューしやすい",
      "ターミナルからは gh pr create コマンドで直接作成することもできる",
    ],
    relatedIds: ["github", "branch", "merge", "terminal-gh-pr", "lgtm"],
  },
  {
    id: "github-flow",
    name: "GitHub Flow",
    category: "GitHub",
    description:
      "チーム開発で最もよく使われる、シンプルで安全な開発フロー（手順）のことです。「mainブランチは常に動作する安全な状態に保つ」というルールのもと、小さな単位で素早く機能追加や修正を繰り返します。",
    points: [
      "① mainから作業用ブランチを作成 → ② 編集・コミット・プッシュ → ③ PR作成・レビュー → ④ マージ",
      "手順がシンプルなため、初心者や小〜中規模のチームでも運用しやすい",
      "すべての変更をプルリクエスト経由にすることで、履歴が追いやすくなる",
    ],
    relatedIds: ["other-main", "branch", "cmd-push", "pr"],
  },
  {
    id: "lgtm",
    name: "LGTM",
    category: "GitHub",
    description:
      "「Looks Good To Me（私には問題なく見えます）」の略で、コードレビューで「この変更内容でOKです」と伝えるときによく使われるエンジニア用語です。",
    points: [
      "プルリクエストのコメントやApprove（承認）メッセージでよく使われる",
      "LGTMをもらっても、他の承認条件や自動テストが通っているか確認してからマージする",
      "レビューする側は、問題なければLGTMと添えて安心感を伝えるとコミュニケーションが円滑になる",
    ],
    relatedIds: ["pr", "merge"],
  },
  {
    id: "issue",
    name: "イシュー",
    category: "GitHub",
    description:
      "やること（タスク）やバグ報告、新機能のアイデア・相談などを管理するための掲示板のような機能です。リポジトリ内で「今どんな課題が残っているか」をチーム全員で共有できます。",
    points: [
      "担当者（Assignees）やラベル（bug, enhancementなど）を付けて整理できる",
      "自動で連番（#23など）が振られ、プルリクエストの説明文に「Closes #23」と書くと紐づけられる",
      "議論の経緯が履歴として残るため、あとから「なぜこの仕様にしたか」を振り返れる",
    ],
    relatedIds: ["github", "pr"],
  },
  {
    id: "fork",
    name: "フォーク",
    category: "GitHub",
    description:
      "他の人や別組織のGitHubリポジトリを、自分のGitHubアカウント上に丸ごとコピーする機能です。権限がない公開リポジトリに対して、自由に改造したり修正提案したりするときに使います。",
    points: [
      "元のリポジトリを壊す心配なく、自分の環境で自由に改造・実験・練習ができる",
      "変更した内容を元のリポジトリへプルリクエスト（PR）として送ることも可能",
      "オープンソースプロジェクトに貢献（コントリビュート）するときの基本ステップになる",
    ],
    relatedIds: ["github", "repository"],
  },

  // ===== ターミナル =====
  {
    id: "terminal-cd",
    name: "cd（ディレクトリ移動）",
    category: "ターミナル",
    description:
      "「change directory」の略で、ターミナル上で現在操作しているフォルダ（ディレクトリ）を移動するための基本コマンドです。Gitのコマンドは、対象のリポジトリのフォルダ内に移動してから実行します。",
    points: [
      "cd フォルダ名 で指定したフォルダの中に入れる",
      "cd ..（ドット2つ）で1つ上の階層のフォルダに戻る",
      "cd だけでホームディレクトリ（自分のユーザーフォルダ）に戻れる",
      "フォルダ名の途中で Tab キーを押すと、名前を自動補完してくれて入力ミスを防げる",
    ],
    relatedIds: ["cmd-status", "cmd-push"],
  },
  {
    id: "terminal-gh-pr",
    name: "gh pr create",
    category: "ターミナル",
    description:
      "GitHub公式のCLIツール（GitHub CLI）を使って、ターミナルから直接プルリクエスト（PR）を作成できるコマンドです。ブラウザを開いてGitHubの画面を行き来する手間を省けます。",
    points: [
      "実行する前に、作業用ブランチで git push を完了させておく必要がある",
      "対話形式でタイトル・本文・ベースブランチを入力しながら簡単に作成できる",
      "オプション（--title や --body）を付ければ1行のコマンドで一気に作成することも可能",
    ],
    relatedIds: ["pr", "cmd-push", "github-flow"],
  },
  {
    id: "terminal-help",
    name: "help",
    category: "ターミナル",
    description:
      "クエスト内のターミナルで使用できるコマンドの一覧と、簡単な説明を表示するコマンドです。次に打つべきコマンドを忘れてしまったときの早見表として使えます。",
    points: [
      "打ちたいコマンドやオプションを忘れたときにすぐ確認できる",
      "git status や git add .、git commit -m などの基本コマンドが一覧で表示される",
      "迷ったときはまず help を実行して使えるコマンドを確認しよう",
    ],
    relatedIds: ["cmd-status", "cmd-add", "cmd-commit", "cmd-push"],
  },

  // ===== Gitコマンド =====
  {
    id: "cmd-status",
    name: "git status",
    category: "Gitコマンド",
    description:
      "現在のブランチ名や、編集されたファイル・ステージング済みファイル・未追跡ファイルの状態を確認するコマンドです。Gitの操作で今どの状態にいるのか迷ったときは、まずこのコマンドを実行して確認するのが基本です。",
    points: [
      "変更がないときは「nothing to commit, working tree clean」と表示される",
      "編集されたけれどまだ git add していないファイルは赤色で表示される",
      "git add でステージングされたファイルは緑色で表示される",
      "新しく作成してまだ一度も追跡されていないファイルは「Untracked files」に表示される",
      "コンフリクトが発生しているときは、競合しているファイル名が一覧で表示される",
      "git status -s（ショート形式）を使うと、よりコンパクトに状態を確認できる",
    ],
    relatedIds: ["cmd-add", "cmd-diff", "staging"],
  },
  {
    id: "cmd-add",
    name: "git add .",
    category: "Gitコマンド",
    description:
      "編集したり新しく作成したりしたファイルをステージングエリア（index）に追加し、次のコミット対象として登録するコマンドです。コミットを行う前に必ず実行する必要があります。",
    points: [
      "末尾の「.」は「現在のフォルダ以下のすべての変更をまとめて追加する」という意味",
      "特定のファイルだけを追加したいときは git add index.html のようにファイル名を指定する",
      "追加し忘れたファイルがないか、実行後に git status で確認すると安心",
      "余計なファイルまで追加してしまったときは git restore --staged . で解除できる",
    ],
    relatedIds: ["staging", "cmd-commit", "cmd-status"],
  },
  {
    id: "cmd-commit",
    name: "git commit -m",
    category: "Gitコマンド",
    description:
      "ステージングされた変更に「何を変更したか」のメッセージを添えて、ローカルリポジトリへ記録するコマンドです。履歴としてセーブポイントを残すための最重要コマンドの1つです。",
    points: [
      '例：git commit -m "ヘッダーのレイアウトを修正" のように二重引用符でメッセージを書く',
      "ステージングされた変更がないとエラーになるため、先に git add を実行しておく",
      "メッセージは「何を・どう変えたか」が簡潔に伝わる内容にすると履歴が追いやすい",
    ],
    relatedIds: ["commit", "cmd-add", "cmd-push", "cmd-log"],
  },
  {
    id: "cmd-push",
    name: "git push",
    category: "Gitコマンド",
    description:
      "ローカルリポジトリでコミットした変更を、GitHub（リモートリポジトリ）へアップロードするコマンドです。これによりチームメンバーへ変更を共有したり、PRを作成したりできるようになります。",
    points: [
      "チームメンバーと変更を共有し、バックアップを残すために必須の操作",
      "新しく作ったブランチを初めて送信するときは git push -u origin ブランチ名 を使う",
      "送信する新しいコミットがないときは「Everything up-to-date」と表示される",
      "リモートに先に別の変更が入っていると拒否されるため、その場合は先に git pull する",
    ],
    relatedIds: ["commit", "local-remote", "terminal-gh-pr"],
  },
  {
    id: "cmd-pull",
    name: "git pull",
    category: "Gitコマンド",
    description:
      "GitHub（リモートリポジトリ）にある最新の変更をダウンロードして、自分のPC（ローカル）の現在のブランチへ自動的に取り込む（マージする）コマンドです。",
    points: [
      "チーム開発で作業を始める前に最新状態へ同期するときに実行する",
      "すでにローカルが最新の状態のときは「Already up to date」と表示される",
      "同じ箇所をローカルでも編集していると、取り込み時にコンフリクトが起きることがある",
    ],
    relatedIds: ["local-remote", "cmd-push", "cmd-clone"],
  },
  {
    id: "cmd-clone",
    name: "git clone",
    category: "Gitコマンド",
    description:
      "GitHub上にあるリモートリポジトリを、自分のPCに丸ごとダウンロード（複製）するコマンドです。ファイルだけでなく、これまでの変更履歴やブランチ情報もまとめて取得できます。",
    points: [
      "チーム開発や既存プロジェクトに参加するときに、最初に1回実行する",
      "git clone リポジトリのURL の形式で実行すると、自動でプロジェクトフォルダが作られる",
      "デフォルトブランチ（mainなど）がローカルに自動でチェックアウトされた状態で始まる",
    ],
    relatedIds: ["repository", "local-remote", "cmd-pull"],
  },
  {
    id: "cmd-branch",
    name: "git branch",
    category: "Gitコマンド",
    description:
      "ローカルにあるブランチの一覧を確認したり、新しいブランチを作成したり、不要になったブランチを削除したりできるコマンドです。",
    points: [
      "git branch だけで実行すると一覧表示され、現在のブランチに「*」が付く",
      "git branch ブランチ名 で新しいブランチを作成できる（移動はしない）",
      "マージ済みの不要なブランチを削除したいときは git branch -d ブランチ名 を使う",
    ],
    relatedIds: ["branch", "cmd-switch", "other-main"],
  },
  {
    id: "cmd-switch",
    name: "git switch",
    category: "Gitコマンド",
    description:
      "作業するブランチを切り替えたり、新規ブランチを作成して同時にそのブランチへ移動したりするためのコマンドです。以前の git checkout よりブランチ操作に特化していて分かりやすいコマンドです。",
    points: [
      "git switch -c feature-a のように -c を付けると新規ブランチを作って同時に移動できる",
      "git switch main のように既存のブランチ名を指定すると切り替えられる",
      "git switch -（ハイフン）で直前にいたブランチに素早く戻ることができる",
    ],
    relatedIds: ["branch", "cmd-branch", "cmd-checkout"],
  },
  {
    id: "cmd-checkout",
    name: "git checkout",
    category: "Gitコマンド",
    description:
      "ブランチを切り替えたり作成したりできる従来のコマンドです。現在はブランチ切り替え専用の git switch を使うのが主流ですが、ネットの記事や現場では今もよく使われています。",
    points: [
      "git checkout -b ブランチ名 で新規ブランチを作成して同時に移動できる",
      "git checkout main で既存のブランチに切り替えられる",
      "git switch と同じようにブランチ操作ができるので、両方知っておくと安心",
    ],
    relatedIds: ["branch", "cmd-switch"],
  },
  {
    id: "cmd-log",
    name: "git log",
    category: "Gitコマンド",
    description:
      "これまでのコミット履歴を新しい順から一覧で確認するコマンドです。プロジェクトがどのように変更されてきたかを追跡したいときに使います。",
    points: [
      "コミットID・作成者・日時・メッセージ・現在のHEAD位置を確認できる",
      "git log --oneline を付けると、1行ずつコンパクトに見やすく表示される",
      "表示が終わらないときはキーボードの「q」を押すと一覧表示を終了できる",
    ],
    relatedIds: ["commit", "other-head", "cmd-diff"],
  },
  {
    id: "cmd-diff",
    name: "git diff",
    category: "Gitコマンド",
    description:
      "ファイルの「変更前」と「変更後」の差分（具体的にどの行が書き換えられたか）を詳しく確認するコマンドです。コミット前に不要な修正や消し忘れがないかチェックするのに便利です。",
    points: [
      "削除された行は赤色の「-」、追加された行は緑色の「+」で表示される",
      "git diff だけだとまだ git add していない変更の差分が表示される",
      "git diff --staged を付けると、ステージング済み（次のコミット対象）の差分を確認できる",
    ],
    relatedIds: ["cmd-status", "cmd-log", "staging"],
  },
  {
    id: "cmd-restore",
    name: "git restore",
    category: "Gitコマンド",
    description:
      "まだコミットしていないファイルの編集内容や、誤って行ったステージング（git add）を取り消して元の状態に戻すコマンドです。",
    points: [
      "git restore . で作業ツリーの未ステージング変更を元に戻せる（新規の未追跡ファイルは削除されない）",
      "git restore --staged . で編集内容は残したままステージングだけを解除できる",
      "特定のファイルだけを戻したいときは git restore ファイル名 と指定する",
      "元に戻した編集内容は基本的に復元できないため、実行前に git status や git diff で確認する",
    ],
    relatedIds: ["staging", "other-head", "cmd-status"],
  },

  // ===== その他 =====
  {
    id: "other-main",
    name: "mainブランチ",
    category: "その他",
    description:
      "リポジトリの基準となるメイン（中心）のブランチです。多くのプロジェクトで「本番環境で動く安全なコード」を保つ場所として大切に扱われます。",
    points: [
      "全員が直接 main にプッシュすると作業が衝突し、不具合が起きやすくなる",
      "必ず main から作業用ブランチを切って編集し、PR経由で合流させるのが基本",
      "昔のリポジトリでは「master」という名前が使われていることもある",
    ],
    relatedIds: ["branch", "github-flow", "pr"],
  },
  {
    id: "other-head",
    name: "HEAD",
    category: "その他",
    description:
      "「今自分がどのブランチ・どのコミットの上に立って作業しているか」を示す目印（ポインタ）のことです。GitはHEADの位置を基準に次のコミットを記録します。",
    points: [
      "git log の出力で「HEAD -> main」のように現在のブランチを指して表示される",
      "ブランチを切り替えると、HEADの指す先も新しいブランチへ自動で移動する",
      "コンフリクト時には現在のブランチ側のコードを示す目印（<<<<<<< HEAD）としても使われる",
    ],
    relatedIds: ["cmd-log", "other-conflict-marker", "branch"],
  },
  {
    id: "other-conflict-marker",
    name: "コンフリクトマーカー",
    category: "その他",
    description:
      "コンフリクト（競合）が発生したときに、Gitがファイル内の該当箇所へ自動で挿入する「<<<<<<<」「=======」「>>>>>>>」という記号のことです。",
    points: [
      "<<<<<<< HEAD と ======= の間が「現在のブランチ（自分の作業側）」の変更",
      "======= と >>>>>>> の間が「取り込むブランチ（相手側）」の変更",
      "必要なコードだけを残して統合し、記号の行はすべて削除してからコミットする",
    ],
    relatedIds: ["conflict", "other-head", "merge"],
  },
  {
    id: "other-readme",
    name: "README.md",
    category: "その他",
    description:
      "リポジトリの「説明書（表紙）」となるマークダウンファイルです。GitHubでリポジトリを開くと、トップ画面に自動で内容がきれいに表示されます。",
    points: [
      "プロジェクトの概要・使い方・環境構築の手順などを分かりやすく書いておく",
      "拡張子の「.md」はMarkdown記法のことで、見出しや箇条書き、コードブロックが使える",
      "チームメンバーや未来の自分が迷わず動かせるように最新状態に保つと親切",
    ],
    relatedIds: ["repository", "other-web-files"],
  },
  {
    id: "other-web-files",
    name: "HTML / CSS / JS",
    category: "その他",
    description:
      "クエストのエディタで編集する、WebアプリやWebサイトを構成する代表的な3種類のファイル形式です。それぞれ役割が分かれています。",
    points: [
      "index.html / login.html（HTML）：見出しやボタンなど、画面の骨格・構造を作る",
      "style.css（CSS）：色・文字サイズ・余白など、見た目のデザインを整える",
      "app.js / feature.js（JavaScript）：クリック時の処理や画面の動き・機能を実装する",
    ],
    relatedIds: ["other-readme", "conflict"],
  },
];

// 大文字小文字・全角半角・ひらがな/カタカナをそろえるヘルパー
const normalizeText = (text: string) =>
  text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\u30a1-\u30f6]/g, (char) =>
      String.fromCharCode(char.charCodeAt(0) - 0x60),
    );

export default function StudyPage() {
  const [selectedCategory, setSelectedCategory] = useState<Category>("すべて");
  const [selectedId, setSelectedId] = useState<string>("github");
  const [searchText, setSearchText] = useState<string>("");
  const topRef = useRef<HTMLDivElement>(null);
  const detailScrollRef = useRef<HTMLDivElement>(null);

  const keyword = normalizeText(searchText.trim());

  // カテゴリと検索キーワード（用語名・説明文・ポイント）の両方で絞り込み
  const filteredTerms = TERMS.filter((term) => {
    const matchesCategory =
      selectedCategory === "すべて" || term.category === selectedCategory;

    if (!matchesCategory) return false;
    if (keyword === "") return true;

    const searchTarget = [term.name, term.description, ...term.points].map(
      normalizeText,
    );
    return searchTarget.some((text) => text.includes(keyword));
  }).sort((a, b) => {
    if (keyword === "") return 0;

    // 優先度: 用語名の完全一致 > 用語名の部分一致 > 説明文・ポイントの一致
    const getScore = (term: Term) => {
      const normalizedName = normalizeText(term.name);
      if (normalizedName === keyword) return 2;
      if (normalizedName.includes(keyword)) return 1;
      return 0;
    };

    return getScore(b) - getScore(a);
  });

  const currentTerm =
    filteredTerms.find((term) => term.id === selectedId) ?? filteredTerms[0];

  const scrollToTop = () => {
    const scrollContainer = topRef.current?.closest("main");
    if (scrollContainer) {
      scrollContainer.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const resetDetailScroll = () => {
    detailScrollRef.current?.scrollTo({ top: 0, behavior: "auto" });
  };

  const handleSearchChange = (value: string) => {
    setSearchText(value);
    setSelectedId(""); // 検索時は常に先頭のヒット結果を自動選択させる
    resetDetailScroll();
  };

  const handleSelectCategory = (category: Category) => {
    setSelectedCategory(category);
    setSearchText(""); // カテゴリ切り替え時に検索キーワードをリセット
    setSelectedId("");
    scrollToTop();
    resetDetailScroll();
  };

  const handleSelectTerm = (id: string) => {
    setSelectedId(id);
    resetDetailScroll();
  };

  return (
    <Layout>
      {/* 上部固定エリア（タイトル・検索バー・カテゴリタブ） */}
      <div
        ref={topRef}
        className="sticky top-0 z-10 border-b border-white/60 bg-[#e6eeff]/90 backdrop-blur-md"
      >
        <div className="mx-auto max-w-[1100px] px-4 pt-4 pb-3 md:px-8 md:pt-5">
          {/* ヘッダー行 */}
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="m-0 text-[1.4rem] font-bold text-[#23439c]">
                GitHub・ターミナル用語集
              </h1>
              <p className="mt-1 mb-0 text-[0.85rem] text-[#5b76b8]">
                Gitやターミナルの基本用語を、わかりやすく解説！
              </p>
            </div>

            <div className="relative flex w-full items-center sm:w-auto">
              <input
                type="text"
                placeholder="🔍 用語や説明を検索..."
                value={searchText}
                onChange={(e) => handleSearchChange(e.target.value)}
                className="w-full rounded-full border border-white/90 bg-white/85 py-[0.55rem] pr-10 pl-[1.2rem] text-[0.9rem] text-[#1e3a8a] shadow-[0_2px_8px_rgba(30,58,138,0.06)] outline-none focus:border-[#93b4fc] sm:w-[260px]"
              />
              {searchText !== "" && (
                <button
                  type="button"
                  aria-label="検索をクリア"
                  onClick={() => handleSearchChange("")}
                  className="absolute right-3 flex h-5 w-5 cursor-pointer items-center justify-center rounded-full border-none bg-[#e6efff] text-[0.75rem] font-bold text-[#4a65a8] hover:bg-[#d0e1ff]"
                >
                  ×
                </button>
              )}
            </div>
          </div>

          {/* カテゴリタブ */}
          <div className="flex flex-wrap gap-2 sm:gap-3">
            {CATEGORIES.map((category) => {
              const isSelected = selectedCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => handleSelectCategory(category)}
                  className={
                    isSelected
                      ? "cursor-pointer rounded-full border-none bg-gradient-to-r from-[#5c85ee] to-[#7ba1f7] px-[1.4rem] py-[0.5rem] text-[0.9rem] font-bold text-white shadow-[0_4px_10px_rgba(92,133,238,0.3)]"
                      : "cursor-pointer rounded-full border border-white/90 bg-white/70 px-[1.4rem] py-[0.5rem] text-[0.9rem] font-bold text-[#4a65a8] shadow-[0_2px_6px_rgba(30,58,138,0.05)]"
                  }
                >
                  {category}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 下部スクロールエリア（ページ全体は普通にスクロール可能） */}
      <div className="mx-auto max-w-[1100px] px-4 pt-5 pb-6 md:px-8 md:pb-8">
        {/* コンテンツ2カラム（スマホでは縦並び） */}
        <div className="grid grid-cols-1 items-start gap-6 md:grid-cols-[320px_1fr]">
          {/* 左側：用語リストカード（ページと一緒に普通にスクロール） */}
          <div className="flex flex-col gap-2 rounded-2xl border border-white/90 bg-white/75 p-4 shadow-[0_8px_24px_rgba(30,58,138,0.08)] backdrop-blur-[10px]">
            {keyword !== "" && (
              <div className="px-2 pb-1 text-[0.8rem] font-bold text-[#5b76b8]">
                検索結果: {filteredTerms.length}件
              </div>
            )}

            {filteredTerms.length === 0 ? (
              <p className="m-0 p-4 text-[0.9rem] text-[#5b76b8]">
                該当する用語がありません
              </p>
            ) : (
              filteredTerms.map((term) => {
                const isActive = currentTerm?.id === term.id;
                return (
                  <button
                    key={term.id}
                    type="button"
                    onClick={() => handleSelectTerm(term.id)}
                    className={
                      isActive
                        ? "flex w-full cursor-pointer items-center justify-between rounded-[10px] border border-[#93b4fc] bg-[#e6efff] px-4 py-[0.8rem] text-left text-[0.95rem] font-bold text-[#23439c] shadow-[0_1px_3px_rgba(30,58,138,0.04)]"
                        : "flex w-full cursor-pointer items-center justify-between rounded-[10px] border border-transparent bg-white/85 px-4 py-[0.8rem] text-left text-[0.95rem] font-bold text-[#23439c] shadow-[0_1px_3px_rgba(30,58,138,0.04)]"
                    }
                  >
                    <span>{term.name}</span>
                    <span className="text-[#7ba1f7]">&gt;</span>
                  </button>
                );
              })
            )}
          </div>

          {/* 右側：用語詳細カード（ページを下にスクロールしても定位置に固定＆中身だけスクロール） */}
          <article className="flex flex-col overflow-hidden rounded-2xl border border-white/95 bg-white/85 shadow-[0_8px_24px_rgba(30,58,138,0.08)] backdrop-blur-[10px] md:sticky md:top-[168px] md:h-[calc(100vh-260px)]">
            {!currentTerm ? (
              <p className="m-0 px-6 py-8 text-[0.95rem] text-[#5b76b8]">
                該当する用語が見つかりませんでした。別のキーワードで検索してみてください。
              </p>
            ) : (
              <>
                {/* カード上部：用語名とカテゴリ（ここは固定） */}
                <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[#e6efff] px-5 pt-5 pb-3 md:px-6 md:pt-6">
                  <h2 className="m-0 text-[1.35rem] font-bold text-[#1e3a8a]">
                    {currentTerm.name}
                  </h2>
                  <span className="rounded-full bg-[#e6efff] px-[0.85rem] py-1 text-[0.8rem] font-bold text-[#4e78e8]">
                    {currentTerm.category}
                  </span>
                </div>

                {/* カード中身：ここだけがスクロール（overscroll-contain でページ全体への連鎖を防止） */}
                <div
                  ref={detailScrollRef}
                  className="flex-1 overflow-y-auto overscroll-contain px-5 pt-4 pb-5 md:px-6 md:pb-6 [scrollbar-color:#c7d8fa_transparent] [scrollbar-width:thin]"
                >
                  <p className="mb-4 text-[0.9rem] leading-[1.7] text-[#334e8c]">
                    {currentTerm.description}
                  </p>

                  <div className="mb-3.5 rounded-xl border border-[#dce8fc] bg-[#f4f8ff] px-4 py-3.5">
                    <div className="mb-[0.5rem] text-[0.9rem] font-bold text-[#2b50b5]">
                      💡 ポイント
                    </div>
                    <ul className="m-0 flex list-disc flex-col gap-[0.4rem] pl-[1.2rem] text-[0.88rem] leading-[1.55] text-[#334e8c]">
                      {currentTerm.points.map((point, index) => (
                        <li key={index}>{point}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-xl border border-[#dce8fc] bg-[#f4f8ff] px-4 py-3.5">
                    <div className="mb-[0.5rem] text-[0.9rem] font-bold text-[#2b50b5]">
                      📖 関連する用語
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {currentTerm.relatedIds.map((relId) => {
                        const target = TERMS.find((t) => t.id === relId);
                        if (!target) return null;
                        return (
                          <button
                            key={relId}
                            type="button"
                            onClick={() => {
                              setSearchText("");
                              setSelectedCategory(target.category);
                              setSelectedId(target.id);
                              scrollToTop();
                              resetDetailScroll();
                            }}
                            className="cursor-pointer rounded-full border border-[#c7d8fa] bg-white px-[0.9rem] py-[0.35rem] text-[0.85rem] font-bold text-[#3b66d4]"
                          >
                            {target.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </>
            )}
          </article>
        </div>

        {/* もどるボタン */}
        <div className="mt-6">
          <Link
            href="/"
            className="inline-block rounded-full border border-white/95 bg-white/85 px-[1.4rem] py-[0.55rem] text-[0.9rem] font-bold text-[#2b50b5] no-underline shadow-[0_4px_10px_rgba(30,58,138,0.08)]"
          >
            ＜ もどる
          </Link>
        </div>
      </div>
    </Layout>
  );
}
