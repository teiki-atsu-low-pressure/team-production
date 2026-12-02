"use client";

import Link from "next/link";
import { useState } from "react";
import { Layout } from "../../components/Layout";
import styles from "./study.module.css";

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
      <div className={styles.container}>
        <div className={styles.headerRow}>
          <div>
            <h1 className={styles.title}>GitHub・ターミナル用語集</h1>
            <p className={styles.subtitle}>
              Gitやターミナルの基本用語を、わかりやすく解説！
            </p>
          </div>

          <input
            type="text"
            placeholder="🔍 用語を検索..."
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            className={styles.searchInput}
          />
        </div>

        <div className={styles.categoryTabs}>
          {CATEGORIES.map((category) => {
            const isSelected = keyword === "" && selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                onClick={() => handleSelectCategory(category)}
                className={
                  isSelected
                    ? styles.categoryButtonActive
                    : styles.categoryButton
                }
              >
                {category}
              </button>
            );
          })}
        </div>

        <div className={styles.contentGrid}>
          <div className={styles.termListCard}>
            {filteredTerms.length === 0 ? (
              <p className={styles.emptyListText}>該当する用語がありません</p>
            ) : (
              filteredTerms.map((term) => {
                const isActive = currentTerm?.id === term.id;
                return (
                  <button
                    key={term.id}
                    type="button"
                    onClick={() => setSelectedId(term.id)}
                    className={
                      isActive ? styles.termItemActive : styles.termItem
                    }
                  >
                    <span>{term.name}</span>
                    <span className={styles.termArrow}>&gt;</span>
                  </button>
                );
              })
            )}
          </div>

          <article className={styles.detailCard}>
            {!currentTerm ? (
              <p className={styles.emptyDetailText}>
                該当する用語が見つかりませんでした。別のキーワードで検索してみてください。
              </p>
            ) : (
              <>
                <div className={styles.detailHeader}>
                  <h2 className={styles.detailTitle}>{currentTerm.name}</h2>
                  <span className={styles.categoryBadge}>
                    {currentTerm.category}
                  </span>
                </div>

                <p className={styles.description}>{currentTerm.description}</p>

                <div className={styles.sectionBox}>
                  <div className={styles.sectionTitle}>💡 ポイント</div>
                  <ul className={styles.pointsList}>
                    {currentTerm.points.map((point, index) => (
                      <li key={index}>{point}</li>
                    ))}
                  </ul>
                </div>

                <div className={styles.sectionBoxLast}>
                  <div className={styles.sectionTitle}>📖 関連する用語</div>
                  <div className={styles.relatedTags}>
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
                          className={styles.relatedButton}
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

        <div className={styles.backRow}>
          <Link href="/" className={styles.backButton}>
            ＜ もどる
          </Link>
        </div>
      </div>
    </Layout>
  );
}
