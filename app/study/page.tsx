"use client";

import Link from "next/link";
import { useState } from "react";
import { Layout } from "../../components/Layout";

type Category = "GitHub" | "ターミナル" | "Gitコマンド" | "その他";

type Term = {
  id: string;
  name: string;
  category: Category;
  description: string;
  points: string[];
  relatedIds: string[];
};

const CATEGORIES: Category[] = [
  "GitHub",
  "ターミナル",
  "Gitコマンド",
  "その他",
];

const TERMS: Term[] = [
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
    relatedIds: ["repository", "pr", "issue"],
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
    relatedIds: ["github", "commit", "fork"],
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
    relatedIds: ["repository", "branch"],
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
    ],
    relatedIds: ["github", "branch", "merge"],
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
    id: "branch",
    name: "ブランチ",
    category: "GitHub",
    description:
      "開発の履歴を枝分かれさせて、本番用のコードに影響を与えずに作業するための仕組みです。",
    points: [
      "機能追加や修正ごとにブランチを分けて並行作業できる",
      "作業が終わったら元のブランチへ合流（マージ）させる",
    ],
    relatedIds: ["commit", "merge", "pr"],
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
    relatedIds: ["branch", "pr"],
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
  {
    id: "terminal-cd",
    name: "cd（ディレクトリ移動）",
    category: "ターミナル",
    description: "作業するフォルダ（ディレクトリ）を移動するコマンドです。",
    points: ["cd フォルダ名 で中に入る", "cd .. で1つ上の階層に戻る"],
    relatedIds: ["cmd-push"],
  },
  {
    id: "cmd-push",
    name: "git push",
    category: "Gitコマンド",
    description:
      "ローカルでコミットした変更をGitHubへアップロードするコマンドです。",
    points: ["チームメンバーと変更を共有するために必須の操作"],
    relatedIds: ["commit", "github"],
  },
  {
    id: "other-readme",
    name: "README.md",
    category: "その他",
    description: "リポジトリの説明書となるマークダウンファイルです。",
    points: ["プロジェクトの概要や起動方法を書いておく"],
    relatedIds: ["repository"],
  },
];

export default function StudyPage() {
  const [selectedCategory, setSelectedCategory] = useState<Category>("GitHub");
  const [selectedId, setSelectedId] = useState<string>("github");
  const [searchText, setSearchText] = useState<string>("");

  const keyword = searchText.trim().toLowerCase();

  const filteredTerms = TERMS.filter((term) =>
    keyword === ""
      ? term.category === selectedCategory
      : term.name.toLowerCase().includes(keyword) ||
        term.description.toLowerCase().includes(keyword),
  );

  const currentTerm =
    filteredTerms.find((term) => term.id === selectedId) ?? filteredTerms[0];

  const handleSelectCategory = (category: Category) => {
    setSelectedCategory(category);
    setSearchText("");
    const firstTerm = TERMS.find((t) => t.category === category);
    if (firstTerm) {
      setSelectedId(firstTerm.id);
    }
  };

  return (
    <Layout>
      <div className="mx-auto max-w-[1100px] px-8 py-7">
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

          <input
            type="text"
            placeholder="🔍 用語を検索..."
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            className="w-[240px] rounded-full border border-white/90 bg-white/85 px-[1.2rem] py-[0.6rem] text-[0.9rem] text-[#1e3a8a] shadow-[0_2px_8px_rgba(30,58,138,0.06)] outline-none"
          />
        </div>

        {/* カテゴリタブ */}
        <div className="mb-6 flex flex-wrap gap-3">
          {CATEGORIES.map((category) => {
            const isSelected = keyword === "" && selectedCategory === category;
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

        {/* コンテンツ2カラム */}
        <div className="grid grid-cols-[320px_1fr] items-start gap-6">
          {/* 左側：用語リストカード */}
          <div className="flex flex-col gap-2 rounded-2xl border border-white/90 bg-white/75 p-4 shadow-[0_8px_24px_rgba(30,58,138,0.08)] backdrop-blur-[10px]">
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
          <article className="rounded-2xl border border-white/95 bg-white/85 p-7 shadow-[0_8px_24px_rgba(30,58,138,0.08)] backdrop-blur-[10px]">
            {!currentTerm ? (
              <p className="m-0 px-4 py-8 text-[0.95rem] text-[#5b76b8]">
                該当する用語が見つかりませんでした。別のキーワードで検索してみてください。
              </p>
            ) : (
              <>
                <div className="mb-4 flex items-center justify-between">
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
