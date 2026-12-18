"use client";

import React, {
  Suspense,
  useState,
  useEffect,
  useCallback,
  useMemo,
  useSyncExternalStore,
} from "react";
import Image from "next/image";
import { useRouter, useParams, useSearchParams } from "next/navigation";
import { ChevronLeft, BookOpen } from "lucide-react";
import {
  getScenario,
  CharacterId,
  Expression,
  DialogueLine,
} from "@/lib/scenarios";
import { useAuth } from "@clerk/nextjs";
import { getUserStorageKey } from "@/lib/user-storage";
import QuestProgressGuard from "@/components/QuestProgressGuard";

function subscribeQuestProgress(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener("gitbuddy-storage-sync", onStoreChange);
  window.addEventListener("pageshow", onStoreChange);

  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener("gitbuddy-storage-sync", onStoreChange);
    window.removeEventListener("pageshow", onStoreChange);
  };
}

// キャラクター画像の元サイズ
const CHARACTER_IMAGE_SIZES = {
  aki: {
    normal: { width: 611, height: 635 },
    panic: { width: 612, height: 688 },
    smile: { width: 656, height: 680 },
  },
  kai: {
    normal: { width: 896, height: 1200 },
    panic: { width: 896, height: 1200 },
    smile: { width: 896, height: 1200 },
  },
  mina: {
    normal: { width: 702, height: 768 },
    panic: { width: 794, height: 768 },
    smile: { width: 687, height: 768 },
  },
  ren: {
    normal: { width: 896, height: 1200 },
    panic: { width: 896, height: 1200 },
    smile: { width: 896, height: 1200 },
  },
} satisfies Record<
  CharacterId,
  Record<Expression, { width: number; height: number }>
>;

const CHARACTER_META: Record<
  CharacterId,
  {
    name: string;
    heightClass: string;
    expressionScale?: Partial<Record<Expression, number>>;
  }
> = {
  ren: {
    name: "レン",
    heightClass: "h-[88%] md:h-[92%]",
    expressionScale: { normal: 1, smile: 1, panic: 1 },
  },
  kai: {
    name: "カイ",
    heightClass: "h-[88%] md:h-[92%]",
    expressionScale: { normal: 1, smile: 1, panic: 1 },
  },
  aki: {
    name: "アキ",
    heightClass: "h-[82%] md:h-[86%]",
    // ここだけ調整（まだ大きければ 0.92、小さすぎたら 0.97 など）
    expressionScale: { normal: 0.95, smile: 1, panic: 1 },
  },
  mina: {
    name: "ミナ",
    heightClass: "h-[78%] md:h-[82%]",
    expressionScale: { normal: 1, smile: 1, panic: 1 },
  },
};

// 立ち位置に応じて左右反転するかどうかを判定
function shouldFlipCharacter(
  charId: CharacterId,
  slot: "left" | "right",
): boolean {
  // kai は右にいるときだけ左右反転（左のときはそのまま）
  if (charId === "kai") {
    return slot === "right";
  }
  // aki / mina / ren は左にいるときだけ左右反転（右のときはそのまま）
  return slot === "left";
}

// 外側：Suspense で囲んでビルドエラーを防ぐ
export default function StoryPage() {
  return (
    <Suspense fallback={<div className="h-screen w-screen bg-slate-900" />}>
      <StoryParamWrapper />
    </Suspense>
  );
}

function StoryParamWrapper() {
  const params = useParams();
  const searchParams = useSearchParams();

  const storyId = Array.isArray(params?.id)
    ? params.id[0]
    : (params?.id ?? "1");
  const isEpilogue = searchParams?.get("phase") === "epilogue";

  return (
    <QuestProgressGuard
      questId={storyId}
      mode={isEpilogue ? "epilogue" : "story"}
    >
      <StoryContent
        key={`${storyId}-${isEpilogue ? "epilogue" : "intro"}`}
        storyId={storyId}
        isEpilogue={isEpilogue}
      />
    </QuestProgressGuard>
  );
}

// 内側：ストーリー本体の画面
function StoryContent({
  storyId,
  isEpilogue,
}: {
  storyId: string;
  isEpilogue: boolean;
}) {
  const router = useRouter();
  const { userId } = useAuth();

  const scenario = getScenario(storyId);
  const lines: DialogueLine[] = isEpilogue ? scenario.epilogue : scenario.lines;

  const [currentIndex, setCurrentIndex] = useState(0);
  const [isLogOpen, setIsLogOpen] = useState(false);

  const isCompleted = useSyncExternalStore(
    subscribeQuestProgress,
    () => {
      if (!userId) return false;

      try {
        const raw = window.localStorage.getItem(
          getUserStorageKey(userId, "gitbuddy_completed_quests"),
        );
        const parsed: unknown = raw ? JSON.parse(raw) : [];

        return Array.isArray(parsed) && parsed.map(String).includes(storyId);
      } catch {
        return false;
      }
    },
    () => false,
  );

  const currentLine = lines[currentIndex] ?? lines[0];
  const isLastLine = currentIndex === lines.length - 1;
  const isExplanation = Boolean(currentLine?.isExplanation);

  const stageDisplay = useMemo(() => {
    if (!currentLine) {
      return {
        mode: "duo" as const,
        chars: [],
      };
    }

    const pastLines = lines.slice(0, currentIndex + 1);

    const latestExpressions: Record<CharacterId, Expression> = {
      aki: "normal",
      ren: "normal",
      kai: "normal",
      mina: "normal",
    };
    pastLines.forEach((line) => {
      if (line.speakerId !== "all" && line.speakerId !== "none") {
        latestExpressions[line.speakerId] = line.expression ?? "normal";
      }
    });

    if (currentLine.speakerId === "all") {
      const allIds: CharacterId[] = ["ren", "aki", "mina", "kai"];
      return {
        mode: "all" as const,
        chars: allIds.map((id) => ({
          id,
          expression: latestExpressions[id],
        })),
      };
    }

    const uniqueSpeakers = Array.from(
      new Set(
        lines
          .map((l) => l.speakerId)
          .filter((id): id is CharacterId => id !== "all" && id !== "none"),
      ),
    );

    if (uniqueSpeakers.length === 1) {
      const onlyId = uniqueSpeakers[0];
      return {
        mode: "single" as const,
        chars: [{ id: onlyId, expression: latestExpressions[onlyId] }],
      };
    }

    // 2人表示(duo)：左右スロットを固定し、発言が一番古いキャラと入れ替える
    let left: CharacterId | null = null;
    let right: CharacterId | null = null;
    let leftLast = -1;
    let rightLast = -1;

    pastLines.forEach((line, idx) => {
      const sp = line.speakerId;
      if (sp === "all" || sp === "none") return;

      if (left === sp) {
        leftLast = idx;
      } else if (right === sp) {
        rightLast = idx;
      } else if (left === null) {
        left = sp;
        leftLast = idx;
      } else if (right === null) {
        right = sp;
        rightLast = idx;
      } else if (leftLast <= rightLast) {
        left = sp;
        leftLast = idx;
      } else {
        right = sp;
        rightLast = idx;
      }
    });

    for (const id of uniqueSpeakers) {
      if (left === null && id !== right) {
        left = id;
      } else if (right === null && id !== left) {
        right = id;
      }
    }

    const chars: { id: CharacterId; expression: Expression }[] = [];
    if (left) {
      chars.push({ id: left, expression: latestExpressions[left] });
    }
    if (right) {
      chars.push({ id: right, expression: latestExpressions[right] });
    }

    return {
      mode: "duo" as const,
      chars,
    };
  }, [lines, currentIndex, currentLine]);

  const handleNext = useCallback(() => {
    if (isLogOpen) return;

    if (!isLastLine) {
      setCurrentIndex((prev) => Math.min(prev + 1, lines.length - 1));
    } else {
      if (isEpilogue) {
        setCurrentIndex(0);
        setIsLogOpen(false);
        router.replace(`/quest/${storyId}`);
        return;
      }

      if (!userId) {
        window.alert("ログイン情報を確認できません。");
        return;
      }

      try {
        // クリア済みの場合は再プレイせず、クリア画面へ戻る
        const completedKey = getUserStorageKey(
          userId,
          "gitbuddy_completed_quests",
        );

        const completedRaw = window.localStorage.getItem(completedKey);
        const completedParsed: unknown = completedRaw
          ? JSON.parse(completedRaw)
          : [];

        if (!Array.isArray(completedParsed)) {
          throw new Error("クリア情報の形式が正しくありません。");
        }

        if (completedParsed.map(String).includes(storyId)) {
          setCurrentIndex(0);
          setIsLogOpen(false);
          router.replace(`/quest/${storyId}/clear`);
          return;
        }

        const storageKey = getUserStorageKey(userId, "gitbuddy_started_quests");

        const raw = window.localStorage.getItem(storageKey);
        const parsed = raw ? JSON.parse(raw) : [];
        const startedIds = Array.isArray(parsed) ? parsed.map(String) : [];

        const nextStarted = Array.from(new Set([...startedIds, storyId]));

        window.localStorage.setItem(storageKey, JSON.stringify(nextStarted));

        window.dispatchEvent(new Event("gitbuddy-storage-sync"));
      } catch (error) {
        console.error("クエスト開始情報の保存に失敗しました:", error);
        window.alert(
          "クエスト開始情報の保存に失敗しました。もう一度お試しください。",
        );
        return;
      }

      router.replace(`/quest/${storyId}/play`);
    }
  }, [
    isLogOpen,
    isLastLine,
    router,
    storyId,
    isEpilogue,
    userId,
    lines.length,
  ]);

  const handlePrev = useCallback(() => {
    if (isLogOpen) return;
    if (currentIndex > 0) {
      setCurrentIndex((prev) => prev - 1);
    } else {
      router.push(`/quest/${storyId}`);
    }
  }, [isLogOpen, currentIndex, router, storyId]);

  useEffect(() => {
    if (!currentLine) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " " || e.key === "ArrowRight") {
        e.preventDefault();
        handleNext();
      } else if (e.key === "ArrowLeft" || e.key === "Backspace") {
        e.preventDefault();
        handlePrev();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleNext, handlePrev, currentLine]);

  if (!currentLine) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-slate-900 text-white">
        <p>ストーリーデータがありません。</p>
        <button
          type="button"
          onClick={() => router.push(`/quest/${storyId}`)}
          className="rounded-lg bg-blue-600 px-6 py-2 font-bold"
        >
          クエスト一覧へ戻る
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden select-none bg-slate-900 font-sans">
      {/* ===== 1. 共通ヘッダー ===== */}
      <header className="h-16 bg-white/95 backdrop-blur-sm border-b border-slate-200 px-6 flex items-center justify-between z-30 shrink-0 shadow-sm">
        <div className="flex items-center gap-3">
          <Image
            src="/images/main_icon.png"
            alt="GitBuddy Logo"
            width={44}
            height={44}
            className="w-11 h-11 rounded-xl object-cover shadow-sm border border-slate-100"
          />
          <div>
            <h1 className="text-xl font-extrabold text-slate-800 leading-tight tracking-tight">
              GitBuddy
            </h1>
            <p className="text-[11px] text-slate-500 font-medium">
              GitHubでつながる、みんなの学習冒険
            </p>
          </div>
        </div>
      </header>

      {/* ===== 2. ゲームメインステージ ===== */}
      <main
        onClick={handleNext}
        className="relative flex-1 w-full h-full overflow-hidden cursor-pointer"
      >
        <Image
          src="/images/default.jpg"
          alt="背景"
          fill
          sizes="100vw"
          className="object-cover object-center pointer-events-none"
        />

        {/* 上部コントロールバー */}
        <div
          onClick={(e) => e.stopPropagation()}
          className="relative z-20 flex items-center justify-between px-6 pt-5"
        >
          <div className="bg-gradient-to-r from-blue-600/80 to-indigo-500/70 backdrop-blur-md text-white font-bold text-sm md:text-base px-6 py-2 rounded-full shadow-md border border-white/30">
            {scenario.chapterTitle}
            {isEpilogue ? "（クリア後）" : ""}（{currentIndex + 1} /{" "}
            {lines.length}）
          </div>

          <button
            onClick={handlePrev}
            className="flex items-center gap-1 bg-blue-600/80 hover:bg-blue-600 backdrop-blur-md text-white text-sm font-bold px-4 py-2 rounded-full shadow-md border border-white/30 transition"
          >
            <ChevronLeft className="w-4 h-4" />
            もどる
          </button>
        </div>

        {/* ===== 3. キャラクター立ち絵レイヤー ===== */}
        <div className="absolute inset-0 flex items-end justify-center pointer-events-none z-10 px-4 md:px-16">
          <div
            className={`relative w-full max-w-6xl h-full flex items-end ${
              stageDisplay.mode === "single"
                ? "justify-center"
                : stageDisplay.mode === "all"
                  ? "justify-around"
                  : "justify-between md:px-10"
            }`}
          >
            {stageDisplay.chars.map((char, index) => {
              const meta = CHARACTER_META[char.id];
              const isSpeaking =
                currentLine.speakerId === char.id ||
                currentLine.speakerId === "all";

              const isFlipped =
                stageDisplay.mode === "duo"
                  ? shouldFlipCharacter(char.id, index === 0 ? "left" : "right")
                  : stageDisplay.mode === "all"
                    ? shouldFlipCharacter(char.id, index < 2 ? "left" : "right")
                    : false;

              const exprScale = meta.expressionScale?.[char.expression] ?? 1;
              const scale = (isSpeaking ? 1.02 : 1) * exprScale;
              const scaleX = isFlipped ? -scale : scale;
              const imageSize = CHARACTER_IMAGE_SIZES[char.id][char.expression];

              return (
                <Image
                  key={char.id}
                  src={`/images/${char.id}/${char.expression}.png`}
                  alt={meta.name}
                  width={imageSize.width}
                  height={imageSize.height}
                  unoptimized
                  style={{
                    transform: `scale(${scaleX}, ${scale})`,
                    transformOrigin: "bottom center",
                  }}
                  className={`${
                    stageDisplay.mode === "all"
                      ? "h-[72%] md:h-[78%]"
                      : meta.heightClass
                  } w-auto object-contain object-bottom transition-all duration-300 ${
                    isSpeaking ? "brightness-100 z-10" : "brightness-75 z-0"
                  }`}
                />
              );
            })}
          </div>
        </div>

        {/* ===== 4. SF風メッセージウィンドウ ===== */}
        <div className="absolute bottom-5 inset-x-0 z-20 px-4 md:px-12 flex justify-center">
          <div className="relative w-full max-w-5xl">
            <div className="flex items-end justify-between px-4 -mb-[2px] relative z-10">
              <div className="flex items-center gap-2">
                <div
                  className={`border-2 rounded-t-xl rounded-br-xl px-8 py-1.5 transition-colors duration-300 ${
                    isExplanation
                      ? "bg-amber-950/95 border-amber-400 shadow-[0_0_14px_rgba(251,191,36,0.7)]"
                      : "bg-slate-900/90 border-cyan-400 shadow-[0_0_12px_rgba(34,211,238,0.6)]"
                  }`}
                >
                  <span className="text-white font-bold text-base md:text-lg tracking-wider">
                    {currentLine.speaker}
                  </span>
                </div>

                {isExplanation && (
                  <div className="flex items-center gap-1.5 bg-amber-500 text-slate-950 font-extrabold text-xs px-3.5 py-1 rounded-full shadow-md mb-1">
                    <BookOpen className="w-3.5 h-3.5" />
                    解説パート
                  </div>
                )}
              </div>

              <div
                onClick={(e) => e.stopPropagation()}
                className="flex items-center gap-2 mb-2"
              >
                <button
                  onClick={() => setIsLogOpen(true)}
                  className={`text-xs font-bold px-4 py-1 rounded-full border transition ${
                    isExplanation
                      ? "bg-amber-950/90 hover:bg-amber-900 text-amber-100 border-amber-400/70"
                      : "bg-slate-900/80 hover:bg-slate-800 text-cyan-100 border-cyan-400/60"
                  }`}
                >
                  ログ
                </button>
              </div>
            </div>

            <div
              className={`relative backdrop-blur-md border-2 rounded-2xl px-8 py-6 min-h-[145px] md:min-h-[160px] flex flex-col justify-between transition-colors duration-300 ${
                isExplanation
                  ? "bg-gradient-to-b from-amber-950/90 to-slate-900/95 border-amber-400 shadow-[0_0_24px_rgba(251,191,36,0.5),inset_0_0_20px_rgba(251,191,36,0.2)]"
                  : "bg-gradient-to-b from-slate-900/85 to-blue-950/90 border-cyan-400 shadow-[0_0_20px_rgba(34,211,238,0.45),inset_0_0_20px_rgba(34,211,238,0.2)]"
              }`}
            >
              <p className="text-white text-lg md:text-xl font-bold leading-relaxed whitespace-pre-line tracking-wide drop-shadow">
                {currentLine.text}
              </p>

              <div
                className={`flex items-center justify-end gap-2 ${
                  isExplanation ? "text-amber-300" : "text-cyan-300"
                }`}
              >
                {isLastLine && !isEpilogue ? (
                  <span className="bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-extrabold text-sm px-5 py-1.5 rounded-full shadow-lg transition">
                    {isCompleted
                      ? "クリア画面へ戻る"
                      : scenario.questButtonLabel}{" "}
                    ▶
                  </span>
                ) : (
                  <div className="flex items-center gap-2 animate-pulse">
                    <span className="text-xs opacity-80 mr-1">
                      Enter / クリックで次へ
                    </span>
                    <span className="text-sm">▶</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* ===== 5. 会話ログモーダル ===== */}
        {isLogOpen && (
          <div
            onClick={(e) => {
              e.stopPropagation();
              setIsLogOpen(false);
            }}
            className="absolute inset-0 z-40 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-6"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-slate-900 border-2 border-cyan-400 rounded-2xl max-w-2xl w-full max-h-[75vh] flex flex-col overflow-hidden shadow-2xl"
            >
              <div className="px-6 py-4 border-b border-cyan-400/30 flex justify-between items-center">
                <h2 className="text-cyan-300 font-bold text-lg">会話ログ</h2>
                <button
                  onClick={() => setIsLogOpen(false)}
                  className="text-slate-300 hover:text-white text-sm font-bold px-3 py-1 rounded bg-slate-800"
                >
                  閉じる
                </button>
              </div>
              <div className="p-6 overflow-y-auto space-y-4">
                {lines.slice(0, currentIndex + 1).map((line) => (
                  <div
                    key={line.id}
                    className={`border-b pb-3 ${
                      line.isExplanation
                        ? "border-amber-500/30 bg-amber-950/20 p-3 rounded-lg"
                        : "border-slate-800"
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <span
                        className={`font-bold text-sm ${
                          line.isExplanation
                            ? "text-amber-400"
                            : "text-cyan-400"
                        }`}
                      >
                        {line.speaker}
                      </span>
                      {line.isExplanation && (
                        <span className="text-[10px] bg-amber-500 text-slate-950 font-bold px-2 py-0.5 rounded">
                          解説
                        </span>
                      )}
                    </div>
                    <div className="text-white text-sm whitespace-pre-line">
                      {line.text}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
