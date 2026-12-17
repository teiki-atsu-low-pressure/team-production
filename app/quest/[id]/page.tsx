"use client";

import React, { Suspense, useCallback, useSyncExternalStore } from "react";
import Link from "next/link";
import Image from "next/image";
import { Layout } from "@/components/Layout";
import { useAuth } from "@clerk/nextjs";
import { getUserStorageKey } from "@/lib/user-storage";

type IconProps = { className?: string };

type QuestItem = {
  id: string;
  number: string;
  title: string;
  theme: string;
  goal: string;
  isFinal?: boolean;
  icon:
    | "book"
    | "terminal"
    | "cloud"
    | "branch"
    | "warning"
    | "file"
    | "clipboard"
    | "trophy";
};

type ChapterData = {
  chapterNumber: number;
  title: string;
  quests: QuestItem[];
};

const COMPLETED_QUESTS_STORAGE_KEY = "gitbuddy_completed_quests";
const STARTED_QUESTS_STORAGE_KEY = "gitbuddy_started_quests";
const STORAGE_SYNC_EVENT = "gitbuddy-storage-sync";
const EMPTY_ARRAY: string[] = [];

// localStorage の内容をハイドレーションエラーなしで安全に購読するヘルパー
const cache = new Map<string, { raw: string | null; parsed: string[] }>();

function subscribeStorage(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(STORAGE_SYNC_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(STORAGE_SYNC_EVENT, callback);
  };
}

function getStorageSnapshot(key: string): string[] {
  try {
    const raw = window.localStorage.getItem(key);
    const cached = cache.get(key);
    if (cached && cached.raw === raw) {
      return cached.parsed;
    }
    const parsed = raw ? JSON.parse(raw) : [];
    const normalized = Array.isArray(parsed) ? parsed.map(String) : EMPTY_ARRAY;
    cache.set(key, { raw, parsed: normalized });
    return normalized;
  } catch {
    return EMPTY_ARRAY;
  }
}

function getServerSnapshot(): string[] {
  return EMPTY_ARRAY;
}

// ストーリー台本に基づく全3章・全9話のカリキュラムデータ
const CHAPTERS: ChapterData[] = [
  {
    chapterNumber: 1,
    title: "第1章：GitとGitHubの基礎",
    quests: [
      {
        id: "1",
        number: "01",
        title: "始まりのプロジェクト",
        theme: "Git・GitHub・リポジトリ",
        goal: "基本概念を理解",
        icon: "book",
      },
      {
        id: "2",
        number: "02",
        title: "開発の記録",
        theme: "add・commit・status",
        goal: "変更履歴を残せる",
        icon: "terminal",
      },
      {
        id: "3",
        number: "03",
        title: "仲間とつながる場所",
        theme: "clone・push・pull",
        goal: "リモートと同期できる",
        icon: "cloud",
      },
    ],
  },
  {
    chapterNumber: 2,
    title: "第2章：チーム開発への挑戦",
    quests: [
      {
        id: "4",
        number: "04",
        title: "交差する開発",
        theme: "branch・switch・merge",
        goal: "作業を分離できる",
        icon: "branch",
      },
      {
        id: "5",
        number: "05",
        title: "開発の衝突",
        theme: "コンフリクト",
        goal: "競合を解決できる",
        icon: "warning",
      },
      {
        id: "6",
        number: "06",
        title: "コードを提出せよ",
        theme: "Pull Request・レビュー",
        goal: "変更を提出できる",
        icon: "file",
      },
    ],
  },
  {
    chapterNumber: 3,
    title: "第3章：一人前の開発者へ",
    quests: [
      {
        id: "7",
        number: "07",
        title: "開発チームの司令塔",
        theme: "Issue・Projects・Flow",
        goal: "チーム開発を管理できる",
        icon: "clipboard",
      },
      {
        id: "8",
        number: "08",
        title: "予期せぬエラー",
        theme: "log・diff・restore等",
        goal: "トラブルに対応できる",
        icon: "warning",
      },
      {
        id: "9",
        number: "09",
        title: "僕たちの完成形",
        theme: "総合開発",
        goal: "一連の開発を実践できる",
        isFinal: true,
        icon: "trophy",
      },
    ],
  },
];

/**
 * 画面内で使用するインラインSVGアイコン集（クエスト一覧コンテンツ用）
 */
const Icons = {
  Flag: ({ className = "w-5 h-5" }: IconProps) => (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path
        fillRule="evenodd"
        d="M3 2.25a.75.75 0 0 1 .75.75v.54l1.838-.46a9.75 9.75 0 0 1 6.725.738l.108.054A8.25 8.25 0 0 0 18 4.524l3.11-.732a.75.75 0 0 1 .917.81 47.784 47.784 0 0 0 .005 10.337.75.75 0 0 1-.574.812l-3.114.733a9.75 9.75 0 0 1-6.594-.77l-.108-.054a8.25 8.25 0 0 0-5.69-.625l-2.202.55V21a.75.75 0 0 1-1.5 0V3A.75.75 0 0 1 3 2.25Z"
        clipRule="evenodd"
      />
    </svg>
  ),
  Star: ({ className = "w-5 h-5" }: IconProps) => (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path
        fillRule="evenodd"
        d="M10.788 3.21c.448-1.077 1.976-1.077 2.424 0l2.082 5.006 5.404.434c1.164.093 1.636 1.545.749 2.305l-4.117 3.527 1.257 5.273c.271 1.136-.964 2.033-1.96 1.425L12 18.354 7.373 21.18c-.996.608-2.231-.29-1.96-1.425l1.257-5.273-4.117-3.527c-.887-.76-.415-2.212.749-2.305l5.404-.434 2.082-5.005Z"
        clipRule="evenodd"
      />
    </svg>
  ),
  ChevronRight: ({ className = "w-4 h-4" }: IconProps) => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="m9 18 6-6-6-6" />
    </svg>
  ),
  CheckCircle: ({ className = "w-3.5 h-3.5" }: IconProps) => (
    <svg viewBox="0 0 20 20" fill="currentColor" className={className}>
      <path
        fillRule="evenodd"
        d="M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm3.857-9.809a.75.75 0 0 0-1.214-.882l-3.483 4.79-1.88-1.88a.75.75 0 1 0-1.06 1.061l2.5 2.5a.75.75 0 0 0 1.137-.089l4-5.5Z"
        clipRule="evenodd"
      />
    </svg>
  ),
  PlayCircle: ({ className = "w-3.5 h-3.5" }: IconProps) => (
    <svg viewBox="0 0 20 20" fill="currentColor" className={className}>
      <path
        fillRule="evenodd"
        d="M2 10a8 8 0 1 1 16 0 8 8 0 0 1-16 0Zm6.39-2.908a.75.75 0 0 1 .766.027l3.5 2.25a.75.75 0 0 1 0 1.262l-3.5 2.25A.75.75 0 0 1 8 12.25v-4.5a.75.75 0 0 1 .39-.658Z"
        clipRule="evenodd"
      />
    </svg>
  ),
  Clock: ({ className = "w-3.5 h-3.5" }: IconProps) => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <circle cx="12" cy="12" r="9" />
      <polyline points="12 7 12 12 15 14" />
    </svg>
  ),
  QuestArt: ({
    type,
    className = "w-9 h-9",
  }: {
    type: QuestItem["icon"];
    className?: string;
  }) => {
    switch (type) {
      case "book":
        return (
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={className}
          >
            <path d="M2 4h6a4 4 0 0 1 4 4v12a3 3 0 0 0-3-3H2z" />
            <path d="M22 4h-6a4 4 0 0 0-4 4v12a3 3 0 0 1 3-3h7z" />
          </svg>
        );
      case "terminal":
        return (
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={className}
          >
            <rect x="3" y="4" width="18" height="14" rx="2" />
            <path d="M2 20h20" />
            <polyline points="8 9 11 11.5 8 14" />
            <line x1="13" y1="14" x2="16" y2="14" />
          </svg>
        );
      case "cloud":
        return (
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={className}
          >
            <path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z" />
            <path d="M12 13v6" />
            <path d="m9.5 15.5 2.5-2.5 2.5 2.5" />
          </svg>
        );
      case "branch":
        return (
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={className}
          >
            <line x1="6" y1="3" x2="6" y2="15" />
            <circle cx="18" cy="6" r="3" />
            <circle cx="6" cy="18" r="3" />
            <path d="M18 9a9 9 0 0 1-9 9" />
          </svg>
        );
      case "warning":
        return (
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={className}
          >
            <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
            <line x1="12" y1="9" x2="12" y2="13" />
            <line x1="12" y1="17" x2="12.01" y2="17" />
          </svg>
        );
      case "file":
        return (
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={className}
          >
            <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
            <polyline points="14 2 14 8 20 8" />
            <line x1="8" y1="13" x2="16" y2="13" />
            <line x1="8" y1="17" x2="14" y2="17" />
          </svg>
        );
      case "clipboard":
        return (
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={className}
          >
            <rect x="8" y="2" width="8" height="4" rx="1" />
            <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
            <path d="m9 12 2 2 4-4" />
            <line x1="9" y1="17" x2="15" y2="17" />
          </svg>
        );
      case "trophy":
        return (
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={className}
          >
            <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
            <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
            <path d="M4 22h16" />
            <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
            <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
            <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
          </svg>
        );
    }
  },
};

export default function QuestListPage() {
  const { isLoaded, userId } = useAuth();

  if (!isLoaded || !userId) {
    return null;
  }

  return <QuestListContent key={userId} userId={userId} />;
}

function QuestListContent({ userId }: { userId: string }) {
  const getCompletedSnapshot = useCallback(
    () =>
      getStorageSnapshot(
        getUserStorageKey(userId, COMPLETED_QUESTS_STORAGE_KEY),
      ),
    [userId],
  );

  const getStartedSnapshot = useCallback(
    () =>
      getStorageSnapshot(getUserStorageKey(userId, STARTED_QUESTS_STORAGE_KEY)),
    [userId],
  );

  const completedIds = useSyncExternalStore(
    subscribeStorage,
    getCompletedSnapshot,
    getServerSnapshot,
  );

  const startedIds = useSyncExternalStore(
    subscribeStorage,
    getStartedSnapshot,
    getServerSnapshot,
  );

  // クリック時に「開始済み」として即時記録するヘルパー
  const handleQuestClick = (questId: string) => {
    try {
      const storageKey = getUserStorageKey(userId, STARTED_QUESTS_STORAGE_KEY);

      const currentStarted = getStorageSnapshot(storageKey);
      const nextStarted = Array.from(new Set([...currentStarted, questId]));

      window.localStorage.setItem(storageKey, JSON.stringify(nextStarted));
      window.dispatchEvent(new Event(STORAGE_SYNC_EVENT));
    } catch {
      // 保存失敗時は遷移のみ続行
    }
  };

  // 全9話をフラット化して「次に挑戦すべきクエスト（未クリアの最初）」を特定
  const allQuests = CHAPTERS.flatMap((chapter) => chapter.quests);
  const nextQuestId =
    allQuests.find((q) => !completedIds.includes(q.id))?.id ?? null;

  return (
    <Suspense fallback={<div className="min-h-screen bg-[#edf3fe]" />}>
      <Layout>
        <div className="max-w-[1200px] mx-auto space-y-5 text-[#1e3a8a]">
          <section className="relative h-[168px] rounded-[24px] overflow-hidden border border-white/90 shadow-[0_6px_24px_rgba(30,58,138,0.07)] bg-gradient-to-r from-[#e3ecfd] via-[#ecf2fe] to-[#d7e5fc] group">
            <Image
              src="/images/gitbuddy-characters.jpg"
              alt="4人の仲間キャラクターイラスト"
              fill
              priority
              className="object-cover object-[86%_22%] pointer-events-none transition-transform duration-700 group-hover:scale-[1.02]"
            />
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  "linear-gradient(90deg, #e4edfd 0%, #e7effe 36%, rgba(231,239,254,0.82) 48%, rgba(231,239,254,0) 64%)",
              }}
            />

            <div className="relative z-10 h-full flex flex-col justify-center pl-10 pr-6">
              <div className="flex items-center gap-3">
                <Icons.Flag className="w-9 h-9 text-[#5b92f7] shrink-0 drop-shadow-sm" />
                <h2 className="text-[36px] font-black text-[#2a50a3] leading-none tracking-tight drop-shadow-[0_2px_8px_rgba(255,255,255,0.95)]">
                  クエスト一覧
                </h2>
              </div>
              <p className="text-[16px] font-extrabold text-[#3b5ea8] mt-2.5 pl-1 drop-shadow-[0_1px_6px_rgba(255,255,255,0.95)]">
                全9話の学習ステップに挑戦しよう！（達成：{completedIds.length} /{" "}
                {allQuests.length} 話）
              </p>
            </div>
          </section>

          {/* チャプターごとのセクション一覧 */}
          <div className="space-y-4">
            {CHAPTERS.map((chapter) => (
              <section
                key={chapter.chapterNumber}
                className="bg-white/75 backdrop-blur-md rounded-[22px] border border-white/90 shadow-[0_4px_20px_rgba(30,58,138,0.04)] px-6 py-4"
              >
                {/* チャプター見出し */}
                <div className="flex items-center justify-between mb-3.5">
                  <div className="flex items-center gap-2">
                    <Icons.Star className="w-5 h-5 text-[#4b86f6]" />
                    <h3 className="text-[17px] font-black text-[#264b9e] tracking-tight">
                      {chapter.title}
                    </h3>
                  </div>
                  {chapter.chapterNumber === 3 && (
                    <span className="text-[11.5px] font-extrabold text-[#3b76f6] bg-[#e6effe] px-2.5 py-0.5 rounded-full">
                      第9話：最終試験
                    </span>
                  )}
                </div>

                {/* 3列クエストカードグリッド */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {chapter.quests.map((quest) => {
                    const isCompleted = completedIds.includes(quest.id);
                    const isStarted = startedIds.includes(quest.id);
                    const isInProgress = !isCompleted && isStarted;
                    const isNextToStart =
                      !isCompleted && !isStarted && quest.id === nextQuestId;
                    const isHighlighted = isInProgress || isNextToStart;

                    return (
                      <Link
                        key={quest.id}
                        href={`/quest/${quest.id}/play`}
                        onClick={() => handleQuestClick(quest.id)}
                        title={`達成ゴール：${quest.goal}`}
                        className={`relative overflow-hidden rounded-[18px] p-4 flex flex-col justify-between min-h-[144px] transition-all duration-200 hover:-translate-y-0.5 group ${
                          isHighlighted
                            ? "bg-white border-2 border-[#7aa8fb] shadow-[0_6px_18px_rgba(75,134,246,0.16)]"
                            : "bg-white/95 border border-blue-100/90 shadow-[0_2px_10px_rgba(30,58,138,0.04)] hover:shadow-[0_6px_18px_rgba(30,58,138,0.09)]"
                        }`}
                      >
                        {/* 左上の斜め番号リボン（01〜09） */}
                        <div
                          className={`absolute top-0 left-0 w-11 h-11 pointer-events-none ${
                            quest.isFinal
                              ? "bg-gradient-to-br from-amber-400 to-amber-500"
                              : isCompleted || isHighlighted
                                ? "bg-gradient-to-br from-[#6da2fb] to-[#98bdfd]"
                                : "bg-gradient-to-br from-[#b8ccf0] to-[#d3e0f7]"
                          }`}
                          style={{
                            clipPath: "polygon(0 0, 100% 0, 0 100%)",
                          }}
                        />
                        <span className="absolute top-1 left-1.5 text-[11px] font-black text-white leading-none pointer-events-none">
                          {quest.number}
                        </span>

                        {/* 上段：ステータスバッジ（右上） */}
                        <div className="flex items-center justify-end gap-2 mb-1">
                          {isCompleted ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[11.5px] font-extrabold shrink-0">
                              <Icons.CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                              クリア
                            </span>
                          ) : isInProgress ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#e3edff] text-[#356ae6] text-[11.5px] font-extrabold shrink-0">
                              <Icons.PlayCircle className="w-3.5 h-3.5 text-[#3b76f6]" />
                              進行中
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-500 text-[11.5px] font-extrabold shrink-0">
                              <Icons.Clock className="w-3.5 h-3.5 text-slate-400" />
                              未挑戦
                            </span>
                          )}
                        </div>

                        {/* 中段：アイコン ＋ クエストタイトル・テーマ・ゴール */}
                        <div className="flex items-center gap-3 my-1 pl-1">
                          <div
                            className={`shrink-0 ${
                              quest.isFinal
                                ? "text-amber-500"
                                : isCompleted || isHighlighted
                                  ? "text-[#6398f7]"
                                  : "text-[#8fa8d6]"
                            }`}
                          >
                            <Icons.QuestArt
                              type={quest.icon}
                              className="w-9 h-9"
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <h4 className="text-[15.5px] font-black text-[#1e3a8a] leading-snug">
                              {quest.title}
                            </h4>
                            <p className="text-[11.5px] font-bold text-[#4e6ca8] mt-0.5">
                              {quest.theme}
                            </p>
                            <p className="text-[10.5px] font-bold text-[#738ec2] mt-0.5">
                              {quest.isFinal
                                ? `★ 最終試験：${quest.goal}`
                                : `ゴール：${quest.goal}`}
                            </p>
                          </div>
                        </div>

                        {/* 下段：進捗バー ＋ アクションボタン or 右矢印 */}
                        <div className="flex items-center justify-between gap-3 mt-2.5 pl-1">
                          <div className="flex-1 h-2 rounded-full bg-[#e2eaf9] overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-500 ${
                                isCompleted
                                  ? "w-full bg-gradient-to-r from-[#5c96fa] to-[#7aaafa]"
                                  : isInProgress
                                    ? "w-1/2 bg-gradient-to-r from-[#5c96fa] to-[#7aaafa]"
                                    : "w-0"
                              }`}
                            />
                          </div>

                          {isInProgress ? (
                            <span className="px-3.5 py-1 rounded-full bg-gradient-to-b from-[#669efa] to-[#427ef0] text-white text-[12px] font-extrabold shadow-[0_3px_10px_rgba(66,126,240,0.35)] inline-flex items-center gap-0.5 shrink-0 group-hover:from-[#5491f7] group-hover:to-[#336fe0]">
                              続きから
                              <Icons.ChevronRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                            </span>
                          ) : isNextToStart ? (
                            <span className="px-3.5 py-1 rounded-full bg-gradient-to-b from-[#669efa] to-[#427ef0] text-white text-[12px] font-extrabold shadow-[0_3px_10px_rgba(66,126,240,0.35)] inline-flex items-center gap-0.5 shrink-0 group-hover:from-[#5491f7] group-hover:to-[#336fe0]">
                              挑戦する
                              <Icons.ChevronRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                            </span>
                          ) : (
                            <Icons.ChevronRight className="w-4 h-4 text-[#5c7ec2] shrink-0 transition-transform group-hover:translate-x-0.5" />
                          )}
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        </div>
      </Layout>
    </Suspense>
  );
}
