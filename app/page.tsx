"use client";

import React, { useState, useEffect, useRef, useSyncExternalStore } from "react";
import Link from "next/link";
import Image from "next/image";
import { Layout } from "@/components/Layout";

// キャラクターの型定義
type CharacterId = "ren" | "mina" | "aki" | "kai";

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
    greeting: string;
    clicks: string[];
  };
}

const CHARACTERS: Record<CharacterId, CharacterData> = {
  ren: {
    id: "ren",
    name: "レン",
    role: "チーム開発担当",
    description:
      "冷静で頼れるベテラン。BranchやPull Requestの流れを丁寧に整理してくれる。",
    accentColor: "#3B7BF6",
    images: {
      normal: "/images/characters/ren_normal.jpg",
      smile: "/images/characters/ren_smile.jpg",
    },
    dialogues: {
      greeting: "おかえり。焦る必要はないよ。\n順番に整理して進めていこう。",
      clicks: [
        "ブランチを切っておけば、失敗してもメインは安全だよ。",
        "Pull Requestを出すときは、変更内容を簡潔に書くとチームが助かるね。",
        "分からないコマンドがあったら、右下の学習コンテンツを見てみよう。",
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
      normal: "/images/characters/mina_normal.jpg",
      smile: "/images/characters/mina_smile.jpg",
    },
    dialogues: {
      greeting: "やっほー！待ってたよ！\n今日も一緒にがんばろうねっ！",
      clicks: [
        "最初はみんな分からないことだらけだよ！少しずつ覚えよ〜！",
        "あ、エラーが出ても大丈夫！一緒に原因を探せば怖くないよっ！",
        "クエストをクリアすると達成感すごいよね！次もいってみよう！",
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
      normal: "/images/characters/aki_normal.jpg",
      smile: "/images/characters/aki_smile.jpg",
    },
    dialogues: {
      greeting: "よっ！今日も来たんだね。\n基本から一緒にやっていこう！",
      clicks: [
        "基本はちゃんと押さえるよ。それが一番の力になるからね！",
        "まずは git status で今の状態を確認するクセをつけると安心だよ。",
        "こまめに Commit しておけば、いつでもその時点に戻れるんだ。",
      ],
    },
  },
  kai: {
    id: "kai",
    name: "カイ",
    role: "GitHub・実践開発担当",
    description:
      "無愛想だが実力は確かな天才エンジニア。実践的なチーム開発のコツを導いてくれる。",
    accentColor: "#1E3A6E",
    images: {
      normal: "/images/characters/kai_normal.jpg",
      smile: "/images/characters/kai_smile.jpg",
    },
    dialogues: {
      greeting: "お、また来たのか。\n……まあ、悪くない。",
      clicks: [
        "……お前、前よりずっとコードの扱い方がマシになったな。",
        "チーム開発は自分ひとりの作業じゃない。履歴を残す意識を持て。",
        "迷ってる暇があるなら、まずは練習用リポジトリで手を動かしてみろ。",
      ],
    },
  },
};

const STORAGE_KEY = "gitbuddy_favorite_character";
const FAVORITE_EVENT = "gitbuddy:favorite-change";
let volatileFavorite: CharacterId = "ren";

// localStorage と同期するための外部ストア購読関数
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
    const saved = window.localStorage.getItem(STORAGE_KEY) as CharacterId | null;
    return saved && CHARACTERS[saved] ? saved : volatileFavorite;
  } catch {
    // localStorage が利用できない環境ではメモリ上の値を使用する
    return volatileFavorite;
  }
}

function getFavoriteServerSnapshot(): CharacterId {
  return "ren";
}

// キャラクター画像が読み込めない場合も、レイアウトが崩れないようにする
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
  // useEffect内でsetStateせず安全にlocalStorageからお気に入りキャラを取得
  const favoriteId = useSyncExternalStore(
    subscribeFavorite,
    getFavoriteSnapshot,
    getFavoriteServerSnapshot,
  );

  // 表情切り替え用ステート（normal / smile）
  const [expression, setExpression] = useState<"normal" | "smile">("normal");
  // クリック時のセリフ管理（null のときは現在のキャラの greeting を表示）
  const [customDialogue, setCustomDialogue] = useState<string | null>(null);
  const [clickIndex, setClickIndex] = useState<number>(0);
  // キャラクター一覧・お気に入り設定モーダル表示状態
  const [isCharacterModalOpen, setIsCharacterModalOpen] =
    useState<boolean>(false);
  // 画像未配置時のフォールバック用
  const [imgError, setImgError] = useState<boolean>(false);
  const modalRef = useRef<HTMLDivElement>(null);
  const characterListButtonRef = useRef<HTMLButtonElement>(null);

  const currentCharacter = CHARACTERS[favoriteId];
  const dialogue = customDialogue ?? currentCharacter.dialogues.greeting;

  // 画面が表示されている間だけ、5秒ごとに表情を切り替える
  useEffect(() => {
    let timer: ReturnType<typeof setInterval> | undefined;

    const startTimer = () => {
      if (timer) return;
      timer = setInterval(() => {
        setExpression((prev) => (prev === "normal" ? "smile" : "normal"));
      }, 5000);
    };

    const stopTimer = () => {
      if (timer) {
        clearInterval(timer);
        timer = undefined;
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden) stopTimer();
      else startTimer();
    };

    if (!document.hidden) startTimer();
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      stopTimer();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  // モーダルを開いたら内部へフォーカスを移し、Tab移動をモーダル内に限定する
  useEffect(() => {
    if (!isCharacterModalOpen) return;

    const modal = modalRef.current;
    const focusableSelector =
      'button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])';
    const getFocusableElements = () =>
      modal?.querySelectorAll<HTMLElement>(focusableSelector) ?? [];

    getFocusableElements()[0]?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsCharacterModalOpen(false);
        return;
      }

      if (event.key !== "Tab") return;

      const elements = Array.from(getFocusableElements());
      if (elements.length === 0) return;

      const first = elements[0];
      const last = elements[elements.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      characterListButtonRef.current?.focus();
    };
  }, [isCharacterModalOpen]);

  // キャラクタークリック時に別のセリフへ切り替え＋笑顔にする
  const handleCharacterClick = () => {
    const clicks = currentCharacter.dialogues.clicks;
    const nextDialogue = clicks[clickIndex % clicks.length];
    setCustomDialogue(nextDialogue);
    setClickIndex((prev) => prev + 1);
    setExpression("smile");
  };

  // お気に入りキャラクター変更処理
  const handleSelectFavorite = (id: CharacterId) => {
    // localStorage が使えない場合も、このページを開いている間は選択を反映する
    volatileFavorite = id;
    try {
      window.localStorage.setItem(STORAGE_KEY, id);
    } catch {
      // 永続保存はできないが、メモリ上の選択値で画面表示を継続する
    }
    window.dispatchEvent(new Event(FAVORITE_EVENT));
    setCustomDialogue(null);
    setClickIndex(0);
    setExpression("normal");
    setImgError(false);
    setIsCharacterModalOpen(false);
  };

  return (
    <Layout>
      {/* キャラクターのゆっくり上下浮遊アニメーション定義 */}
      <style jsx global>{`
        @keyframes floatSlow {
          0%,
          100% {
            transform: translateY(0px) scale(1.01);
          }
          50% {
            transform: translateY(-10px) scale(1.01);
          }
        }
        .animate-character-float {
          animation: floatSlow 5.5s ease-in-out infinite;
        }
      `}</style>

      {/* メインビューポート（ブルー・水色基調のフルスクリーン空間） */}
      <div className="relative w-full h-[calc(100vh-64px)] min-h-[600px] overflow-hidden bg-gradient-to-br from-[#EBF3FF] via-[#D6E6FF] to-[#B8D4FF] select-none">
        {/* キャラクター＆背景イラスト（クリックでセリフ変化＆ゆっくり上下に浮遊） */}
        <button
          type="button"
          onClick={handleCharacterClick}
          aria-label={`${currentCharacter.name}と会話する`}
          title="クリックして会話する"
          className="absolute inset-0 cursor-pointer group text-left"
        >
          {!imgError ? (
            <Image
              src={currentCharacter.images[expression]}
              alt=""
              fill
              priority
              className="object-cover object-center animate-character-float transition-opacity duration-500"
              onError={() => setImgError(true)}
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-[#D6E6FF] to-[#B8D4FF]">
              <span className="text-7xl font-bold text-[#1E3A6E]/50">
                {currentCharacter.name.slice(0, 1)}
              </span>
            </div>
          )}
          {/* 下部ボタンの視認性を高める柔らかいブルーグラデーションオーバーレイ */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#1E3A6E]/35 via-transparent to-white/10 pointer-events-none" />
        </button>

        {/* 右側エリア：会話吹き出し ＋ すりガラス風アクションボタン */}
        <div className="relative z-10 h-full flex flex-col justify-end items-end px-6 pb-10 md:px-12 md:pb-14 pointer-events-none">
          <div className="w-full max-w-[680px] flex flex-col gap-6 pointer-events-auto">
            {/* 会話欄（キャラクター名バッジ ＋ セリフ） */}
            <button
              type="button"
              onClick={handleCharacterClick}
              aria-label={`${currentCharacter.name}のセリフを次へ進める`}
              className="relative self-start md:self-center w-full max-w-[460px] rounded-2xl bg-white/80 backdrop-blur-md border border-white/90 shadow-[0_8px_32px_rgba(30,58,110,0.16)] p-5 pt-6 cursor-pointer transition-transform hover:scale-[1.01] text-left"
            >
              {/* キャラクター名バッジ */}
              <div className="absolute -top-3.5 left-5 px-5 py-1 rounded-full bg-[#1E3A6E] text-white text-sm font-bold tracking-wider shadow-md">
                {currentCharacter.name}
              </div>

              {/* セリフテキスト */}
              <p className="text-[#1E3A6E] text-base md:text-[17px] font-medium leading-relaxed whitespace-pre-line pr-4">
                {dialogue}
              </p>

              {/* クリック促し三角アイコン */}
              <span className="absolute bottom-3 right-4 text-[#3B7BF6] text-xs animate-bounce">
                ▼
              </span>
            </button>

            {/* 下部メニュー：すりガラス風ピル型ボタン（学習コンテンツ / キャラクター一覧） */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full">
              {/* 学習コンテンツ（図鑑・豆知識） -> /study */}
              <Link
                href="/study"
                className="group flex items-center gap-4 px-7 py-5 rounded-full bg-[#1E3A6E]/45 hover:bg-[#3B7BF6]/75 backdrop-blur-md border border-white/60 shadow-[0_8px_28px_rgba(30,58,110,0.22)] transition-all duration-300 hover:-translate-y-0.5"
              >
                <div className="flex-shrink-0 w-12 h-12 rounded-2xl bg-white/15 flex items-center justify-center text-white group-hover:scale-110 transition-transform">
                  <svg
                    className="w-7 h-7"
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
                <div className="text-left">
                  <div className="text-white font-bold text-lg tracking-wide">
                    学習コンテンツ
                  </div>
                  <div className="text-white/85 text-xs mt-0.5">
                    図鑑・豆知識
                  </div>
                </div>
              </Link>

              {/* キャラクター一覧（仲間紹介・お気に入り設定モーダルを開く） */}
              <button
                ref={characterListButtonRef}
                type="button"
                onClick={() => setIsCharacterModalOpen(true)}
                className="group flex items-center gap-4 px-7 py-5 rounded-full bg-[#1E3A6E]/45 hover:bg-[#3B7BF6]/75 backdrop-blur-md border border-white/60 shadow-[0_8px_28px_rgba(30,58,110,0.22)] transition-all duration-300 hover:-translate-y-0.5 text-left cursor-pointer"
              >
                <div className="flex-shrink-0 w-12 h-12 rounded-2xl bg-white/15 flex items-center justify-center text-white group-hover:scale-110 transition-transform">
                  <svg
                    className="w-7 h-7"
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
                <div>
                  <div className="text-white font-bold text-lg tracking-wide">
                    キャラクター一覧
                  </div>
                  <div className="text-white/85 text-xs mt-0.5">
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

              <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-4 max-h-[75vh] overflow-y-auto">
                {(Object.values(CHARACTERS) as CharacterData[]).map((char) => {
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
                          {/* キャラクターアイコン（サムネイル） */}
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