"use client";

import { SignIn } from "@clerk/nextjs";
/*import { Suspense } from "react";

export default function LoginPage() {
  return (
    <main style={{ padding: "2rem" }}>
      <h1>ログイン画面</h1>
      <Suspense fallback={<p>ログインフォームを読み込み中…</p>}>
        <SignIn />
      </Suspense>
    </main>
  );
}*/

import Link from "next/link";
import React from "react";
import Image from "next/image";

/* 行先がquestになっているので、そこは変更する必要があるかも。 */
export default function LoginPage() {
  const handleGitHubConnect = () => {
    window.location.href = "/quest";
  };

  return (
    <div className="gb-page">
      <style>{`
        /* 画面全体 */
        .gb-page {
          position: relative;
          min-height: 100vh;
          width: 100%;
          overflow: hidden;
          display: flex;
          flex-direction: column;
          font-family: "Hiragino Kaku Gothic ProN", "Noto Sans JP", "Meiryo", sans-serif;
          background-image: url("/images/top.png");
          background-size: cover;
          background-position: center;
          background-repeat: no-repeat;
          color: #1e293b;
        }

        /* 背景の上に薄い白を重ねる */
        .gb-page::before {
          content: "";
          position: absolute;
          inset: 0;
          background: rgba(255, 255, 255, 0.08);
          pointer-events: none;
          z-index: 0;
        }

        /* ヘッダー */
        .gb-header {
          position: relative;
          z-index: 10;
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 8px 28px;
          background: rgba(255, 255, 255, 0.45);
          backdrop-filter: blur(5px);
        }

        .gb-brand {
          display: flex;
          align-items: center;
          gap: 12px;
          text-decoration: none;
          color: inherit;
        }

        .gb-brand-logo {
          width: 56px;
          height: 56px;
          object-fit: contain;
          border-radius: 14px;
          filter: drop-shadow(0 4px 8px rgba(0, 0, 0, 0.12));
        }

        .gb-brand-title {
          font-size: 1.65rem;
          font-weight: 800;
          line-height: 1.1;
          color: #334155;
          letter-spacing: -0.02em;
        }

        .gb-brand-sub {
          font-size: 0.78rem;
          font-weight: 600;
          color: #475569;
          margin-top: 2px;
        }


        /* メインコンテンツ */
        .gb-main {
          position: relative;
          z-index: 5;
          flex: 1;
          display: flex;
          flex-direction: column;
          align-items: center;
          text-align: center;
          padding: 12px 16px 30px;
        }

        /* タイトル */
        .gb-hero-text {
          width: 100%;
          max-width: 850px;
          margin-top: 0;
        }

        .gb-title-row {
          display: inline-flex;
          align-items: center;
          gap: 10px;
        }

        .gb-sparkle {
          color: #facc15;
          font-size: 2rem;
          text-shadow: 0 2px 8px rgba(250, 204, 21, 0.5);
        }

        .gb-title {
          font-size: clamp(2rem, 4.5vw, 3.1rem);
          font-weight: 900;
          color: #1e40af;
          letter-spacing: 0.02em;
          text-shadow:
            0 2px 0 #ffffff,
            0 -2px 0 #ffffff,
            2px 0 0 #ffffff,
            -2px 0 0 #ffffff,
            0 6px 16px rgba(30, 64, 175, 0.18);
          margin: 0;
        }

        .gb-desc {
          margin: 8px auto 0;
          font-size: clamp(0.88rem, 1.5vw, 1.02rem);
          font-weight: 700;
          line-height: 1.65;
          color: #1e293b;
          text-shadow: 0 1px 8px rgba(255, 255, 255, 0.95);
        }

        /* 下部セクション */
        .gb-bottom-section {
          width: 100%;
          max-width: 650px;
          margin-top: auto;
          display: flex;
          flex-direction: column;
          align-items: center;
          padding-bottom: 0;
        }

        /* GitBuddyとGitHubの連携表示 */
        .gb-link-banner {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 14px;
          margin-bottom: 14px;
          padding: 6px 20px;
          border-radius: 9999px;
          background: rgba(255, 255, 255, 0.3);
          backdrop-filter: blur(3px);
        }

        .gb-link-item {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .gb-link-logo-img {
          width: 52px;
          height: 52px;
          object-fit: contain;
          filter: drop-shadow(0 3px 6px rgba(0, 0, 0, 0.15));
        }

        .gb-link-text-blue {
          font-size: clamp(1.5rem, 3vw, 2.1rem);
          font-weight: 900;
          color: #1d4ed8;
          text-shadow:
            0 2px 0 #fff,
            0 -2px 0 #fff,
            2px 0 0 #fff,
            -2px 0 0 #fff,
            0 4px 10px rgba(29, 78, 216, 0.25);
        }

        .gb-link-chain {
          display: flex;
          align-items: center;
          justify-content: center;
          color: #2563eb;
          filter: drop-shadow(0 0 6px #ffffff);
        }

        .gb-link-git-icon {
          width: 44px;
          height: 44px;
          color: #15803d;
          filter: drop-shadow(0 2px 4px rgba(255, 255, 255, 0.9));
        }

        .gb-link-text-dark {
          font-size: clamp(1.5rem, 3vw, 2.1rem);
          font-weight: 900;
          color: #1e293b;
          text-shadow:
            0 2px 0 #fff,
            0 -2px 0 #fff,
            2px 0 0 #fff,
            -2px 0 0 #fff;
        }

        /* ボタンカード */
        .gb-action-card {
          width: 100%;
          background: rgba(255, 255, 255, 0.88);
          border-radius: 24px;
          padding: 18px 24px 12px;
          box-shadow:
            0 8px 24px rgba(15, 23, 42, 0.12),
            0 0 0 1px rgba(255, 255, 255, 0.9);
          backdrop-filter: blur(8px);
        }

        /* 連携ボタン */
        .gb-cta-btn {
          width: 100%;
          max-width: 440px;
          height: 58px;
          margin: 0 auto;
          border: none;
          border-radius: 9999px;
          background: linear-gradient(90deg, #16a34a 0%, #1f2937 100%);
          color: #ffffff;
          font-size: 1.25rem;
          font-weight: 800;
          letter-spacing: 0.03em;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 12px;
          cursor: pointer;
          box-shadow:
            0 6px 16px rgba(21, 128, 61, 0.3),
            inset 0 2px 1px rgba(255, 255, 255, 0.25);
          transition: transform 0.15s ease, box-shadow 0.15s ease;
        }

        .gb-cta-btn:hover {
          transform: translateY(-2px);
          box-shadow: 0 10px 22px rgba(21, 128, 61, 0.4);
        }

        .gb-cta-btn:active {
          transform: translateY(0);
        }

        .gb-note {
          margin: 10px 0 0;
          font-size: 0.78rem;
          font-weight: 700;
          color: #334155;
        }

        /* スマートフォン対応 */
        @media (max-width: 640px) {
          .gb-header {
            padding: 10px 14px;
          }

          .gb-brand-logo {
            width: 44px;
            height: 44px;
          }

          .gb-brand-title {
            font-size: 1.3rem;
          }

          .gb-brand-sub {
            font-size: 0.65rem;
          }

          .gb-user-icon {
            width: 36px;
            height: 36px;
          }

          .gb-main {
            padding: 12px 12px 20px;
          }

          .gb-title-row {
            gap: 4px;
          }

          .gb-title {
            font-size: clamp(1.5rem, 6vw, 2.2rem);
          }

          .gb-sparkle {
            font-size: 1.3rem;
          }

          .gb-desc {
            font-size: 0.8rem;
          }

          .gb-bottom-section {
            margin-top: auto;
          }

          .gb-link-banner {
            gap: 8px;
            padding: 6px 10px;
          }

          .gb-link-logo-img {
            width: 38px;
            height: 38px;
          }

          .gb-link-git-icon {
            width: 32px;
            height: 32px;
          }

          .gb-link-text-blue,
          .gb-link-text-dark {
            font-size: 1.25rem;
          }

          .gb-action-card {
            padding: 16px 12px 12px;
          }

          .gb-cta-btn {
            height: 52px;
            font-size: 1.05rem;
          }

          .gb-note {
            font-size: 0.65rem;
          }
        }
      `}</style>

      {/* ヘッダー */}
      <header className="gb-header">
        <Link href="/" className="gb-brand">
          <Image
            src="/images/team_icon.png"
            alt="GitBuddy ロゴ"
            width={56}
            height={56}
            className="gb-brand-logo"
          />

          <div>
            <div className="gb-brand-title">GitBuddy</div>
            <div className="gb-brand-sub">
              GitHubでつながる、みんなの学習冒険
            </div>
          </div>
        </Link>
      </header>

      {/* メインコンテンツ */}
      <main className="gb-main">
        {/* タイトル・説明 */}
        <div className="gb-hero-text">
          <div className="gb-title-row">
            <span className="gb-sparkle">✦</span>
            <h1 className="gb-title">GitHubと連携しよう！</h1>
            <span className="gb-sparkle">✦</span>
          </div>

          <p className="gb-desc">
            GitHubと連携することで、あなたのコミットや進捗をGitBuddyに
            <br />
            自動で反映し、クエストをクリアできるようになります！
          </p>
        </div>

        {/* 下部：連携表示とボタン */}
        <section className="gb-bottom-section">
          {/* GitBuddyとGitHubの連携表示 */}
          <div className="gb-link-banner">
            <div className="gb-link-item">
              <Image
                src="/images/team_icon.png"
                alt="GitBuddy"
                width={52}
                height={52}
                className="gb-link-logo-img"
              />
              <span className="gb-link-text-blue">GitBuddy</span>
            </div>

            <div className="gb-link-chain" aria-hidden="true">
              <svg
                width="36"
                height="36"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
                <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
              </svg>
            </div>

            <div className="gb-link-item">
              <svg
                className="gb-link-git-icon"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="18" cy="18" r="3" />
                <circle cx="6" cy="6" r="3" />
                <circle cx="18" cy="6" r="3" />
                <path d="M6 9v12" />
                <path d="M18 9a9 9 0 0 1-9 9" />
              </svg>

              <span className="gb-link-text-dark">GitHub</span>
            </div>
          </div>

          {/* 連携ボタンカード */}
          <div className="gb-action-card">
            <button
              type="button"
              onClick={handleGitHubConnect}
              className="gb-cta-btn"
            >
              <svg
                width="26"
                height="26"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
                <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
              </svg>

              <span>GitHubと連携する</span>
            </button>

            <p className="gb-note">
              ※外部サイト（GitHub）へ遷移します。連携はいつでも設定から解除できます。
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
