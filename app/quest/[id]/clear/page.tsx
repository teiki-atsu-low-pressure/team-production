import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { QuestAccess } from "@/app/quest/quest-access";

type ClearData = {
  badgeTitle: string;
  heading: string;
  message: string;
  nextHref: string;
  nextLabel: string;
  imageUrl: string;
};

// 章ごとのクリア画面の内容
//1章のクリア画面
const CLEAR_DATA: Record<string, ClearData> = {
  "1": {
    badgeTitle: "第1章 GitHubをはじめよう",
    heading: "第1章をクリアしました！",
    message: "GitHubの基本操作を学び、実際に使ってみることができました！",
    nextHref: "/quest/2",
    nextLabel: "次の章へ",
    imageUrl: "/images/top.png",
  },
  //2章のクリア画面
  "2": {
    // 2章クリア画面
    badgeTitle: "第2章 はじめてのGit",
    heading: "第2章をクリアしました！",
    message: "Gitの基本コマンドを学び、履歴を記録・共有することができました！",
    nextHref: "/quest/3",
    nextLabel: "次の章へ",
    imageUrl: "/images/top.png",
  },
  //3章のクリア画面
  "3": {
    // 3章クリア画面
    badgeTitle: "第3章 ブランチとプルリクエスト",
    heading: "第3章をクリアしました！",
    message: "ブランチを使ったチーム開発の流れをマスターしました！",
    nextHref: "/",
    nextLabel: "次の章へ",
    imageUrl: "/images/top.png",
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
    <QuestAccess>
      <div className="relative flex min-h-screen flex-col bg-gradient-to-b from-[#dce8fc] via-[#eef4ff] to-[#e4edfc] font-sans text-[#1e3a8a]">
        <div
          style={{ backgroundImage: `url('${data.imageUrl}')` }}
          className="relative w-full bg-cover bg-top bg-no-repeat pt-8 pb-6 md:pt-10 md:pb-8"
        >
          {/* 下端だけが背景色と自然に馴染むようにうっすらグラデーション */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-[#eef4ff] to-transparent" />

          <div className="relative mx-auto flex w-full max-w-[920px] flex-col items-center px-4 text-center md:px-6">
            <h1 className="mb-2.5 text-3xl font-extrabold tracking-wider text-[#3b66d4] drop-shadow-[0_2px_10px_rgba(255,255,255,0.95)] md:text-5xl">
              ✨ チャプタークリア！ ✨
            </h1>

            <div className="inline-block rounded-full border border-white/95 bg-white/85 px-7 py-1.5 text-sm font-bold text-[#23439c] shadow-[0_2px_10px_rgba(30,58,138,0.08)] md:text-base">
              {data.badgeTitle}
            </div>

            <div className="h-[220px] md:h-[300px]" />

            {/* クリアメッセージカード */}
            <section className="w-full rounded-[22px] border border-white/95 bg-white/90 px-6 py-6 shadow-[0_10px_30px_rgba(30,58,138,0.1)] backdrop-blur-md md:px-10">
              <h2 className="mb-1.5 flex items-center justify-center gap-2.5 text-xl font-extrabold text-[#1e3a8a] md:text-2xl">
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#5c85ee] text-sm font-bold text-white shadow-sm">
                  ✓
                </span>
                {data.heading}
              </h2>
              <p className="text-sm font-medium text-[#4a65a8] md:text-[15px]">
                {data.message}
              </p>
            </section>
          </div>
        </div>

        {/* 下部エリア（ホームに戻る / 次の章へボタン） */}
        <main className="mx-auto flex w-full max-w-[920px] flex-1 flex-col items-center justify-center px-4 pt-5 pb-8 md:px-6">
          <div className="flex w-full max-w-[680px] flex-col gap-3 sm:flex-row sm:gap-5">
            <Link
              href="/"
              className="flex flex-1 items-center justify-center gap-2 rounded-full border-2 border-[#7ba1f7] bg-white/95 px-6 py-3.5 text-base font-bold text-[#2b50b5] shadow-[0_4px_14px_rgba(30,58,138,0.08)] transition hover:bg-[#f0f5ff]"
            >
              <span>＜</span>
              <span>ホームに戻る</span>
            </Link>

            <Link
              href={data.nextHref}
              className="flex flex-1 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#4e78e8] to-[#7ba1f7] px-6 py-3.5 text-base font-bold text-white shadow-[0_6px_18px_rgba(78,120,232,0.35)] transition hover:opacity-95"
            >
              <span>{data.nextLabel}</span>
              <span>＞</span>
            </Link>
          </div>
        </main>
      </div>
    </QuestAccess>
  );
}

export default function ClearPage({ params }: Props) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#eef4ff]" />}>
      <ClearContent params={params} />
    </Suspense>
  );
}
