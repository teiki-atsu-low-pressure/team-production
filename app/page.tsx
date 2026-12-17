"use client";

import React, {
  useState,
  useEffect,
  useRef,
  useSyncExternalStore,
} from "react";
import Link from "next/link";
import Image from "next/image";
import { useClerk } from "@clerk/nextjs";
import { Layout } from "@/components/Layout";

type CharacterId = "kai" | "ren" | "mina" | "aki";
type ExpressionType = "normal" | "smile";

interface DialogueLine {
  text: string;
  emotion?: string;
  expression?: ExpressionType;
}

interface CharacterData {
  id: CharacterId;
  name: string;
  role: string;
  description: string;
  accentColor: string;
  images: {
    normal: string;
    smile: string;
  };
  dialogues: {
    greeting: DialogueLine;
    clicks: DialogueLine[];
  };
}

const CHARACTER_ORDER: CharacterId[] = ["kai", "ren", "mina", "aki"];

const CHARACTERS: Record<CharacterId, CharacterData> = {
  kai: {
    id: "kai",
    name: "カイ",
    role: "GitHub・実践開発担当",
    description:
      "無愛想だが実力は確かな天才エンジニア。実践的なチーム開発のコツを導いてくれる。",
    accentColor: "#1E3A6E",
    images: {
      normal: "/images/kai/kai-home.png",
      smile: "/images/kai/kai-home1.png",
    },
    dialogues: {
      greeting: {
        text: "お、また来たのか。\n……まあ、悪くない。",
        emotion: "…",
        expression: "normal",
      },
      clicks: [
        {
          text: "……お前、前よりずっとコードの扱い方がマシになったな。",
          emotion: "♪",
          expression: "smile",
        },
        {
          text: "チーム開発は自分ひとりの作業じゃない。履歴を残す意識を持て。",
          emotion: "！",
          expression: "normal",
        },
        {
          text: "迷ってる暇があるなら、まずは練習用リポジトリで手を動かしてみろ。",
          emotion: "✦",
          expression: "normal",
        },
      ],
    },
  },
  ren: {
    id: "ren",
    name: "レン",
    role: "チーム開発担当",
    description:
      "冷静で頼れるベテラン。BranchやPull Requestの流れを丁寧に整理してくれる。",
    accentColor: "#3B7BF6",
    images: {
      normal: "/images/ren/ren-home.png",
      smile: "/images/ren/ren-home1.png",
    },
    dialogues: {
      greeting: {
        text: "おかえり。焦る必要はないよ。\n順番に整理して進めていこう。",
        emotion: "♪",
        expression: "smile",
      },
      clicks: [
        {
          text: "ブランチを切っておけば、失敗してもメインは安全だよ。",
          emotion: "✦",
          expression: "normal",
        },
        {
          text: "Pull Requestを出すときは、変更内容を簡潔に書くとチームが助かるね。",
          emotion: "！",
          expression: "normal",
        },
        {
          text: "分からないコマンドがあったら、右下の学習コンテンツを見てみよう。",
          emotion: "♪",
          expression: "smile",
        },
      ],
    },
  },
  mina: {
    id: "mina",
    name: "ミナ",
    role: "初心者仲間",
    description:
      "明るく前向きなムードメーカー。同じ初心者目線で一緒に悩みながら進んでくれる。",
    accentColor: "#EC4899",
    images: {
      normal: "/images/mina/mina-home00.png",
      smile: "/images/mina/mina-home01.png",
    },
    dialogues: {
      greeting: {
        text: "やっほー！待ってたよ！\n今日も一緒にがんばろうねっ！",
        emotion: "♪",
        expression: "smile",
      },
      clicks: [
        {
          text: "最初はみんな分からないことだらけだよ！少しずつ覚えよ〜！",
          emotion: "！",
          expression: "smile",
        },
        {
          text: "あ、エラーが出ても大丈夫！一緒に原因を探せば怖くないよっ！",
          emotion: "✦",
          expression: "normal",
        },
        {
          text: "クエストをクリアすると達成感すごいよね！次もいってみよう！",
          emotion: "♪",
          expression: "smile",
        },
      ],
    },
  },
  aki: {
    id: "aki",
    name: "アキ",
    role: "Gitの基本担当",
    description:
      "優しくて面倒見がいい先輩。CommitやPushなど基礎操作を分かりやすく教えてくれる。",
    accentColor: "#2563EB",
    images: {
      normal: "/images/aki/aki-home.png",
      smile: "/images/aki/aki-home1.png",
    },
    dialogues: {
      greeting: {
        text: "よっ！今日も来たんだね。\n基本から一緒にやっていこう！",
        emotion: "♪",
        expression: "smile",
      },
      clicks: [
        {
          text: "基本はちゃんと押さえるよ。それが一番の力になるからね！",
          emotion: "！",
          expression: "normal",
        },
        {
          text: "まずは git status で今の状態を確認するクセをつけると安心だよ。",
          emotion: "✦",
          expression: "normal",
        },
        {
          text: "こまめに Commit しておけば、いつでもその時点に戻れるんだ。",
          emotion: "♪",
          expression: "smile",
        },
      ],
    },
  },
};

const BG_IMAGE_PATH = "/images/home.jpg";
const STORAGE_KEY = "gitbuddy_favorite_character";
const FAVORITE_EVENT = "gitbuddy:favorite-change";
const PAUSE_CHARS = new Set(["、", "。", "…", "・", "\n", " ", "！", "？"]);

function subscribeFavorite(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(FAVORITE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(FAVORITE_EVENT, callback);
  };
}

function getFavoriteSnapshot(): CharacterId {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved && Object.prototype.hasOwnProperty.call(CHARACTERS, saved)) {
      return saved as CharacterId;
    }
  } catch {
    // localStorageが使えない場合はデフォルトを返す
  }
  return "kai";
}

function getFavoriteServerSnapshot(): CharacterId {
  return "kai";
}

function CharacterAvatar({
  src,
  name,
  accentColor,
}: {
  src: string;
  name: string;
  accentColor: string;
}) {
  const [hasError, setHasError] = useState(false);

  return (
    <div
      className="relative w-12 h-12 rounded-full overflow-hidden flex-shrink-0 border-2 bg-blue-50"
      style={{ borderColor: accentColor }}
    >
      {!hasError ? (
        <Image
          src={src}
          alt={name}
          fill
          sizes="48px"
          className="object-cover object-top"
          onError={() => setHasError(true)}
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center text-sm font-bold text-[#1E3A6E]">
          {name.slice(0, 1)}
        </div>
      )}
    </div>
  );
}

export default function HomePage() {
  const favoriteId = useSyncExternalStore(
    subscribeFavorite,
    getFavoriteSnapshot,
    getFavoriteServerSnapshot,
  );

  // お気に入りが変わると子コンポーネントを再生成し、会話状態を確実に初期化する。
  return <HomePageContent key={favoriteId} favoriteId={favoriteId} />;
}

function HomePageContent({ favoriteId }: { favoriteId: CharacterId }) {
  const { signOut } = useClerk();
  const currentCharacter = CHARACTERS[favoriteId];

  const [expression, setExpression] = useState<ExpressionType>(
    currentCharacter.dialogues.greeting.expression ?? "normal",
  );
  const [customDialogue, setCustomDialogue] = useState<DialogueLine | null>(
    null,
  );
  const [clickIndex, setClickIndex] = useState<number>(0);
  const [visibleChars, setVisibleChars] = useState<number>(0);
  const [tapMotionKey, setTapMotionKey] = useState<number>(0);
  const [isCharacterModalOpen, setIsCharacterModalOpen] =
    useState<boolean>(false);
  const [bgError, setBgError] = useState<boolean>(false);
  const [normalImgError, setNormalImgError] = useState<boolean>(false);
  const [smileImgError, setSmileImgError] = useState<boolean>(false);

  const stageRef = useRef<HTMLDivElement>(null);
  const stageRectRef = useRef<DOMRect | null>(null);
  const rafIdRef = useRef<number | null>(null);
  const modalRef = useRef<HTMLDivElement>(null);
  const modalOverlayRef = useRef<HTMLDivElement>(null);
  const characterListButtonRef = useRef<HTMLButtonElement>(null);

  const currentLine = customDialogue ?? currentCharacter.dialogues.greeting;
  const displayedText = currentLine.text.slice(0, visibleChars);
  const isSpeaking = visibleChars < currentLine.text.length;

  // 1. セリフの文字送り
  useEffect(() => {
    if (visibleChars >= currentLine.text.length) return;

    const currentChar = currentLine.text[visibleChars];
    const isPause = PAUSE_CHARS.has(currentChar);
    const delay = isPause ? 150 : 45;

    const stepTimer = setTimeout(() => {
      setVisibleChars((prev) => prev + 1);
    }, delay);

    return () => clearTimeout(stepTimer);
  }, [visibleChars, currentLine.text]);

  // 2. クリックして微笑んだあと、4.5秒後に通常顔へ戻す
  useEffect(() => {
    if (expression !== "smile" || customDialogue === null) return;

    const resetTimer = setTimeout(() => {
      setExpression("normal");
    }, 4500);

    return () => clearTimeout(resetTimer);
  }, [expression, clickIndex, customDialogue]);

  // 3. パララックス用rectのキャッシュ更新とrAFクリーンアップ
  useEffect(() => {
    const updateRect = () => {
      if (stageRef.current) {
        stageRectRef.current = stageRef.current.getBoundingClientRect();
      }
    };

    updateRect();
    window.addEventListener("resize", updateRect);

    return () => {
      window.removeEventListener("resize", updateRect);
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
      }
    };
  }, []);

  // マウスカーソル追従パララックス（requestAnimationFrameで最適化）
  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = stageRef.current;
    if (!el) return;

    const rect = stageRectRef.current ?? el.getBoundingClientRect();
    stageRectRef.current = rect;

    const clientX = e.clientX;
    const clientY = e.clientY;

    if (rafIdRef.current !== null) return;

    rafIdRef.current = requestAnimationFrame(() => {
      const nx = ((clientX - rect.left) / rect.width - 0.5) * 2;
      const ny = ((clientY - rect.top) / rect.height - 0.5) * 2;

      el.style.setProperty("--mx", nx.toFixed(3));
      el.style.setProperty("--my", ny.toFixed(3));
      rafIdRef.current = null;
    });
  };

  const handlePointerLeave = () => {
    const el = stageRef.current;
    if (!el) return;
    if (rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
    el.style.setProperty("--mx", "0");
    el.style.setProperty("--my", "0");
  };

  // モーダル内のフォーカストラップ・背景操作制御・Escapeキー対応
  useEffect(() => {
    if (!isCharacterModalOpen) return;

    const modal = modalRef.current;
    const overlay = modalOverlayRef.current;
    if (!modal || !overlay) return;

    const focusableSelector =
      'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

    const getFocusableElements = () =>
      Array.from(modal.querySelectorAll<HTMLElement>(focusableSelector)).filter(
        (element) =>
          element.getClientRects().length > 0 &&
          window.getComputedStyle(element).visibility !== "hidden" &&
          !element.closest("[inert]") &&
          element.getAttribute("aria-hidden") !== "true",
      );

    const previousInertStates: Array<{
      element: HTMLElement;
      wasInert: boolean;
    }> = [];
    let currentElement: HTMLElement = overlay;

    while (currentElement.parentElement) {
      const parent = currentElement.parentElement;

      Array.from(parent.children).forEach((sibling) => {
        if (sibling === currentElement || !(sibling instanceof HTMLElement)) {
          return;
        }

        previousInertStates.push({
          element: sibling,
          wasInert: sibling.inert,
        });
        sibling.inert = true;
      });

      if (parent === document.body) break;
      currentElement = parent;
    }

    const previousBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusableElements = getFocusableElements();
    (focusableElements[0] ?? modal).focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setIsCharacterModalOpen(false);
        return;
      }

      if (event.key !== "Tab") return;

      const elements = getFocusableElements();
      if (elements.length === 0) {
        event.preventDefault();
        modal.focus();
        return;
      }

      const first = elements[0];
      const last = elements[elements.length - 1];
      const activeElement = document.activeElement;

      if (!modal.contains(activeElement)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      } else if (event.shiftKey && activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousBodyOverflow;
      previousInertStates.forEach(({ element, wasInert }) => {
        element.inert = wasInert;
      });
      characterListButtonRef.current?.focus();
    };
  }, [isCharacterModalOpen]);

  // キャラクター・吹き出しクリック時のリアクション
  const handleCharacterClick = () => {
    if (isSpeaking) {
      setVisibleChars(currentLine.text.length);
      return;
    }

    const clicks = currentCharacter.dialogues.clicks;
    const nextLine = clicks[clickIndex % clicks.length];
    setCustomDialogue(nextLine);
    setVisibleChars(0);
    setClickIndex((prev) => prev + 1);
    setExpression(nextLine.expression ?? "normal");
    setTapMotionKey((prev) => prev + 1);
  };

  // お気に入りキャラクター変更処理
  const handleSelectFavorite = (id: CharacterId) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, id);
    } catch {
      // 保存できなくてもページ内では選択状態を維持する
    }

    window.dispatchEvent(new Event(FAVORITE_EVENT));
    setIsCharacterModalOpen(false);
  };

  return (
    <Layout>
      <style>{`
        @keyframes twstBreath {
          0%, 100% {
            transform: translateY(0px) scaleY(1) scaleX(1);
          }
          45% {
            transform: translateY(-8px) scaleY(1.012) scaleX(1.006);
          }
          55% {
            transform: translateY(-8px) scaleY(1.012) scaleX(1.006);
          }
        }

        @keyframes twstSway {
          0%, 100% {
            transform: rotate(0deg) translateX(0px);
          }
          30% {
            transform: rotate(1.4deg) translateX(8px);
          }
          70% {
            transform: rotate(-1.4deg) translateX(-8px);
          }
        }

        @keyframes twstTapReaction {
          0% {
            transform: scale(1) translateY(0px) rotate(0deg);
          }
          28% {
            transform: scale(1.035) translateY(8px) rotate(1.6deg);
          }
          65% {
            transform: scale(1.02) translateY(-6px) rotate(-0.6deg);
          }
          100% {
            transform: scale(1) translateY(0px) rotate(0deg);
          }
        }

        @keyframes twstTalkPulse {
          0%, 100% {
            transform: translateY(0px) rotate(0deg);
          }
          50% {
            transform: translateY(-4px) rotate(-0.5deg);
          }
        }

        @keyframes gitbuddyEmotionSoft {
          0% {
            opacity: 0;
            transform: translateY(6px) scale(0.85);
          }
          100% {
            opacity: 1;
            transform: translateY(0px) scale(1);
          }
        }

        .twst-sway-layer {
          transform-origin: bottom center;
          animation: twstSway 7.2s ease-in-out infinite;
        }

        .twst-breath-layer {
          transform-origin: bottom center;
          animation: twstBreath 4.4s ease-in-out infinite;
        }

        .twst-tap-layer {
          transform-origin: bottom center;
          animation: twstTapReaction 0.75s cubic-bezier(0.22, 1, 0.36, 1);
        }

        .twst-talk-layer {
          transform-origin: bottom center;
          animation: twstTalkPulse 0.55s ease-in-out infinite;
        }

        .gitbuddy-emotion {
          animation: gitbuddyEmotionSoft 0.45s ease-out forwards;
        }

        .twst-bottom-fade {
          -webkit-mask-image: linear-gradient(to bottom, black 86%, transparent 100%);
          mask-image: linear-gradient(to bottom, black 86%, transparent 100%);
        }

        @media (prefers-reduced-motion: reduce) {
          .twst-sway-layer,
          .twst-breath-layer,
          .twst-tap-layer,
          .twst-talk-layer,
          .gitbuddy-emotion {
            animation: none !important;
          }
        }
      `}</style>

      <div
        ref={stageRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        style={
          {
            "--mx": "0",
            "--my": "0",
          } as React.CSSProperties
        }
        className="relative w-full h-[calc(100dvh-64px)] min-h-[560px] overflow-hidden bg-gradient-to-br from-[#EBF3FF] via-[#D6E6FF] to-[#B8D4FF] select-none"
      >
        {/* レイヤー1：背景画像 */}
        <div
          style={{
            transform:
              "scale(1.06) translate(calc(var(--mx) * -16px), calc(var(--my) * -10px))",
            transition: "transform 0.3s ease-out",
          }}
          className="absolute inset-0 z-0 pointer-events-none"
        >
          {!bgError && (
            <Image
              src={BG_IMAGE_PATH}
              alt=""
              fill
              priority
              sizes="100vw"
              className="object-cover object-center"
              onError={() => setBgError(true)}
            />
          )}
          <div className="absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-[#1E3A6E]/40 to-transparent" />
        </div>

        {/* 右上：ログアウトボタン */}
        <button
          type="button"
          onClick={() => signOut({ redirectUrl: "/login" })}
          className="absolute top-4 right-4 md:top-6 md:right-8 z-40 flex items-center gap-2 px-4 py-2 rounded-full bg-[#1E3A6E]/60 hover:bg-[#1E3A6E]/85 backdrop-blur-md border border-white/60 text-white text-xs md:text-sm font-bold shadow-[0_4px_16px_rgba(30,58,110,0.2)] transition-all duration-200 hover:-translate-y-0.5 cursor-pointer"
          aria-label="ログアウト"
        >
          <svg
            className="w-4 h-4"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
            />
          </svg>
          <span>ログアウト</span>
        </button>

        {/* レイヤー2：キャラクター立ち絵 */}
        <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 md:-left-[2%] md:translate-x-0 lg:left-[1%] z-10 w-[92vw] max-w-[660px] h-[96%] max-h-[880px] pointer-events-none twst-bottom-fade">
          <div
            style={{
              transform:
                "translate(calc(var(--mx) * 18px), calc(var(--my) * 8px)) rotate(calc(var(--mx) * 1.5deg))",
              transformOrigin: "bottom center",
              transition: "transform 0.25s ease-out",
            }}
            className="relative w-full h-full"
          >
            <div className="relative w-full h-full twst-sway-layer">
              <div className="relative w-full h-full twst-breath-layer">
                <div
                  key={tapMotionKey}
                  className={`relative w-full h-full ${
                    tapMotionKey > 0 ? "twst-tap-layer" : ""
                  }`}
                >
                  <div
                    className={`relative w-full h-full ${
                      isSpeaking ? "twst-talk-layer" : ""
                    }`}
                  >
                    {/* 通常立ち絵（常にDOMに残してちらつきを防止） */}
                    {!normalImgError ? (
                      <Image
                        src={currentCharacter.images.normal}
                        alt={`${currentCharacter.name}の通常の立ち絵`}
                        fill
                        priority
                        sizes="(max-width: 768px) 92vw, 660px"
                        className={`object-contain object-bottom drop-shadow-[0_14px_30px_rgba(30,58,110,0.3)] transition-opacity duration-150 ${
                          expression === "normal" ? "opacity-100" : "opacity-0"
                        }`}
                        onError={() => setNormalImgError(true)}
                      />
                    ) : (
                      expression === "normal" && (
                        <div className="w-full h-full flex items-end justify-center pb-12">
                          <div className="px-6 py-4 rounded-2xl bg-white/85 backdrop-blur-md border border-white text-[#1E3A6E] text-sm font-bold shadow-lg text-center">
                            <p>
                              {currentCharacter.name} の通常立ち絵（準備中）
                            </p>
                            <p className="text-xs font-normal text-slate-500 mt-1">
                              {currentCharacter.images.normal}{" "}
                              を配置すると表示されます
                            </p>
                          </div>
                        </div>
                      )
                    )}

                    {/* 笑顔立ち絵（常にDOMに残してちらつきを防止） */}
                    {!smileImgError ? (
                      <Image
                        src={currentCharacter.images.smile}
                        alt={`${currentCharacter.name}の笑顔の立ち絵`}
                        fill
                        priority
                        sizes="(max-width: 768px) 92vw, 660px"
                        className={`object-contain object-bottom drop-shadow-[0_14px_30px_rgba(30,58,110,0.3)] transition-opacity duration-150 ${
                          expression === "smile" ? "opacity-100" : "opacity-0"
                        }`}
                        onError={() => setSmileImgError(true)}
                      />
                    ) : (
                      expression === "smile" && (
                        <div className="w-full h-full flex items-end justify-center pb-12">
                          <div className="px-6 py-4 rounded-2xl bg-white/85 backdrop-blur-md border border-white text-[#1E3A6E] text-sm font-bold shadow-lg text-center">
                            <p>
                              {currentCharacter.name} の笑顔の立ち絵（準備中）
                            </p>
                            <p className="text-xs font-normal text-slate-500 mt-1">
                              {currentCharacter.images.smile}{" "}
                              を配置すると表示されます
                            </p>
                          </div>
                        </div>
                      )
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* キャラクターの体部分だけをクリック対象にする透明ボタン */}
          <button
            type="button"
            onClick={handleCharacterClick}
            aria-label={`${currentCharacter.name}と会話する`}
            title="クリックして会話する"
            className="absolute inset-y-6 left-[18%] right-[22%] pointer-events-auto cursor-pointer focus:outline-none bg-transparent border-0 p-0"
          />
        </div>

        {/* レイヤー3：右側UI */}
        <div className="relative z-30 h-full max-w-[1440px] mx-auto flex flex-col justify-end md:justify-center items-center md:items-end px-6 pb-8 md:px-10 lg:px-14 pointer-events-none">
          <div className="w-full md:w-[56%] lg:w-[54%] max-w-[640px] flex flex-col gap-6 md:gap-8 md:mt-12 pointer-events-auto">
            {/* 会話欄 */}
            <button
              type="button"
              onClick={handleCharacterClick}
              aria-label={`${currentCharacter.name}のセリフを次へ進める`}
              className="relative self-center md:self-start w-full max-w-[420px] rounded-2xl bg-white/80 hover:bg-white/95 backdrop-blur-md border border-white shadow-[0_8px_32px_rgba(30,58,110,0.18)] p-5 pt-6 cursor-pointer transition-colors duration-300 text-left"
            >
              <div className="absolute -top-3.5 left-5 px-5 py-1 rounded-full bg-[#1E3A6E] text-white text-sm font-bold tracking-wider shadow-md">
                {currentCharacter.name}
              </div>

              {currentLine.emotion && (
                <div
                  key={`${currentLine.text}-${clickIndex}`}
                  aria-hidden="true"
                  className="gitbuddy-emotion absolute -top-4 right-5 w-8 h-8 rounded-full bg-[#3B7BF6] text-white text-sm font-bold flex items-center justify-center shadow-md border-2 border-white"
                >
                  {currentLine.emotion}
                </div>
              )}

              {/* スクリーンリーダー用に全文を通知（1文字ずつの読み上げを防止） */}
              <span className="sr-only" aria-live="polite">
                {currentCharacter.name}: {currentLine.text}
              </span>

              <p
                aria-hidden="true"
                className="text-[#1E3A6E] text-base md:text-[16px] font-medium leading-relaxed whitespace-pre-line pr-4 min-h-[3.2em]"
              >
                {displayedText}
              </p>

              <span
                aria-hidden="true"
                className="absolute bottom-3 right-4 text-[#3B7BF6] text-xs opacity-75"
              >
                ▼
              </span>
            </button>

            {/* 下部メニュー */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full">
              <Link
                href="/study"
                className="group flex items-center gap-3.5 px-5 py-4 rounded-full bg-[#1E3A6E]/65 hover:bg-[#3B7BF6]/85 backdrop-blur-md border border-white/70 shadow-[0_8px_28px_rgba(30,58,110,0.24)] transition-all duration-300 hover:-translate-y-0.5"
              >
                <div className="flex-shrink-0 w-11 h-11 rounded-2xl bg-white/15 flex items-center justify-center text-white group-hover:scale-105 transition-transform duration-300">
                  <svg
                    className="w-6 h-6"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2}
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
                    />
                  </svg>
                </div>
                <div className="text-left min-w-0">
                  <div className="text-white font-bold text-base lg:text-[17px] tracking-wide whitespace-nowrap">
                    学習コンテンツ
                  </div>
                  <div className="text-white/85 text-xs mt-0.5 whitespace-nowrap">
                    図鑑・豆知識
                  </div>
                </div>
              </Link>

              <button
                ref={characterListButtonRef}
                type="button"
                onClick={() => setIsCharacterModalOpen(true)}
                className="group flex items-center gap-3.5 px-5 py-4 rounded-full bg-[#1E3A6E]/65 hover:bg-[#3B7BF6]/85 backdrop-blur-md border border-white/70 shadow-[0_8px_28px_rgba(30,58,110,0.24)] transition-all duration-300 hover:-translate-y-0.5 text-left cursor-pointer"
              >
                <div className="flex-shrink-0 w-11 h-11 rounded-2xl bg-white/15 flex items-center justify-center text-white group-hover:scale-105 transition-transform duration-300">
                  <svg
                    className="w-6 h-6"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2}
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"
                    />
                  </svg>
                </div>
                <div className="min-w-0">
                  <div className="text-white font-bold text-base lg:text-[17px] tracking-wide whitespace-nowrap">
                    キャラクター一覧
                  </div>
                  <div className="text-white/85 text-xs mt-0.5 whitespace-nowrap">
                    仲間紹介・お気に入り
                  </div>
                </div>
              </button>
            </div>
          </div>
        </div>

        {/* キャラクター一覧・お気に入り設定モーダル */}
        {isCharacterModalOpen && (
          <div
            ref={modalOverlayRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="character-modal-title"
            onClick={() => setIsCharacterModalOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#1E3A6E]/60 backdrop-blur-sm p-4"
          >
            <div
              ref={modalRef}
              tabIndex={-1}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-3xl rounded-3xl bg-[#F5F8FF] border border-white shadow-2xl overflow-hidden outline-none"
            >
              <div className="flex items-center justify-between px-6 py-4 bg-white border-b border-blue-100">
                <div>
                  <h2
                    id="character-modal-title"
                    className="text-lg font-bold text-[#1E3A6E]"
                  >
                    キャラクター一覧
                  </h2>
                  <p className="text-xs text-slate-500">
                    ホーム画面に常駐するお気に入りのパートナーを選択できます
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="モーダルを閉じる"
                  onClick={() => setIsCharacterModalOpen(false)}
                  className="w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 font-bold cursor-pointer"
                >
                  ✕
                </button>
              </div>

              <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-4 max-h-[75vh] overflow-y-auto overscroll-contain">
                {CHARACTER_ORDER.map((id) => {
                  const char = CHARACTERS[id];
                  const isSelected = char.id === favoriteId;
                  return (
                    <div
                      key={char.id}
                      className={`rounded-2xl p-4 bg-white border-2 transition-all flex flex-col justify-between gap-3 ${
                        isSelected
                          ? "border-[#3B7BF6] shadow-md"
                          : "border-blue-100 hover:border-[#7FB3FF]"
                      }`}
                    >
                      <div>
                        <div className="flex items-center gap-3">
                          <CharacterAvatar
                            src={char.images.normal}
                            name={char.name}
                            accentColor={char.accentColor}
                          />

                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold text-base text-[#1E3A6E] truncate">
                                {char.name}
                              </span>
                              <span className="text-xs px-2.5 py-0.5 rounded-full bg-blue-50 text-[#3B7BF6] font-medium flex-shrink-0">
                                {char.role}
                              </span>
                            </div>
                          </div>
                        </div>

                        <p className="text-xs text-slate-600 leading-relaxed mt-3">
                          {char.description}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleSelectFavorite(char.id)}
                        className={`w-full py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                          isSelected
                            ? "bg-[#3B7BF6] text-white"
                            : "bg-blue-50 text-[#3B7BF6] hover:bg-[#3B7BF6] hover:text-white"
                        }`}
                      >
                        {isSelected
                          ? "★ ホームに設定中"
                          : "お気に入りに設定する"}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
