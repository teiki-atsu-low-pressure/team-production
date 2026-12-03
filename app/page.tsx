"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Layout } from "@/components/Layout";
import {
  getCompletedQuestIds,
  calculateProgress,
  getChapterStatus,
} from "../lib/progress";

type IconProps = { className?: string };

const MEMO_STORAGE_KEY = "gitbuddy_daily_memo";
const GITHUB_LINK_STORAGE_KEY = "gitbuddy_github_linked";

/**
 * 画面内で使用するインラインSVGアイコン集（外部ライブラリ不要）
 */
const Icons = {
  TrendingUp: ({ className = "w-5 h-5" }: IconProps) => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <polyline points="22 7 13.5 15.5 8.5 10.5 2 17" />
      <polyline points="16 7 22 7 22 13" />
    </svg>
  ),
  LinkChain: ({ className = "w-5 h-5" }: IconProps) => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
    </svg>
  ),
  GitHub: ({ className = "w-4 h-4" }: IconProps) => (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z"
      />
    </svg>
  ),
  Settings: ({ className = "w-5 h-5" }: IconProps) => (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
    </svg>
  ),
  Pencil: ({ className = "w-5 h-5" }: IconProps) => (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path d="M21.731 2.269a2.625 2.625 0 0 0-3.712 0l-1.157 1.157 3.712 3.712 1.157-1.157a2.625 2.625 0 0 0 0-3.712ZM19.513 8.199l-3.712-3.712-12.15 12.15a5.25 5.25 0 0 0-1.32 2.214l-.8 2.685a.75.75 0 0 0 .933.933l2.685-.8a5.25 5.25 0 0 0 2.214-1.32L19.513 8.2Z" />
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
};

export default function HomePage() {
  // localStorage から読み込む完了済みクエストID一覧（"1"〜"9"）
  const [completedIds, setCompletedIds] = useState<string[]>([]);

  // GitHub連携状態（localStorage と連動）
  const [isGitHubLinked, setIsGitHubLinked] = useState(false);

  // 今日の学習メモ（localStorage に保存して保持）
  const [memoLine1, setMemoLine1] = useState("一歩ずつで大丈夫。");
  const [memoLine2, setMemoLine2] = useState("一緒に頑張ろう！");
  const [isEditingMemo, setIsEditingMemo] = useState(false);

  // 初回マウント時に localStorage から進捗・メモ・GitHub連携状態を読み込む
  useEffect(() => {
    setCompletedIds(getCompletedQuestIds());

    try {
      const savedMemo = window.localStorage.getItem(MEMO_STORAGE_KEY);
      if (savedMemo) {
        const parsed = JSON.parse(savedMemo) as {
          line1?: string;
          line2?: string;
        };
        if (parsed.line1 !== undefined) setMemoLine1(parsed.line1);
        if (parsed.line2 !== undefined) setMemoLine2(parsed.line2);
      }

      const linked = window.localStorage.getItem(GITHUB_LINK_STORAGE_KEY);
      if (linked === "true") {
        setIsGitHubLinked(true);
      }
    } catch {
      // 読み込み失敗時はデフォルト値を使用
    }
  }, []);

  // メモ編集完了時に localStorage へ保存
  const handleSaveMemo = () => {
    setIsEditingMemo(false);
    window.localStorage.setItem(
      MEMO_STORAGE_KEY,
      JSON.stringify({ line1: memoLine1, line2: memoLine2 })
    );
  };

  // 全9章の進捗率と、進捗に応じた表示ステータスを取得
  const { total, completedCount, percent, nextQuest } =
    calculateProgress(completedIds);
  const chapterStatus = getChapterStatus(completedIds);

  const radius = 46;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (percent / 100) * circumference;

  return (
    <Layout>
      <div className="max-w-[1200px] mx-auto space-y-5 text-[#1e3a8a]">
        {/* ヒーローバナー */}
        <section className="relative h-[285px] rounded-[24px] overflow-hidden border border-white/90 shadow-[0_6px_24px_rgba(30,58,138,0.07)] bg-gradient-to-r from-[#dfeafd] via-[#ebf2fe] to-[#d5e4fc] group">
          <Image
            src="/images/gitbuddy-characters.jpg"
            alt="4人の仲間キャラクターイラスト"
            fill
            priority
            className="object-cover object-[78%_22%] pointer-events-none transition-transform duration-700 group-hover:scale-[1.02]"
          />
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                "linear-gradient(90deg, #e1ebfd 0%, #e4edfd 26%, rgba(228,237,253,0.75) 38%, rgba(228,237,253,0) 56%)",
            }}
          />

          <div className="relative z-10 h-full flex flex-col justify-center pl-11 pr-6 max-w-md -rotate-[4deg]">
            <h2 className="text-[40px] font-black text-[#2a50a3] leading-[1.24] tracking-tight drop-shadow-[0_2px_10px_rgba(255,255,255,0.95)] mb-4">
              さあ、
              <br />
              はじめようー！
            </h2>
            <p className="text-[18px] font-extrabold text-[#30549e] leading-[1.6] pl-4 drop-shadow-[0_1px_6px_rgba(255,255,255,0.95)]">
              GitHubで広がる、
              <br />
              新しい学びの世界
            </p>
          </div>
        </section>

        {/* ダッシュボード4枚カードグリッド（2x2構成） */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* 左上：現在の進捗カード（全9章の完了数・達成率と連動） */}
          <section className="lg:col-span-6 bg-white/92 backdrop-blur-md rounded-[22px] border border-white shadow-[0_4px_20px_rgba(30,58,138,0.05)] hover:shadow-[0_8px_28px_rgba(30,58,138,0.09)] transition-shadow duration-300 px-6 py-5 flex flex-col justify-between">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Icons.TrendingUp className="w-5 h-5 text-[#2d54a8]" />
                <h3 className="text-[18px] font-black text-[#1e3a8a]">
                  現在の進捗
                </h3>
              </div>
              <span className="text-[13.5px] font-extrabold text-[#3b76f6]">
                全{total}章中 {completedCount}章クリア！
              </span>
            </div>

            <div className="flex items-center gap-6 my-1">
              {/* 円形プログレスバー */}
              <div className="relative w-[114px] h-[114px] shrink-0 flex items-center justify-center">
                <svg
                  className="w-full h-full -rotate-90"
                  viewBox="0 0 114 114"
                >
                  <circle
                    cx="57"
                    cy="57"
                    r={radius}
                    stroke="#dce5f6"
                    strokeWidth="11"
                    fill="transparent"
                  />
                  <circle
                    cx="57"
                    cy="57"
                    r={radius}
                    stroke={
                      chapterStatus.isAllCleared ? "#10b981" : "#5b95fa"
                    }
                    strokeWidth="11"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                    strokeLinecap="round"
                    fill="transparent"
                    className="transition-all duration-700 ease-out"
                  />
                </svg>
                <span
                  className={`absolute text-[28px] font-black tracking-tight ${
                    chapterStatus.isAllCleared
                      ? "text-emerald-600"
                      : "text-[#2c53a8]"
                  }`}
                >
                  {percent}%
                </span>
              </div>

              {/* 次に挑戦する章の案内＆つづきからボタン */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-0.5">
                  <span className="text-[13.5px] font-bold text-[#3b5998]">
                    {nextQuest.chapter}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-md text-[11px] font-extrabold ${chapterStatus.badgeStyle}`}
                  >
                    {chapterStatus.badgeText}
                  </span>
                </div>
                <div className="text-[19px] font-black text-[#1e3a8a] leading-snug truncate">
                  {chapterStatus.headingText}
                </div>
                <p className="text-[12.5px] font-bold text-[#4a649d] mt-1 mb-3.5 truncate">
                  {chapterStatus.subText}
                </p>
                <div className="flex justify-end">
                  <Link
                    href={chapterStatus.targetHref}
                    className={`px-6 py-2.5 rounded-full text-white font-extrabold text-[14.5px] flex items-center gap-1 transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.97] group ${
                      chapterStatus.isAllCleared
                        ? "bg-gradient-to-b from-emerald-500 to-emerald-600 shadow-[0_4px_14px_rgba(16,185,129,0.35)]"
                        : "bg-gradient-to-b from-[#669efa] to-[#427ef0] hover:from-[#5491f7] hover:to-[#336fe0] shadow-[0_4px_14px_rgba(66,126,240,0.38)]"
                    }`}
                  >
                    <span>{chapterStatus.buttonText}</span>
                    <Icons.ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                  </Link>
                </div>
              </div>
            </div>
          </section>

          {/* 右上：GitHub連携カード（ダークネイビー＆パステルブルー調和デザイン） */}
          <section className="lg:col-span-6 bg-white/92 backdrop-blur-md rounded-[22px] border border-white shadow-[0_4px_20px_rgba(30,58,138,0.05)] hover:shadow-[0_8px_28px_rgba(30,58,138,0.09)] transition-shadow duration-300 px-6 py-5 flex flex-col justify-between">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Icons.LinkChain className="w-5 h-5 text-[#2d54a8]" />
                <h3 className="text-[18px] font-black text-[#1e3a8a]">
                  GitHub連携
                </h3>
              </div>
              <span
                className={`px-3 py-0.5 rounded-md text-[12px] font-extrabold ${
                  isGitHubLinked
                    ? "bg-emerald-100 text-emerald-700"
                    : "bg-[#e3ecfc] text-[#4364a8]"
                }`}
              >
                {isGitHubLinked ? "連携済み" : "未連携"}
              </span>
            </div>

            <div className="my-1">
              <div className="text-[19px] font-black text-[#1e3a8a] leading-snug">
                アカウントを連携すると
              </div>
              <p className="text-[13.5px] font-bold text-[#4a649d] mt-1.5 leading-relaxed">
                学習進捗やコミット履歴を自動で記録できます。
              </p>
            </div>

            <div className="flex justify-end mt-3">
              <Link
                href="/login"
                className="px-6 py-2.5 rounded-full bg-[#1e293b] hover:bg-[#0f172a] hover:-translate-y-0.5 active:scale-[0.97] text-white font-extrabold text-[14.5px] shadow-[0_4px_14px_rgba(15,23,42,0.25)] flex items-center gap-2 transition-all duration-200 group"
              >
                <Icons.GitHub className="w-4 h-4 text-white" />
                <span>連携ページへ</span>
                <Icons.ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </div>
          </section>

          {/* 左下：今日の学習メモカード */}
          <section className="lg:col-span-6 bg-white/92 backdrop-blur-md rounded-[22px] border border-white shadow-[0_4px_20px_rgba(30,58,138,0.05)] hover:shadow-[0_8px_28px_rgba(30,58,138,0.09)] transition-shadow duration-300 px-6 py-5 flex flex-col justify-between">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Icons.Pencil className="w-5 h-5 text-[#2d54a8]" />
                <h3 className="text-[18px] font-black text-[#1e3a8a]">
                  今日の学習メモ
                </h3>
              </div>
              <button
                type="button"
                onClick={() =>
                  isEditingMemo ? handleSaveMemo() : setIsEditingMemo(true)
                }
                className="text-[12.5px] font-bold text-[#3b76f6] hover:underline cursor-pointer"
              >
                {isEditingMemo ? "保存する" : "編集"}
              </button>
            </div>

            <div className="relative flex-1 min-h-[96px] rounded-2xl bg-gradient-to-r from-[#f8faff] via-[#f2f6ff] to-[#eef3fe] border border-blue-100/90 px-6 py-3 flex items-center justify-center overflow-hidden">
              {isEditingMemo ? (
                <div className="relative z-10 flex flex-col gap-1.5 w-full max-w-[300px] pr-14">
                  <input
                    type="text"
                    value={memoLine1}
                    onChange={(e) => setMemoLine1(e.target.value)}
                    maxLength={25}
                    className="bg-white border border-blue-300 rounded-lg px-3 py-1 text-[14px] font-extrabold text-[#1e3a8a] focus:outline-none focus:ring-2 focus:ring-[#528ef8]"
                  />
                  <input
                    type="text"
                    value={memoLine2}
                    onChange={(e) => setMemoLine2(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") handleSaveMemo();
                    }}
                    maxLength={25}
                    className="bg-white border border-blue-300 rounded-lg px-3 py-1 text-[14px] font-extrabold text-[#1e3a8a] focus:outline-none focus:ring-2 focus:ring-[#528ef8]"
                  />
                </div>
              ) : (
                <p
                  onClick={() => setIsEditingMemo(true)}
                  title="クリックしてメモを編集"
                  className="relative z-10 text-[18px] font-extrabold text-[#3c60ad] tracking-wider leading-[1.6] text-center -rotate-1 cursor-pointer hover:text-[#234592] transition-colors pr-12"
                >
                  {memoLine1}
                  <br />
                  <span className="inline-block pl-12">{memoLine2}</span>
                </p>
              )}

              {/* 右下の猫キャラクター線画イラスト */}
              <svg
                viewBox="0 0 96 68"
                className="w-24 h-16 absolute right-4 bottom-0 text-[#496bb5] pointer-events-none"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path
                  d="M16 67 C16 49, 20 39, 23 32 L21 13 L36 24 C42 22, 50 22, 56 24 L71 13 L69 32 C72 39, 76 49, 76 67"
                  fill="#ffffff"
                />
                <circle
                  cx="35"
                  cy="41"
                  r="2.2"
                  fill="currentColor"
                  stroke="none"
                />
                <circle
                  cx="57"
                  cy="41"
                  r="2.2"
                  fill="currentColor"
                  stroke="none"
                />
                <path d="M41 45 Q43.5 49 46 45 Q48.5 49 51 45" />
                <line x1="78" y1="22" x2="86" y2="15" strokeWidth="2.2" />
                <line x1="81" y1="31" x2="90" y2="30" strokeWidth="2.2" />
              </svg>
            </div>
          </section>

          {/* 右下：学習サポートカード（用語集・全9章クエスト一覧への入口） */}
          <section className="lg:col-span-6 bg-white/92 backdrop-blur-md rounded-[22px] border border-white shadow-[0_4px_20px_rgba(30,58,138,0.05)] hover:shadow-[0_8px_28px_rgba(30,58,138,0.09)] transition-shadow duration-300 px-6 py-5 flex flex-col justify-between">
            <div className="flex items-center gap-2 mb-3">
              <Icons.Settings className="w-5 h-5 text-[#2d54a8]" />
              <h3 className="text-[18px] font-black text-[#1e3a8a]">
                学習サポート
              </h3>
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-[#f5f8ff] border border-blue-100/90">
                <span className="text-[14.5px] font-extrabold text-[#1e3a8a]">
                  Git用語集で調べる
                </span>
                <Link
                  href="/study"
                  className="px-4 py-1.5 rounded-full bg-white hover:bg-[#e6effd] border border-blue-200 text-[#264b9e] font-extrabold text-[13px] flex items-center gap-1 shadow-2xs transition"
                >
                  <span>用語集へ</span>
                  <Icons.ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-[#f5f8ff] border border-blue-100/90">
                <span className="text-[14.5px] font-extrabold text-[#1e3a8a]">
                  全9章の進捗を見る
                </span>
                <Link
                  href="/quest/1"
                  className="px-4 py-1.5 rounded-full bg-white hover:bg-[#e6effd] border border-blue-200 text-[#264b9e] font-extrabold text-[13px] flex items-center gap-1 shadow-2xs transition"
                >
                  <span>クエスト一覧へ</span>
                  <Icons.ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </section>
        </div>
      </div>
    </Layout>
  );
}