"use client";

import Link from "next/link";
import { useState } from "react";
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
      "コードの管理や共同開発ができる、世界最大級の開発プラットフォームです。リポジトリを作成して、コードを保存したり、他の人と共有したりできます。",
    points: [
      "開発者同士でコードを共有できる",
      "プルリクエストで変更を提案できる",
      "学習や開発に幅広く使われている",
    ],
    relatedIds: ["repository", "pr", "issue", "github-flow"],
  },
  {
    id: "repository",
    name: "リポジトリ",
    category: "GitHub",
    description:
      "ソースコードやファイルの変更履歴をまとめて保存しておく保管庫のことです。",
    points: [
      "自分のPCにある「ローカルリポジトリ」と、GitHub上の「リモートリポジトリ」がある",
      "プロジェクトごとに1つのリポジトリを作るのが基本",
    ],
    relatedIds: ["github", "local-remote", "commit", "fork"],
  },
  {
    id: "local-remote",
    name: "ローカル / リモート",
    category: "GitHub",
    description:
      "自分のPC内にある作業環境が「ローカル」、GitHubなどインターネット上にある共有の保管庫が「リモート」です。",
    points: [
      "編集やコミットはローカルリポジトリで行う",
      "チームに共有するには git push でリモートへ送信する",
      "最新の変更を受け取るには git pull でリモートから取得する",
    ],
    relatedIds: ["repository", "cmd-push", "cmd-pull"],
  },
  {
    id: "staging",
    name: "ステージング（index）",
    category: "GitHub",
    description:
      "編集したファイルのうち、「次のコミットに含める変更」を一時的に置いておく準備エリアのことです。",
    points: [
      "git add . で変更をステージングエリアへ追加する",
      "コミットする前に git diff --staged で内容を確認できる",
      "取り消したいときは git restore --staged . を使う",
    ],
    relatedIds: ["cmd-add", "commit", "cmd-restore"],
  },
  {
    id: "commit",
    name: "コミット",
    category: "GitHub",
    description:
      "ファイルの追加や変更を、ローカルリポジトリに記録する操作のことです。",
    points: [
      "セーブポイントを作るイメージで記録を残せる",
      "「何を変更したか」のメッセージを添えて記録する",
    ],
    relatedIds: ["repository", "staging", "cmd-commit", "branch"],
  },
  {
    id: "branch",
    name: "ブランチ",
    category: "GitHub",
    description:
      "開発の履歴を枝分かれさせて、本番用のコードに影響を与えずに作業するための仕組みです。",
    points: [
      "機能追加や修正ごとにブランチを分けて並行作業できる",
      "作業が終わったら元のブランチへ合流（マージ）させる",
    ],
    relatedIds: ["other-main", "cmd-branch", "cmd-switch", "merge"],
  },
  {
    id: "merge",
    name: "マージ",
    category: "GitHub",
    description:
      "枝分かれさせたブランチでの作業内容を、別のブランチに統合（合流）させることです。",
    points: [
      "プルリクエストが承認された後に行うのが一般的",
      "同じ箇所を複数人が編集していると競合（コンフリクト）が起きることがある",
    ],
    relatedIds: ["branch", "pr", "conflict"],
  },
  {
    id: "conflict",
    name: "コンフリクト（競合）",
    category: "GitHub",
    description:
      "複数人が同じファイルの同じ箇所を別々に変更してしまい、Gitが自動で合流できなくなった状態です。",
    points: [
      "エディタ内に <<<<<<< / ======= / >>>>>>> のマーカーが表示される",
      "不要なマーカーを消して正しいコードに統合し、再度コミット・プッシュする",
    ],
    relatedIds: ["other-conflict-marker", "merge", "cmd-commit"],
  },
  {
    id: "pr",
    name: "プルリクエスト (PR)",
    category: "GitHub",
    description:
      "自分が変更したコードを「メインのコードに取り込んでください」とチームメンバーに依頼・提案する機能です。",
    points: [
      "取り込む前に他のメンバーにコードを確認（レビュー）してもらえる",
      "チーム開発でのバグやミスを防ぐために使われる",
      "ターミナルからは gh pr create で作成できる",
    ],
    relatedIds: ["github", "branch", "merge", "terminal-gh-pr", "lgtm"],
  },
  {
    id: "github-flow",
    name: "GitHub Flow",
    category: "GitHub",
    description:
      "チーム開発でよく使われる、シンプルで安全な開発フロー（手順）のことです。",
    points: [
      "① 作業用ブランチを作成 → ② 編集＆コミット・プッシュ → ③ Pull Request作成 の流れで進める",
      "mainブランチを常に動作する安全な状態に保つために使われる",
    ],
    relatedIds: ["other-main", "branch", "cmd-push", "pr"],
  },
  {
    id: "lgtm",
    name: "LGTM",
    category: "GitHub",
    description:
      "「Looks Good To Me（私には問題なく見えます）」の略で、コードレビューで問題がないと判断されたことを示す言葉です。",
    points: [
      "Pull Requestのコメントなどでよく使われる",
      "マージに進むには、ほかの承認条件や自動チェックの通過も確認する",
    ],
    relatedIds: ["pr", "merge"],
  },
  {
    id: "issue",
    name: "イシュー",
    category: "GitHub",
    description:
      "やること（タスク）やバグ報告、機能追加の相談などを管理するための掲示板のような機能です。",
    points: [
      "誰がどの作業を担当するかを明確にできる",
      "番号（#23など）で管理され、プルリクエストと紐づけられる",
    ],
    relatedIds: ["github", "pr"],
  },
  {
    id: "fork",
    name: "フォーク",
    category: "GitHub",
    description:
      "他の人のGitHubリポジトリを、自分のGitHubアカウントに丸ごとコピーする機能です。",
    points: [
      "元のリポジトリを壊す心配なく自由に改造・練習できる",
      "変更した内容を元のリポジトリへプルリクエストで送ることもできる",
    ],
    relatedIds: ["github", "repository"],
  },

  // ===== ターミナル =====
  {
    id: "terminal-cd",
    name: "cd（ディレクトリ移動）",
    category: "ターミナル",
    description: "作業するフォルダ（ディレクトリ）を移動するコマンドです。",
    points: ["cd フォルダ名 で中に入る", "cd .. で1つ上の階層に戻る"],
    relatedIds: ["cmd-status", "cmd-push"],
  },
  {
    id: "terminal-gh-pr",
    name: "gh pr create",
    category: "ターミナル",
    description:
      "GitHub CLI を使って、ターミナルから直接 Pull Request を作成するコマンドです。",
    points: [
      "先に作業用ブランチで git push を完了させておく必要がある",
      "GitHubの画面を開かなくてもPRを作成できて便利",
    ],
    relatedIds: ["pr", "cmd-push", "github-flow"],
  },
  {
    id: "terminal-help",
    name: "help",
    category: "ターミナル",
    description:
      "クエスト内のターミナルで使えるコマンド一覧を表示するコマンドです。",
    points: [
      "打ちたいコマンドを忘れたときにすぐ確認できる",
      "git status や git push などの基本コマンドが一覧で表示される",
    ],
    relatedIds: ["cmd-status", "cmd-add", "cmd-commit", "cmd-push"],
  },

  // ===== Gitコマンド =====
  {
    id: "cmd-status",
    name: "git status",
    category: "Gitコマンド",
    description:
      "現在のブランチ名や、編集されたファイル・ステージング済みファイルの状態を確認するコマンドです。",
    points: [
      "変更がないときは「nothing to commit, working tree clean」と表示される",
      "コミット前や迷ったときにまず実行すると状況がわかる",
    ],
    relatedIds: ["cmd-add", "cmd-diff", "staging"],
  },
  {
    id: "cmd-add",
    name: "git add .",
    category: "Gitコマンド",
    description:
      "編集したファイルをステージングエリア（index）に追加し、次のコミット対象にするコマンドです。",
    points: [
      "末尾の「.」はすべての変更をまとめて追加するという意味",
      "コミット対象にしたい変更をステージングするために使う",
    ],
    relatedIds: ["staging", "cmd-commit", "cmd-status"],
  },
  {
    id: "cmd-commit",
    name: "git commit -m",
    category: "Gitコマンド",
    description:
      "ステージングされた変更にメッセージを添えて、ローカルリポジトリへ記録するコマンドです。",
    points: [
      '例：git commit -m "update" のように二重引用符でメッセージを書く',
      "ステージングされた変更がないとエラーになる",
    ],
    relatedIds: ["commit", "cmd-add", "cmd-push", "cmd-log"],
  },
  {
    id: "cmd-push",
    name: "git push",
    category: "Gitコマンド",
    description:
      "ローカルでコミットした変更をGitHub（リモートリポジトリ）へアップロードするコマンドです。",
    points: [
      "チームメンバーと変更を共有するために必須の操作",
      "プッシュする新しいコミットがないと「Everything up-to-date」と表示される",
    ],
    relatedIds: ["commit", "local-remote", "terminal-gh-pr"],
  },
  {
    id: "cmd-pull",
    name: "git pull",
    category: "Gitコマンド",
    description:
      "GitHub（リモートリポジトリ）にある最新の変更を、自分のPC（ローカル）へ取り込むコマンドです。",
    points: [
      "チーム開発で作業を始める前に最新状態へ同期するときに使う",
      "すでに最新のときは「Already up to date」と表示される",
    ],
    relatedIds: ["local-remote", "cmd-push", "cmd-clone"],
  },
  {
    id: "cmd-clone",
    name: "git clone",
    category: "Gitコマンド",
    description:
      "GitHub上にあるリモートリポジトリを、自分のPCに丸ごとダウンロード（複製）するコマンドです。",
    points: [
      "チーム開発を始めるときに最初に1回実行する",
      "変更履歴やリモートブランチの情報をあわせて取得し、デフォルトブランチがローカルに作成される",
    ],
    relatedIds: ["repository", "local-remote", "cmd-pull"],
  },
  {
    id: "cmd-branch",
    name: "git branch",
    category: "Gitコマンド",
    description:
      "ブランチの一覧を確認したり、新しいブランチを作成したりするコマンドです。",
    points: [
      "git branch だけで一覧表示（現在のブランチに * が付く）",
      "git branch ブランチ名 で新しいブランチを作成できる",
    ],
    relatedIds: ["branch", "cmd-switch", "other-main"],
  },
  {
    id: "cmd-switch",
    name: "git switch",
    category: "Gitコマンド",
    description:
      "作業するブランチを切り替えたり、新規ブランチを作成して同時に移動したりするコマンドです。",
    points: [
      "git switch -c feature-a で新しいブランチを作って移動できる",
      "git switch main で既存のブランチへ切り替えられる",
    ],
    relatedIds: ["branch", "cmd-branch", "cmd-checkout"],
  },
  {
    id: "cmd-checkout",
    name: "git checkout",
    category: "Gitコマンド",
    description:
      "ブランチを切り替えたり作成したりするコマンドです。現在は git switch を使うのが主流ですが、現場でもよく使われます。",
    points: [
      "git checkout -b ブランチ名 で新規ブランチを作成して移動できる",
      "git switch と同じくブランチ切り替えに使える",
    ],
    relatedIds: ["branch", "cmd-switch"],
  },
  {
    id: "cmd-log",
    name: "git log",
    category: "Gitコマンド",
    description: "これまでのコミット履歴を一覧で確認するコマンドです。",
    points: [
      "コミットID・日時・メッセージ・現在のHEAD位置を確認できる",
      "エラーが起きたときに過去の変更を追うのにも役立つ",
    ],
    relatedIds: ["commit", "other-head", "cmd-diff"],
  },
  {
    id: "cmd-diff",
    name: "git diff",
    category: "Gitコマンド",
    description:
      "ファイルの「変更前」と「変更後」の差分（どこを書き換えたか）を確認するコマンドです。",
    points: [
      "削除された行は「-」、追加された行は「+」で表示される",
      "git diff --staged でステージング済みの差分を確認できる",
    ],
    relatedIds: ["cmd-status", "cmd-log", "staging"],
  },
  {
    id: "cmd-restore",
    name: "git restore",
    category: "Gitコマンド",
    description:
      "まだコミットしていない編集内容や、ステージングを取り消して元の状態に戻すコマンドです。",
    points: [
      "git restore . で作業ツリーの未ステージング変更を元に戻せる（未追跡ファイルは削除されない）",
      "git restore --staged . で編集内容は残したままステージングだけ解除できる",
      "git restore --source=HEAD --staged --worktree . で両方まとめて取り消せる（編集内容は失われるため注意）",
    ],
    relatedIds: ["staging", "other-head", "cmd-status"],
  },

  // ===== その他 =====
  {
    id: "other-main",
    name: "mainブランチ",
    category: "その他",
    description:
      "リポジトリの基準となるメインのブランチです。本番で動く安全なコードを保つ場所として扱われます。",
    points: [
      "全員が直接 main にプッシュすると作業が衝突しやすくなる",
      "作業用ブランチを切ってから Pull Request で合流させるのが基本",
    ],
    relatedIds: ["branch", "github-flow", "pr"],
  },
  {
    id: "other-head",
    name: "HEAD",
    category: "その他",
    description:
      "「今自分がどのブランチ・どのコミットの上にいるか」を示す目印（ポインタ）のことです。",
    points: [
      "git log の出力で「HEAD -> ブランチ名」のように表示される",
      "コンフリクト時には現在のブランチ側のコードを示す目印にもなる",
    ],
    relatedIds: ["cmd-log", "other-conflict-marker", "branch"],
  },
  {
    id: "other-conflict-marker",
    name: "コンフリクトマーカー",
    category: "その他",
    description:
      "コンフリクトが発生したときにファイル内へ自動で挿入される、<<<<<<<・=======・>>>>>>> の記号のことです。",
    points: [
      "<<<<<<< HEAD と ======= の間が「現在のブランチ」の変更",
      "======= と >>>>>>> の間が「取り込むブランチ」の変更",
      "必要なコードだけを残し、記号の行はすべて削除する",
    ],
    relatedIds: ["conflict", "other-head", "merge"],
  },
  {
    id: "other-readme",
    name: "README.md",
    category: "その他",
    description: "リポジトリの説明書となるマークダウンファイルです。",
    points: ["プロジェクトの概要や起動方法を書いておく"],
    relatedIds: ["repository", "other-web-files"],
  },
  {
    id: "other-web-files",
    name: "HTML / CSS / JS",
    category: "その他",
    description:
      "クエストのエディタで編集する、Webアプリを構成する代表的なファイル形式です。",
    points: [
      "index.html / login.html：画面の構造を作る",
      "style.css：色やボタンなどの見た目を整える",
      "app.js / feature.js：アプリの動作や機能を実装する",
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

  const handleSearchChange = (value: string) => {
    setSearchText(value);
    setSelectedId(""); // 検索時は常に先頭のヒット結果を自動選択させる
  };

  const handleSelectCategory = (category: Category) => {
    setSelectedCategory(category);
    setSearchText(""); // カテゴリ切り替え時に検索キーワードをリセット
    setSelectedId("");
  };

  return (
    <Layout>
      {/* 上部固定エリア（タイトル・検索バー・カテゴリタブ） */}
      <div className="sticky top-0 z-10 border-b border-white/60 bg-[#e6eeff]/90 backdrop-blur-md">
        <div className="mx-auto max-w-[1100px] px-4 pt-5 pb-4 md:px-8 md:pt-7">
          {/* ヘッダー行 */}
          <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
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
                className="w-full rounded-full border border-white/90 bg-white/85 py-[0.6rem] pr-10 pl-[1.2rem] text-[0.9rem] text-[#1e3a8a] shadow-[0_2px_8px_rgba(30,58,138,0.06)] outline-none focus:border-[#93b4fc] sm:w-[260px]"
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
                      ? "cursor-pointer rounded-full border-none bg-gradient-to-r from-[#5c85ee] to-[#7ba1f7] px-[1.4rem] py-[0.55rem] text-[0.9rem] font-bold text-white shadow-[0_4px_10px_rgba(92,133,238,0.3)]"
                      : "cursor-pointer rounded-full border border-white/90 bg-white/70 px-[1.4rem] py-[0.55rem] text-[0.9rem] font-bold text-[#4a65a8] shadow-[0_2px_6px_rgba(30,58,138,0.05)]"
                  }
                >
                  {category}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 下部スクロールエリア */}
      <div className="mx-auto max-w-[1100px] px-4 pt-6 pb-5 md:px-8 md:pb-7">
        {/* コンテンツ2カラム（スマホでは縦並び） */}
        <div className="grid grid-cols-1 items-start gap-6 md:grid-cols-[320px_1fr]">
          {/* 左側：用語リストカード */}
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
                    onClick={() => setSelectedId(term.id)}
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

          {/* 右側：用語詳細カード */}
          <article className="rounded-2xl border border-white/95 bg-white/85 p-5 shadow-[0_8px_24px_rgba(30,58,138,0.08)] backdrop-blur-[10px] md:p-7">
            {!currentTerm ? (
              <p className="m-0 px-4 py-8 text-[0.95rem] text-[#5b76b8]">
                該当する用語が見つかりませんでした。別のキーワードで検索してみてください。
              </p>
            ) : (
              <>
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <h2 className="m-0 text-[1.5rem] font-bold text-[#1e3a8a]">
                    {currentTerm.name}
                  </h2>
                  <span className="rounded-full bg-[#e6efff] px-[0.85rem] py-1 text-[0.8rem] font-bold text-[#4e78e8]">
                    {currentTerm.category}
                  </span>
                </div>

                <p className="mb-6 text-[0.95rem] leading-[1.7] text-[#334e8c]">
                  {currentTerm.description}
                </p>

                <div className="mb-5 rounded-xl border border-[#dce8fc] bg-[#f4f8ff] px-5 py-4">
                  <div className="mb-[0.6rem] text-[0.9rem] font-bold text-[#2b50b5]">
                    💡 ポイント
                  </div>
                  <ul className="m-0 flex list-disc flex-col gap-[0.4rem] pl-[1.2rem] text-[0.9rem] text-[#334e8c]">
                    {currentTerm.points.map((point, index) => (
                      <li key={index}>{point}</li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-xl border border-[#dce8fc] bg-[#f4f8ff] px-5 py-4">
                  <div className="mb-[0.6rem] text-[0.9rem] font-bold text-[#2b50b5]">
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
                          }}
                          className="cursor-pointer rounded-full border border-[#c7d8fa] bg-white px-[0.9rem] py-[0.35rem] text-[0.85rem] font-bold text-[#3b66d4]"
                        >
                          {target.name}
                        </button>
                      );
                    })}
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
