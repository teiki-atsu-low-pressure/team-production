import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import Link from "next/link";
import Image from "next/image";
import { isGitHubConnected } from "@/lib/github-connection-status";
import LoadingScreen from "@/components/LoadingScreen";

export default function ConnectPage() {
  return (
    <Suspense fallback={<LoadingScreen />}>
      <AuthenticatedConnectPage />
    </Suspense>
  );
}

async function AuthenticatedConnectPage() {
  const { userId } = await auth();

  if (!userId) {
    redirect("/login");
  }

  const connected = await isGitHubConnected(userId);

  if (connected) {
    redirect("/");
  }

  return (
    <div
      className="relative flex min-h-screen w-full flex-col overflow-hidden bg-cover bg-center bg-no-repeat font-sans text-slate-800"
      style={{ backgroundImage: 'url("/images/top.png")' }}
    >
      {/* 背景の上に薄い白を重ねる */}
      <div className="pointer-events-none absolute inset-0 z-0 bg-white/[0.08]" />

      {/* ヘッダー */}
      <header className="relative z-10 flex items-center justify-between bg-white/45 px-3.5 py-2.5 backdrop-blur-[5px] sm:px-7 sm:py-2">
        <Link
          href="/"
          className="flex items-center gap-3 text-inherit no-underline"
        >
          <Image
            src="/images/team_icon.png"
            alt="GitBuddy ロゴ"
            width={56}
            height={56}
            className="h-11 w-11 rounded-[14px] object-contain drop-shadow-[0_4px_8px_rgba(0,0,0,0.12)] sm:h-14 sm:w-14"
          />

          <div>
            <div className="text-[1.3rem] font-extrabold leading-[1.1] tracking-[-0.02em] text-slate-700 sm:text-[1.65rem]">
              GitBuddy
            </div>
            <div className="mt-0.5 text-[0.65rem] font-semibold text-slate-600 sm:text-[0.78rem]">
              GitHubでつながる、みんなの学習冒険
            </div>
          </div>
        </Link>
      </header>

      {/* メインコンテンツ */}
      <main className="relative z-[5] flex flex-1 flex-col items-center px-3 pb-5 pt-3 text-center sm:px-4 sm:pb-[30px] sm:pt-3">
        {/* タイトル・説明 */}
        <div className="mt-0 w-full max-w-[850px]">
          <div className="inline-flex items-center gap-1 sm:gap-2.5">
            <span className="text-[1.3rem] text-yellow-400 [text-shadow:0_2px_8px_rgba(250,204,21,0.5)] sm:text-[2rem]">
              ✦
            </span>
            <h1 className="m-0 text-[clamp(1.5rem,6vw,2.2rem)] font-black tracking-[0.02em] text-blue-800 [text-shadow:0_2px_0_#fff,0_-2px_0_#fff,2px_0_0_#fff,-2px_0_0_#fff,0_6px_16px_rgba(30,64,175,0.18)] sm:text-[clamp(2rem,4.5vw,3.1rem)]">
              GitHubと連携しよう！
            </h1>
            <span className="text-[1.3rem] text-yellow-400 [text-shadow:0_2px_8px_rgba(250,204,21,0.5)] sm:text-[2rem]">
              ✦
            </span>
          </div>

          <p className="mx-auto mb-0 mt-2 text-[0.8rem] font-bold leading-[1.65] text-slate-800 [text-shadow:0_1px_8px_rgba(255,255,255,0.95)] sm:text-[clamp(0.88rem,1.5vw,1.02rem)]">
            GitHubと連携することで、あなたのコミットや進捗をGitBuddyに
            <br />
            自動で反映し、クエストをクリアできるようになります！
          </p>
        </div>

        {/* 下部：連携表示とボタン */}
        <section className="mt-auto flex w-full max-w-[650px] flex-col items-center pb-0">
          {/* GitBuddyとGitHubの連携表示 */}
          <div className="mb-3.5 flex items-center justify-center gap-2 rounded-full bg-white/30 px-2.5 py-1.5 backdrop-blur-[3px] sm:gap-3.5 sm:px-5">
            <div className="flex items-center gap-2">
              <Image
                src="/images/team_icon.png"
                alt="GitBuddy"
                width={52}
                height={52}
                className="h-[38px] w-[38px] object-contain drop-shadow-[0_3px_6px_rgba(0,0,0,0.15)] sm:h-[52px] sm:w-[52px]"
              />
              <span className="text-[1.25rem] font-black text-blue-700 [text-shadow:0_2px_0_#fff,0_-2px_0_#fff,2px_0_0_#fff,-2px_0_0_#fff,0_4px_10px_rgba(29,78,216,0.25)] sm:text-[clamp(1.5rem,3vw,2.1rem)]">
                GitBuddy
              </span>
            </div>

            <div
              className="flex items-center justify-center text-blue-600 drop-shadow-[0_0_6px_#ffffff]"
              aria-hidden="true"
            >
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

            <div className="flex items-center gap-2">
              <svg
                className="h-8 w-8 text-green-700 drop-shadow-[0_2px_4px_rgba(255,255,255,0.9)] sm:h-11 sm:w-11"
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

              <span className="text-[1.25rem] font-black text-slate-800 [text-shadow:0_2px_0_#fff,0_-2px_0_#fff,2px_0_0_#fff,-2px_0_0_#fff] sm:text-[clamp(1.5rem,3vw,2.1rem)]">
                GitHub
              </span>
            </div>
          </div>

          {/* 連携ボタンカード */}
          <div className="w-full rounded-3xl bg-white/[0.88] px-3 pb-3 pt-4 shadow-[0_8px_24px_rgba(15,23,42,0.12),0_0_0_1px_rgba(255,255,255,0.9)] backdrop-blur-md sm:px-6 sm:pb-3 sm:pt-[18px]">
            <a
              href="/api/github/authorize"
              className="mx-auto flex h-[52px] w-full max-w-[440px] cursor-pointer items-center justify-center gap-3 rounded-full bg-gradient-to-r from-green-600 to-gray-800 text-[1.05rem] font-extrabold tracking-[0.03em] text-white no-underline shadow-[0_6px_16px_rgba(21,128,61,0.3),inset_0_2px_1px_rgba(255,255,255,0.25)] transition duration-150 ease-in-out hover:-translate-y-0.5 hover:shadow-[0_10px_22px_rgba(21,128,61,0.4)] active:translate-y-0 sm:h-[58px] sm:text-[1.25rem]"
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
            </a>

            <p className="mb-0 mt-2.5 text-[0.65rem] font-bold text-slate-700 sm:text-[0.78rem]">
              ※外部サイト（GitHub）へ遷移します。連携は GitHub
              の設定画面から解除できます
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
