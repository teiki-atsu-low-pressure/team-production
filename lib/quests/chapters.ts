import { chapter1Quests } from "./chapter1.ts";

export type Chapter = 1 | 2 | 3;

type ChapterConfig = {
  chapter: Chapter;
  repoName: string;
  template: {
    owner: string;
    repo: string;
  };
};

export const CHAPTER_CONFIG: Record<Chapter, ChapterConfig> = {
  1: {
    chapter: 1,
    repoName: "gitbuddy-chapter1",
    template: {
      owner: "teiki-atsu-low-pressure",
      repo: "gitbuddy-chapter1-template",
    },
  },
  2: {
    chapter: 2,
    repoName: "gitbuddy-chapter2",
    template: {
      owner: "teiki-atsu-low-pressure",
      repo: "gitbuddy-chapter2-template",
    },
  },
  3: {
    chapter: 3,
    repoName: "gitbuddy-chapter3",
    template: {
      owner: "teiki-atsu-low-pressure",
      repo: "gitbuddy-chapter3-template",
    },
  },
};

/**
 * クエストIDから章番号を取得する。
 * 既存の第1章バックエンドIDにも対応する。
 */
export function getQuestChapter(questId: string): Chapter | undefined {
  if (["1", "2", "3"].includes(questId)) {
    return 1;
  }

  if (["4", "5", "6"].includes(questId)) {
    return 2;
  }

  if (["7", "8", "9"].includes(questId)) {
    return 3;
  }

  if (chapter1Quests.some((quest) => quest.id === questId)) {
    return 1;
  }

  return undefined;
}

/** クエストIDに対応する章の設定を取得する。 */
export function getChapterConfig(questId: string): ChapterConfig | undefined {
  const chapter = getQuestChapter(questId);

  return chapter === undefined ? undefined : CHAPTER_CONFIG[chapter];
}
