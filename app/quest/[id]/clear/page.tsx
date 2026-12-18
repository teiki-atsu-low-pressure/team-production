import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Layout } from "@/components/Layout";
import LoadingScreen from "@/components/LoadingScreen";
import QuestProgressGuard from "@/components/QuestProgressGuard";

type ClearData = {
  isChapterClear?: boolean;
  badgeTitle: string;
  heading: string;
  message: string;
  nextHref?: string;
  nextLabel?: string;
  imageUrl: string;
};

// 全9クエスト（第1章〜第3章・各3話構成）のクリア画面データ
const CLEAR_DATA: Record<string, ClearData> = {
  // === 第1章 ===
  "1": {
    badgeTitle: "第1章 第1話「始まりのプロジェクト」",
    heading: "第1章 第1話をクリアしました！",
    message:
      "GitHub上にリポジトリを作成し、現在の状態を確認する基本操作をマスターしました！",
    nextHref: "/quest/2",
    nextLabel: "次のクエストへ",
    imageUrl: "/images/clear/chapter1.png",
  },
  "2": {
    badgeTitle: "第1章 第2話「開発の記録」",
    heading: "第1章 第2話をクリアしました！",
    message:
      "git add / commit / push の基本コマンドを使い、変更履歴を記録・送信できました！",
    nextHref: "/quest/3",
    nextLabel: "次のクエストへ",
    imageUrl: "/images/clear/chapter2.png",
  },
  "3": {
    isChapterClear: true,
    badgeTitle: "第1章 第3話「仲間とつながる場所」",
    heading: "第1章をクリアしました！",
    message:
      "リモートリポジトリとの同期を学び、チーム開発の土台となる第1章を完全制覇しました！",
    nextHref: "/quest/4",
    nextLabel: "第2章へ進む",
    imageUrl: "/images/clear/chapter3.png",
  },

  // === 第2章 ===
  "4": {
    badgeTitle: "第2章 第1話「交差する開発」",
    heading: "第2章 第1話をクリアしました！",
    message:
      "作業用のブランチを作成して切り替え、mainブランチを汚さずに開発を進められました！",
    nextHref: "/quest/5",
    nextLabel: "次のクエストへ",
    imageUrl: "/images/clear/chapter4.png",
  },
  "5": {
    badgeTitle: "第2章 第2話「開発の衝突」",
    heading: "第2章 第2話をクリアしました！",
    message:
      "コンフリクト（競合）の意味を理解し、自力でコードを統合して解決できました！",
    nextHref: "/quest/6",
    nextLabel: "次のクエストへ",
    imageUrl: "/images/clear/chapter5.png",
  },
  "6": {
    isChapterClear: true,
    badgeTitle: "第2章 第3話「コードを提出せよ」",
    heading: "第2章をクリアしました！",
    message:
      "ブランチ作成からPull Request提出までの流れを身につけ、第2章を完全制覇しました！",
    nextHref: "/quest/7",
    nextLabel: "第3章へ進む",
    imageUrl: "/images/clear/chapter6.png",
  },

  // === 第3章 ===
  "7": {
    badgeTitle: "第3章 第1話「開発チームの司令塔」",
    heading: "第3章 第1話をクリアしました！",
    message:
      "GitHub Flowのサイクルを実践し、タスク用ブランチからPR提出までやり遂げました！",
    nextHref: "/quest/8",
    nextLabel: "次のクエストへ",
    imageUrl: "/images/clear/chapter7.png",
  },
  "8": {
    badgeTitle: "第3章 第2話「予期せぬエラー」",
    heading: "第3章 第2話をクリアしました！",
    message:
      "履歴や差分から不具合の原因を突き止め、安全な復旧コミットでアプリを直せました！",
    nextHref: "/quest/9",
    nextLabel: "最終クエストへ",
    imageUrl: "/images/clear/chapter8.png",
  },
  "9": {
    isChapterClear: true,
    badgeTitle: "第3章 第3話「僕たちの完成形」",
    heading: "全章・全クエストをクリアしました！",
    message:
      "仲間とともに学園祭アプリを完成させ、チーム開発の一連の流れをマスターしました！",
    imageUrl: "/images/clear/chapter9.png",
  },
};

export function generateStaticParams() {
  return Object.keys(CLEAR_DATA).map((id) => ({ id }));
}

type Props = {
  params: Promise<{ id: string }>;
};

async function ClearContent({ params }: Props) {
  const { id } = await params;
  const data = CLEAR_DATA[id];

  if (!data) {
    notFound();
  }

  return (
    <QuestProgressGuard questId={id} mode="clear">
      <div className="clear-page-wrapper">
        {/* 左サイドバーのみ非表示にし、縦スクロールは自然に許可する */}
        <style>{`
        .clear-page-wrapper aside {
          display: none !important;
        }
        .clear-page-wrapper main {
          overflow-y: visible !important;
        }
      `}</style>

        <Layout>
          <div className="relative flex min-h-[calc(100vh-4rem)] flex-col bg-gradient-to-b from-[#dce8fc] via-[#eef4ff] to-[#e4edfc] font-sans text-[#1e3a8a]">
            {/* 上部メインビジュアル＆メッセージエリア */}
            <div
              style={{ backgroundImage: `url('${data.imageUrl}')` }}
              className="relative w-full bg-cover bg-[center_32%] bg-no-repeat pt-4 pb-4 md:pt-5 md:pb-5"
            >
              {/* 下端だけが背景色と自然に馴染むようにうっすらグラデーション */}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-[#eef4ff] to-transparent" />

              <div className="relative mx-auto flex w-full max-w-[920px] flex-col items-center px-4 text-center md:px-6">
                <h1 className="mb-1.5 text-2xl font-extrabold tracking-wider text-[#3b66d4] drop-shadow-[0_2px_10px_rgba(255,255,255,0.95)] md:text-4xl">
                  {data.isChapterClear
                    ? "✨ チャプタークリア！ ✨"
                    : "✨ クエストクリア！ ✨"}
                </h1>

                <div className="inline-block rounded-full border border-white/95 bg-white/85 px-6 py-1 text-xs font-bold text-[#23439c] shadow-[0_2px_10px_rgba(30,58,138,0.08)] md:text-sm">
                  {data.badgeTitle}
                </div>

                {/* キャラクターの顔が全員分しっかり見える高さに調整 */}
                <div className="h-[195px] md:h-[250px]" />

                {/* クリアメッセージカード */}
                <section className="w-full rounded-[22px] border border-white/95 bg-white/90 px-6 py-4 shadow-[0_10px_30px_rgba(30,58,138,0.1)] backdrop-blur-md md:px-10 md:py-5">
                  <h2 className="mb-1 flex items-center justify-center gap-2 text-lg font-extrabold text-[#1e3a8a] md:text-2xl">
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#5c85ee] text-xs font-bold text-white shadow-sm">
                      ✓
                    </span>
                    {data.heading}
                  </h2>
                  <p className="text-xs font-medium text-[#4a65a8] md:text-sm">
                    {data.message}
                  </p>
                </section>
              </div>
            </div>

            {/* 下部ボタンエリア */}
            <div className="mx-auto flex w-full max-w-[920px] flex-1 flex-col items-center justify-start px-4 pt-3 pb-8 md:px-6">
              {data.nextHref && data.nextLabel ? (
                <div className="flex w-full max-w-[680px] flex-col gap-3 sm:flex-row sm:gap-5">
                  <Link
                    href="/"
                    className="flex flex-1 items-center justify-center gap-2 rounded-full border-2 border-[#7ba1f7] bg-white/95 px-6 py-3 text-base font-bold text-[#2b50b5] shadow-[0_4px_14px_rgba(30,58,138,0.08)] transition hover:bg-[#f0f5ff]"
                  >
                    <span>＜</span>
                    <span>ホームに戻る</span>
                  </Link>

                  <Link
                    href={data.nextHref}
                    className="flex flex-1 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#4e78e8] to-[#7ba1f7] px-6 py-3 text-base font-bold text-white shadow-[0_6px_18px_rgba(78,120,232,0.35)] transition hover:opacity-95"
                  >
                    <span>{data.nextLabel}</span>
                    <span>＞</span>
                  </Link>
                </div>
              ) : (
                <div className="flex w-full max-w-[360px] justify-center">
                  <Link
                    href="/"
                    className="flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#4e78e8] to-[#7ba1f7] px-8 py-3 text-base font-bold text-white shadow-[0_6px_18px_rgba(78,120,232,0.35)] transition hover:opacity-95"
                  >
                    <span>ホームに戻る</span>
                    <span>＞</span>
                  </Link>
                </div>
              )}

              <Link
                href={`/quest/${id}/story`}
                className="mt-4 flex w-full max-w-[680px] items-center justify-center gap-2 rounded-full border-2 border-[#7ba1f7] bg-white/95 px-6 py-3 text-base font-bold text-[#2b50b5] shadow-[0_4px_14px_rgba(30,58,138,0.08)] transition hover:bg-[#f0f5ff]"
              >
                <span>📖</span>
                <span>ストーリーをもう一度見る</span>
              </Link>
            </div>
          </div>
        </Layout>
      </div>
    </QuestProgressGuard>
  );
}

export default function ClearPage({ params }: Props) {
  return (
    <Suspense fallback={<LoadingScreen />}>
      <ClearContent params={params} />
    </Suspense>
  );
}
