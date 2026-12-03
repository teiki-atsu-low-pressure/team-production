// lib/progress.ts

const STORAGE_KEY = "gitbuddy_completed_quests";

// 全9話構成（第1章〜第9章）のクエスト定義
export interface QuestMeta {
  id: string;
  chapter: string;
  title: string;
  description: string;
  href: string;
}

export const ALL_QUESTS: QuestMeta[] = [
  {
    id: "1",
    chapter: "第1章",
    title: "第1章：始まりのプロジェクト",
    description: "GitHubの基本と最初のリポジトリ作成を学びます",
    href: "/quest/1",
  },
  {
    id: "2",
    chapter: "第2章",
    title: "第2章：はじめてのコミット",
    description: "ファイルの変更履歴をセーブポイントとして記録します",
    href: "/quest/2",
  },
  {
    id: "3",
    chapter: "第3章",
    title: "第3章：リモートへのプッシュ",
    description: "ローカルの変更をGitHub上にアップロードします",
    href: "/quest/3",
  },
  {
    id: "4",
    chapter: "第4章",
    title: "第4章：ブランチの冒険",
    description: "作業を枝分かれさせて安全に新機能を作ります",
    href: "/quest/4",
  },
  {
    id: "5",
    chapter: "第5章",
    title: "第5章：プルリクエストに挑戦",
    description: "仲間にコードを確認してもらう依頼を出します",
    href: "/quest/5",
  },
  {
    id: "6",
    chapter: "第6章",
    title: "第6章：コードレビューと修正",
    description: "フィードバックを受けてコードを改善します",
    href: "/quest/6",
  },
  {
    id: "7",
    chapter: "第7章",
    title: "第7章：マージで力を合わせよう",
    description: "レビューが完了したブランチを本体に統合します",
    href: "/quest/7",
  },
  {
    id: "8",
    chapter: "第8章",
    title: "第8章：コンフリクトを乗り越えろ",
    description: "変更の衝突を落ち着いて解決する手順を学びます",
    href: "/quest/8",
  },
  {
    id: "9",
    chapter: "第9章",
    title: "第9章：チーム開発マスター",
    description: "これまでの知識を総動員して最終課題をクリアします",
    href: "/quest/9",
  },
];

/**
 * localStorage からクリア済みクエストID（"1"〜"9"）の配列を取得する
 */
export function getCompletedQuestIds(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

/**
 * 指定したクエストIDをクリア済みとして localStorage に保存する
 */
export function markQuestCompleted(questId: string): string[] {
  const current = getCompletedQuestIds();
  if (!current.includes(questId)) {
    const updated = [...current, questId];
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    return updated;
  }
  return current;
}

/**
 * 全9章の進捗率（%）と次に挑戦する章を計算する
 */
export function calculateProgress(completedIds: string[]) {
  const total = ALL_QUESTS.length;
  const completedCount = ALL_QUESTS.filter((q) =>
    completedIds.includes(q.id),
  ).length;
  const percent = total === 0 ? 0 : Math.round((completedCount / total) * 100);

  const nextQuest =
    ALL_QUESTS.find((q) => !completedIds.includes(q.id)) ??
    ALL_QUESTS[ALL_QUESTS.length - 1];

  return {
    total,
    completedCount,
    percent,
    nextQuest,
  };
}

export interface ChapterDisplayStatus {
  badgeText: string;
  badgeStyle: string;
  headingText: string;
  subText: string;
  buttonText: string;
  targetHref: string;
  isAllCleared: boolean;
}

/**
 * 全9章の進捗状況に合わせてホーム画面の表示内容を決定する
 */
export function getChapterStatus(completedIds: string[]): ChapterDisplayStatus {
  const { total, completedCount, nextQuest } = calculateProgress(completedIds);

  // 1. 全9章クリア時（100%）
  if (total > 0 && completedCount === total) {
    return {
      badgeText: "全9章 クリア達成！",
      badgeStyle: "bg-emerald-100 text-emerald-800",
      headingText: "全ストーリー制覇！",
      subText: "おめでとう！全9章のクエストをすべてクリアしました！",
      buttonText: "第1章から復習する",
      targetHref: ALL_QUESTS[0].href,
      isAllCleared: true,
    };
  }

  // 2. まだ1つもクリアしていない時（0%）
  if (completedCount === 0) {
    return {
      badgeText: "冒険スタート前",
      badgeStyle: "bg-[#dce8fc] text-[#2e5bb8]",
      headingText: nextQuest.title,
      subText: nextQuest.description,
      buttonText: "冒険をはじめる",
      targetHref: nextQuest.href,
      isAllCleared: false,
    };
  }

  // 3. 学習を進めている途中（1〜99%）
  return {
    badgeText: `残り ${total - completedCount} 章`,
    badgeStyle: "bg-amber-100 text-amber-800",
    headingText: nextQuest.title,
    subText: nextQuest.description,
    buttonText: "つづきから",
    targetHref: nextQuest.href,
    isAllCleared: false,
  };
}
