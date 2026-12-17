"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { openingSound } from "@/lib/utils/soundEffects";
import { useClerk } from "@clerk/nextjs";

export default function LoginPage() {
  const { openSignIn } = useClerk();
  const [showOpening, setShowOpening] = useState(true);
  const [hasStarted, setHasStarted] = useState(false);
  const [isFadingOut, setIsFadingOut] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const skipTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ブラウザの自動再生制限対策 ＋ ページ遷移（アンマウント）時のBGM・タイマー停止処理
  useEffect(() => {
    const unlockAudio = () => {
      if (!openingSound.getMuted()) {
        openingSound.startBgm();
      }
      window.removeEventListener("pointerdown", unlockAudio);
    };
    window.addEventListener("pointerdown", unlockAudio);

    return () => {
      window.removeEventListener("pointerdown", unlockAudio);
      if (skipTimerRef.current) {
        clearTimeout(skipTimerRef.current);
      }
      openingSound.stopBgm();
    };
  }, []);

  // クリック or Enterキー でオープニング開始
  const handleStart = useCallback(() => {
    if (hasStarted) return;
    setHasStarted(true);
    openingSound.startBgm();
  }, [hasStarted]);

  // Enterキーの監視（スタート待機中のみ）
  useEffect(() => {
    if (!showOpening || hasStarted) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Enter") {
        handleStart();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [showOpening, hasStarted, handleStart]);

  // スタート後のアニメーション＆効果音タイムライン
  useEffect(() => {
    if (!showOpening || !hasStarted) return;

    const windTimer = setTimeout(() => openingSound.playWind(), 200);
    const pop1Timer = setTimeout(() => openingSound.playPanelPop(1.0), 800);
    const pop2Timer = setTimeout(() => openingSound.playPanelPop(1.25), 1250);
    const pop3Timer = setTimeout(() => openingSound.playPanelPop(1.5), 1700);
    const logoTimer = setTimeout(() => openingSound.playLogoSparkle(), 3200);

    const fadeTimer = setTimeout(() => {
      setIsFadingOut(true);
    }, 4500);

    const finishTimer = setTimeout(() => {
      setShowOpening(false);
      setIsFadingOut(false);
      setIsMuted(openingSound.getMuted());
    }, 5300);

    return () => {
      clearTimeout(windTimer);
      clearTimeout(pop1Timer);
      clearTimeout(pop2Timer);
      clearTimeout(pop3Timer);
      clearTimeout(logoTimer);
      clearTimeout(fadeTimer);
      clearTimeout(finishTimer);
    };
  }, [showOpening, hasStarted]);

  const toggleMute = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    openingSound.setMuted(nextMuted);
    if (!nextMuted && hasStarted && showOpening) {
      openingSound.playPanelPop(1.25);
    }
  };

  const handleSkip = (e: React.MouseEvent) => {
    e.stopPropagation();
    openingSound.startBgm();
    setIsFadingOut(true);
    if (skipTimerRef.current) {
      clearTimeout(skipTimerRef.current);
    }
    skipTimerRef.current = setTimeout(() => {
      setShowOpening(false);
      setIsFadingOut(false);
      setIsMuted(openingSound.getMuted());
    }, 500);
  };

  const handleGitHubLogin = () => {
    openSignIn({
      forceRedirectUrl: "/connect",
      signUpForceRedirectUrl: "/connect",
    });
  };

  return (
    <main className="relative min-h-screen w-full overflow-hidden bg-sky-100">
      {/* 1. オープニング画面（スタート待機 〜 5秒アニメーション） */}
      {showOpening && (
        <div
          onClick={!hasStarted ? handleStart : undefined}
          className={`opening-container ${hasStarted ? "is-playing" : "is-waiting"} ${
            isFadingOut ? "fade-out" : ""
          }`}
        >
          {/* 背景イラスト（op.png） */}
          <div
            className="opening-bg-image"
            style={{ backgroundImage: "url('/images/op.png')" }}
          />

          {/* スタート前：画面中央にアプリ名「GitBuddy」＋「Click / Enter でスタート」 */}
          {!hasStarted && (
            <div className="start-prompt-layer">
              <div className="start-title-group">
                <p className="start-title-catch">一緒に学ぼう、GitHub。</p>
                <h1 className="start-title-logo">GitBuddy</h1>
              </div>

              <div className="start-prompt-box">
                <p className="start-prompt-main">
                  CLICK OR PRESS ENTER TO START
                </p>
                <p className="start-prompt-sub">クリック / Enter でスタート</p>
              </div>
            </div>
          )}

          {/* スタート後：オープニングアニメーション本体 */}
          {hasStarted && (
            <>
              <div className="wind-layer">
                <span className="wind-line wind-1" />
                <span className="wind-line wind-2" />
                <span className="wind-line wind-3" />
              </div>

              <div className="panels-layer">
                <div className="digital-panel panel-1">
                  <div className="panel-dots">
                    <span />
                    <span />
                    <span />
                  </div>
                  <div className="code-lines">
                    <div className="line w-70" />
                    <div className="line w-90" />
                    <div className="line w-50" />
                  </div>
                </div>

                <div className="digital-panel panel-2">
                  <div className="git-branch-icon">
                    <span className="node" />
                    <span className="branch-line" />
                    <span className="node active" />
                  </div>
                  <div className="code-lines">
                    <div className="line w-80" />
                    <div className="line w-60" />
                  </div>
                </div>

                <div className="digital-panel panel-3">
                  <div className="code-lines">
                    <div className="line w-60" />
                    <div className="line w-85" />
                  </div>
                </div>
              </div>

              <div className="particles-layer">
                <span className="pixel-particle p1" />
                <span className="pixel-particle p2" />
                <span className="pixel-particle p3" />
                <span className="pixel-particle p4" />
                <span className="pixel-particle p5" />
                <span className="pixel-particle p6" />
              </div>

              <div className="center-light-layer">
                <div className="radial-light" />
                <div className="opening-logo-box">
                  <h1 className="opening-logo-text">GitBuddy</h1>
                  <p className="opening-logo-sub">一緒に学ぼう、GitHub。</p>
                </div>
              </div>
            </>
          )}

          {/* 左上：サウンドON/OFFボタン */}
          <button
            type="button"
            onClick={toggleMute}
            className="fixed top-5 left-5 z-20 cursor-pointer rounded-full border border-white/80 bg-white/75 px-3.5 py-1.5 text-xs font-semibold text-sky-700 shadow-sm backdrop-blur-sm transition hover:bg-white"
          >
            {isMuted ? "🔇 BGM OFF" : "🎵 BGM ON"}
          </button>

          {/* 右下：スキップボタン */}
          <button type="button" className="skip-button" onClick={handleSkip}>
            Skip &gt;&gt;
          </button>
        </div>
      )}

      {/* 2. オープニング終了後：4人のキャラクター（静止画）がいるログイン画面 */}
      <div
        className={`relative flex min-h-screen w-full items-end justify-center px-4 pb-16 sm:pb-24 transition-all duration-1000 ${
          showOpening
            ? "scale-105 opacity-0 pointer-events-none"
            : "scale-100 opacity-100"
        }`}
      >
        {/* 4人のキャラクターキービジュアル（静止画） */}
        <div
          className="absolute inset-0 bg-cover bg-top bg-no-repeat"
          style={{
            backgroundImage: "url('/images/login2.png')",
          }}
        />

        {/* 背景の光加減（太陽光のゆらぎ） */}
        <div className="ambient-sunlight" />

        {/* 背景のデジタル画面がついたり消えたりするレイヤー */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="ambient-window win-1">
            <div className="win-line w-3/4" />
            <div className="win-line w-full" />
            <div className="win-line w-1/2" />
          </div>
          <div className="ambient-window win-2">
            <div className="win-line w-2/3" />
            <div className="win-line w-5/6" />
          </div>
          <div className="ambient-window win-3">
            <div className="win-line w-4/5" />
            <div className="win-line w-1/2" />
          </div>
          <div className="ambient-window win-4">
            <div className="win-line w-3/4" />
          </div>

          <span className="ambient-sparkle sp-1" />
          <span className="ambient-sparkle sp-2" />
          <span className="ambient-sparkle sp-3" />
          <span className="ambient-sparkle sp-4" />
        </div>

        {/* 下部のカードが読みやすくなるよう、足元だけほんのりグラデーション */}
        <div className="absolute inset-x-0 bottom-0 h-44 bg-linear-to-t from-sky-950/35 via-sky-900/10 to-transparent pointer-events-none" />

        {/* ログインカード（最初から表示・GitHubログインボタンのみ） */}
        <div className="relative z-10 w-full max-w-xl rounded-3xl border border-white/85 bg-white/80 px-6 py-5 shadow-[0_12px_40px_rgba(2,132,199,0.3)] backdrop-blur-md sm:px-8 sm:py-6">
          <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
            {/* 左側：タイトルとキャッチコピー */}
            <div className="text-center sm:text-left">
              <p className="text-[10px] font-bold tracking-widest text-sky-700 uppercase">
                Let&apos;s start your developer journey!
              </p>
              <h1 className="text-2xl font-extrabold tracking-tight text-sky-950 sm:text-3xl">
                GitBuddy
              </h1>
              <p className="mt-0.5 text-xs font-medium text-slate-700">
                一緒に学ぼう、GitHub。
              </p>
            </div>

            {/* 右側：GitHubログインボタン */}
            <button
              type="button"
              onClick={handleGitHubLogin}
              className="flex w-full shrink-0 cursor-pointer items-center justify-center gap-2.5 rounded-full bg-[#24292f] px-6 py-3 text-sm font-bold text-white shadow-md transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#1b1f23] hover:shadow-lg active:translate-y-0 sm:w-auto"
            >
              <svg
                className="h-5 w-5 shrink-0 fill-current"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  fillRule="evenodd"
                  clipRule="evenodd"
                  d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
                />
              </svg>
              GitHubでログイン
            </button>
          </div>
        </div>

        {/* 左上：BGM ON/OFF ボタン */}
        <button
          type="button"
          onClick={() => toggleMute()}
          className="absolute top-5 left-5 z-10 cursor-pointer rounded-full border border-white/80 bg-white/75 px-3.5 py-1.5 text-xs font-semibold text-sky-700 shadow-sm backdrop-blur-sm transition hover:bg-white"
        >
          {isMuted ? "🔇 BGM OFF" : "🎵 BGM ON"}
        </button>
      </div>

      {/* 統合CSSスタイル（外部CSSファイル不要） */}
      <style>{`
        .opening-container {
          position: fixed;
          inset: 0;
          z-index: 9999;
          overflow: hidden;
          background: linear-gradient(180deg, #38bdf8 0%, #bae6fd 100%);
          transition: opacity 0.8s ease-out;
        }
        .opening-container.is-waiting {
          cursor: pointer;
        }
        .opening-container.fade-out {
          opacity: 0;
          pointer-events: none;
        }
        .opening-bg-image {
          position: absolute;
          inset: -4%;
          background-size: cover;
          background-position: center;
          transform: scale(1.06);
        }
        .opening-container.is-playing .opening-bg-image {
          animation: bgReveal 5.3s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
        @keyframes bgReveal {
          0% { transform: scale(1.06) translateY(6px); }
          100% { transform: scale(1) translateY(0); }
        }
        .start-prompt-layer {
          position: absolute;
          inset: 0;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 28px;
          z-index: 5;
          pointer-events: none;
        }
        .start-title-group {
          text-align: center;
          animation: titleFloat 3.5s ease-in-out infinite alternate;
        }
        .start-title-catch {
          font-size: clamp(0.9rem, 1.8vw, 1.15rem);
          font-weight: 800;
          letter-spacing: 0.2em;
          color: #ffffff;
          text-shadow: 0 2px 12px rgba(2, 132, 199, 0.75);
          margin-bottom: 4px;
        }
        .start-title-logo {
          font-size: clamp(3.6rem, 8.5vw, 6.2rem);
          font-weight: 900;
          letter-spacing: 0.04em;
          line-height: 1.05;
          background: linear-gradient(180deg, #ffffff 0%, #e0f2fe 52%, #7dd3fc 100%);
          -webkit-background-clip: text;
          background-clip: text;
          color: transparent;
          filter: drop-shadow(0 4px 16px rgba(2, 132, 199, 0.65))
            drop-shadow(0 0 32px rgba(255, 255, 255, 0.8));
        }
        @keyframes titleFloat {
          from { transform: translateY(0px); }
          to { transform: translateY(-6px); }
        }
        .start-prompt-box {
          padding: 16px 36px;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.78);
          backdrop-filter: blur(10px);
          -webkit-backdrop-filter: blur(10px);
          border: 1.5px solid rgba(255, 255, 255, 0.95);
          box-shadow:
            0 10px 32px rgba(2, 132, 199, 0.25),
            inset 0 0 16px rgba(255, 255, 255, 0.7);
          text-align: center;
          animation: promptPulse 2.2s ease-in-out infinite;
        }
        .start-prompt-main {
          font-size: clamp(0.95rem, 2vw, 1.2rem);
          font-weight: 800;
          letter-spacing: 0.14em;
          color: #0284c7;
        }
        .start-prompt-sub {
          margin-top: 4px;
          font-size: 0.8rem;
          font-weight: 700;
          letter-spacing: 0.08em;
          color: #0369a1;
          opacity: 0.85;
        }
        @keyframes promptPulse {
          0%, 100% {
            transform: scale(1);
            opacity: 0.92;
          }
          50% {
            transform: scale(1.04);
            opacity: 1;
            box-shadow:
              0 12px 38px rgba(56, 189, 248, 0.45),
              inset 0 0 20px rgba(255, 255, 255, 0.9);
          }
        }
        .wind-layer {
          position: absolute;
          inset: 0;
          pointer-events: none;
        }
        .wind-line {
          position: absolute;
          height: 2.5px;
          border-radius: 999px;
          background: linear-gradient(
            90deg,
            rgba(255, 255, 255, 0) 0%,
            rgba(255, 255, 255, 0.95) 50%,
            rgba(255, 255, 255, 0) 100%
          );
          filter: blur(0.5px);
          opacity: 0;
        }
        .wind-1 {
          top: 26%;
          left: -30%;
          width: 45%;
          animation: windSweep 1.8s ease-out 0.2s forwards;
        }
        .wind-2 {
          top: 46%;
          left: -40%;
          width: 60%;
          animation: windSweep 2s ease-out 0.5s forwards;
        }
        .wind-3 {
          top: 62%;
          left: -25%;
          width: 40%;
          animation: windSweep 1.7s ease-out 1s forwards;
        }
        @keyframes windSweep {
          0% { opacity: 0; transform: translateX(0) rotate(-4deg); }
          30% { opacity: 0.9; }
          100% { opacity: 0; transform: translateX(320%) rotate(-4deg); }
        }
        .panels-layer {
          position: absolute;
          inset: 0;
          pointer-events: none;
        }
        .digital-panel {
          position: absolute;
          background: rgba(255, 255, 255, 0.28);
          backdrop-filter: blur(10px);
          -webkit-backdrop-filter: blur(10px);
          border: 1.5px solid rgba(255, 255, 255, 0.9);
          border-radius: 14px;
          box-shadow:
            0 10px 30px rgba(2, 132, 199, 0.2),
            inset 0 0 18px rgba(255, 255, 255, 0.65);
          padding: 14px 18px;
          opacity: 0;
          transform: scale(0.75) translateY(12px);
        }
        .panel-1 {
          top: 20%;
          left: 14%;
          width: 220px;
          height: 125px;
          animation:
            panelPop 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) 0.8s forwards,
            panelFloat 3s ease-in-out 1.3s infinite alternate;
        }
        .panel-2 {
          top: 30%;
          right: 20%;
          width: 205px;
          height: 112px;
          background: rgba(221, 214, 254, 0.32);
          animation:
            panelPop 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) 1.25s forwards,
            panelFloat 3.2s ease-in-out 1.75s infinite alternate;
        }
        .panel-3 {
          top: 50%;
          left: 34%;
          width: 175px;
          height: 88px;
          animation:
            panelPop 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) 1.7s forwards,
            panelFloat 2.8s ease-in-out 2.2s infinite alternate;
        }
        @keyframes panelPop {
          0% { opacity: 0; transform: scale(0.7) translateY(15px); }
          60% { opacity: 1; box-shadow: 0 0 36px rgba(255, 255, 255, 0.95); }
          100% { opacity: 1; transform: scale(1) translateY(0); }
        }
        @keyframes panelFloat {
          from { transform: translateY(0px); }
          to { transform: translateY(-8px); }
        }
        .panel-dots {
          display: flex;
          gap: 5px;
          margin-bottom: 12px;
        }
        .panel-dots span {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: #ffffff;
        }
        .code-lines {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }
        .code-lines .line {
          height: 6px;
          border-radius: 4px;
          background: linear-gradient(
            90deg,
            rgba(255, 255, 255, 0.98),
            rgba(186, 230, 253, 0.7)
          );
        }
        .w-50 { width: 50%; }
        .w-60 { width: 60%; }
        .w-70 { width: 70%; }
        .w-80 { width: 80%; }
        .w-85 { width: 85%; }
        .w-90 { width: 90%; }
        .git-branch-icon {
          display: flex;
          align-items: center;
          gap: 6px;
          margin-bottom: 12px;
        }
        .git-branch-icon .node {
          width: 10px;
          height: 10px;
          border-radius: 50%;
          border: 2px solid #ffffff;
        }
        .git-branch-icon .node.active {
          background: #a7f3d0;
          box-shadow: 0 0 8px #a7f3d0;
        }
        .git-branch-icon .branch-line {
          width: 28px;
          height: 2px;
          background: #ffffff;
        }
        .pixel-particle {
          position: absolute;
          width: 14px;
          height: 14px;
          background: rgba(255, 255, 255, 0.65);
          border: 1.5px solid #ffffff;
          border-radius: 3px;
          box-shadow: 0 0 12px rgba(255, 255, 255, 0.95);
          opacity: 0;
        }
        .p1 { top: 18%; left: 28%; animation: particlePop 2.5s ease-out 1.0s forwards; }
        .p2 { top: 16%; right: 32%; animation: particlePop 2.5s ease-out 1.4s forwards; }
        .p3 { top: 40%; left: 22%; animation: particlePop 2.5s ease-out 1.6s forwards; }
        .p4 { top: 36%; right: 15%; animation: particlePop 2.5s ease-out 1.9s forwards; }
        .p5 { top: 53%; right: 35%; animation: particlePop 2.5s ease-out 2.1s forwards; }
        .p6 { top: 24%; left: 48%; animation: particlePop 2.5s ease-out 2.3s forwards; }
        @keyframes particlePop {
          0% { opacity: 0; transform: scale(0.4) translateY(10px); }
          30% { opacity: 1; transform: scale(1) translateY(0); }
          100% { opacity: 0; transform: scale(0.8) translateY(-28px); }
        }
        .center-light-layer {
          position: absolute;
          inset: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          pointer-events: none;
        }
        .radial-light {
          position: absolute;
          width: 220vmax;
          height: 220vmax;
          border-radius: 50%;
          background: radial-gradient(
            circle,
            rgba(255, 255, 255, 1) 0%,
            rgba(255, 255, 255, 0.98) 28%,
            rgba(240, 249, 255, 0.9) 48%,
            rgba(224, 242, 254, 0) 70%
          );
          opacity: 0;
          transform: scale(0.05);
          animation: centerLightSpread 1.5s cubic-bezier(0.22, 1, 0.36, 1) 2.7s forwards;
        }
        @keyframes centerLightSpread {
          0% { opacity: 0; transform: scale(0.05); }
          35% { opacity: 1; }
          100% { opacity: 1; transform: scale(1.25); }
        }
        .opening-logo-box {
          position: relative;
          z-index: 2;
          text-align: center;
          opacity: 0;
          transform: scale(0.92) translateY(8px);
          animation: logoAppear 1.1s cubic-bezier(0.22, 1, 0.36, 1) 3.2s forwards;
        }
        .opening-logo-text {
          font-size: clamp(3rem, 7vw, 5.2rem);
          font-weight: 900;
          letter-spacing: 0.04em;
          line-height: 1.1;
          background: linear-gradient(135deg, #0284c7 0%, #38bdf8 50%, #2563eb 100%);
          -webkit-background-clip: text;
          background-clip: text;
          color: transparent;
          filter: drop-shadow(0 6px 20px rgba(56, 189, 248, 0.35));
        }
        .opening-logo-sub {
          margin-top: 10px;
          font-size: clamp(0.95rem, 2vw, 1.25rem);
          font-weight: 700;
          letter-spacing: 0.14em;
          color: #0ea5e9;
          opacity: 0.9;
        }
        @keyframes logoAppear {
          0% { opacity: 0; transform: scale(0.92) translateY(8px); }
          100% { opacity: 1; transform: scale(1) translateY(0); }
        }
        .skip-button {
          position: absolute;
          bottom: 24px;
          right: 28px;
          z-index: 10;
          padding: 8px 18px;
          font-size: 14px;
          font-weight: 600;
          color: #0369a1;
          background: rgba(255, 255, 255, 0.85);
          backdrop-filter: blur(6px);
          border: 1px solid #ffffff;
          border-radius: 999px;
          cursor: pointer;
          transition: all 0.2s ease;
        }
        .skip-button:hover {
          background: #ffffff;
          transform: translateY(-2px);
          box-shadow: 0 4px 12px rgba(3, 105, 161, 0.2);
        }
        .ambient-sunlight {
          position: absolute;
          inset: 0;
          background: radial-gradient(
            circle at 22% 18%,
            rgba(255, 255, 255, 0.42) 0%,
            rgba(186, 230, 253, 0.18) 42%,
            rgba(255, 255, 255, 0) 75%
          );
          mix-blend-mode: screen;
          pointer-events: none;
          animation: sunlightPulse 7s ease-in-out infinite alternate;
        }
        @keyframes sunlightPulse {
          0% { opacity: 0.35; transform: scale(0.96); }
          50% { opacity: 0.85; transform: scale(1.04); }
          100% { opacity: 0.45; transform: scale(0.98); }
        }
        .ambient-window {
          position: absolute;
          border-radius: 10px;
          border: 1.5px solid rgba(255, 255, 255, 0.85);
          background: linear-gradient(
            135deg,
            rgba(186, 230, 253, 0.28) 0%,
            rgba(255, 255, 255, 0.1) 100%
          );
          box-shadow:
            0 0 18px rgba(56, 189, 248, 0.45),
            inset 0 0 10px rgba(255, 255, 255, 0.5);
          backdrop-filter: blur(2px);
          padding: 8px 10px;
          opacity: 0;
          pointer-events: none;
        }
        .ambient-window .win-line {
          height: 3px;
          border-radius: 99px;
          background: rgba(255, 255, 255, 0.9);
          margin-bottom: 5px;
        }
        .win-1 {
          top: 14%;
          left: 8%;
          width: 115px;
          height: 64px;
          transform: rotate(-6deg);
          animation: windowBlink 6s ease-in-out 0.5s infinite;
        }
        .win-2 {
          top: 12%;
          right: 11%;
          width: 130px;
          height: 70px;
          transform: rotate(5deg);
          animation: windowBlink 7.5s ease-in-out 2.2s infinite;
        }
        .win-3 {
          top: 23%;
          left: 38%;
          width: 90px;
          height: 48px;
          transform: rotate(-2deg);
          animation: windowBlink 5.5s ease-in-out 3.8s infinite;
        }
        .win-4 {
          top: 28%;
          right: 28%;
          width: 82px;
          height: 44px;
          transform: rotate(3deg);
          animation: windowBlink 6.8s ease-in-out 1.4s infinite;
        }
        @keyframes windowBlink {
          0%, 15% {
            opacity: 0;
            transform: translateY(6px) scale(0.95);
          }
          30% {
            opacity: 0.9;
            transform: translateY(0px) scale(1);
            box-shadow: 0 0 24px rgba(125, 211, 252, 0.85), inset 0 0 12px rgba(255, 255, 255, 0.7);
          }
          55% {
            opacity: 0.75;
            transform: translateY(-3px) scale(1);
          }
          75%, 100% {
            opacity: 0;
            transform: translateY(-6px) scale(0.97);
          }
        }
        .ambient-sparkle {
          position: absolute;
          width: 8px;
          height: 8px;
          background: rgba(255, 255, 255, 0.85);
          border-radius: 2px;
          box-shadow: 0 0 10px #ffffff;
          opacity: 0;
          pointer-events: none;
        }
        .sp-1 { top: 18%; left: 26%; animation: sparkleFade 4.5s ease-in-out 0.8s infinite; }
        .sp-2 { top: 15%; right: 24%; animation: sparkleFade 5.2s ease-in-out 2.5s infinite; }
        .sp-3 { top: 26%; left: 54%; animation: sparkleFade 4.8s ease-in-out 1.6s infinite; }
        .sp-4 { top: 34%; left: 16%; animation: sparkleFade 5.6s ease-in-out 3.2s infinite; }
        @keyframes sparkleFade {
          0%, 100% { opacity: 0; transform: scale(0.5) translateY(4px); }
          50% { opacity: 0.95; transform: scale(1.1) translateY(-6px); }
        }
      `}</style>
    </main>
  );
}
