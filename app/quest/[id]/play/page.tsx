"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Layout } from "@/components/Layout";

const COMPLETED_QUESTS_STORAGE_KEY = "gitbuddy_completed_quests";

type CharacterName = "カイ" | "アキ" | "ミナ" | "レン";

type MissionStep = {
  instruction: string;
  mentor: CharacterName;
  mentorAdvice: string;
  placeholder: string;
  expectedPatterns: RegExp[];
  terminalOutput: string[];
};

type QuestData = {
  id: string;
  number: string;
  chapter: string;
  title: string;
  theme: string;
  goal: string;
  isFinal?: boolean;
  steps: MissionStep[];
};

// 全9話のストーリー台本に完全準拠した実践ミッションデータ
const QUESTS_DATA: Record<string, QuestData> = {
  "1": {
    id: "1",
    number: "01",
    chapter: "第1章：GitとGitHubの基礎",
    title: "始まりのプロジェクト",
    theme: "Git・GitHub・リポジトリ",
    goal: "基本概念を理解",
    steps: [
      {
        instruction:
          "自分のパソコン上のフォルダをGitで管理できるように、新しいローカルリポジトリを初期化しよう！",
        mentor: "アキ",
        mentorAdvice:
          "最初は git init でこのフォルダにGitのセーブ機能（リポジトリ）を作るよ！",
        placeholder: "git init",
        expectedPatterns: [/^git\s+init$/i],
        terminalOutput: [
          "Initialized empty Git repository in /home/gitbuddy/festival-app/.git/",
          "✓ ローカルリポジトリの作成が完了しました！",
        ],
      },
      {
        instruction:
          "GitHub上に作成したリモートリポジトリ（origin）を、自分のリポジトリに紐付けよう！",
        mentor: "カイ",
        mentorAdvice:
          "クラウドのセーブデータ置き場（リモートリポジトリ）を git remote add origin <URL> で登録しろ。",
        placeholder: "git remote add origin https://github.com/team/festival-app.git",
        expectedPatterns: [/^git\s+remote\s+add\s+origin\s+\S+$/i],
        terminalOutput: [
          "✓ リモートリポジトリ 'origin' を登録しました。",
        ],
      },
    ],
  },
  "2": {
    id: "2",
    number: "02",
    chapter: "第1章：GitとGitHubの基礎",
    title: "開発の記録",
    theme: "add・commit・status",
    goal: "変更履歴を残せる",
    steps: [
      {
        instruction:
          "まずは現在の作業フォルダでどのファイルが変更されているか、状態を確認しよう！",
        mentor: "アキ",
        mentorAdvice:
          "状態を確認するコマンドは git status だよ。まずは今の状況を見るクセをつけよう！",
        placeholder: "git status",
        expectedPatterns: [/^git\s+status$/i],
        terminalOutput: [
          "On branch main",
          "Changes not staged for commit:",
          "  modified:   index.html",
        ],
      },
      {
        instruction:
          "修正した index.html をステージングエリアに追加しよう！（すべて追加する git add . でもOK）",
        mentor: "アキ",
        mentorAdvice:
          "記録したいファイルを git add index.html（または git add .）でステージングエリアに選ぶよ！",
        placeholder: "git add index.html",
        expectedPatterns: [/^git\s+add\s+(\.|index\.html|-A)$/i],
        terminalOutput: [
          "✓ index.html をステージングエリアに追加しました。",
        ],
      },
      {
        instruction:
          "変更内容が分かるメッセージを添えて、リポジトリに変更履歴を確定（コミット）させよう！",
        mentor: "アキ",
        mentorAdvice:
          'git commit -m "トップページ修正" のように -m の後ろにメッセージを付けて確定させよう！',
        placeholder: 'git commit -m "トップページを修正"',
        expectedPatterns: [/^git\s+commit\s+-m\s+["'].+["']$/i],
        terminalOutput: [
          "[main 1a2b3c4] トップページを修正",
          " 1 file changed, 12 insertions(+), 2 deletions(-)",
        ],
      },
    ],
  },
  "3": {
    id: "3",
    number: "03",
    chapter: "第1章：GitとGitHubの基礎",
    title: "仲間とつながる場所",
    theme: "clone・push・pull",
    goal: "リモートと同期できる",
    steps: [
      {
        instruction:
          "作業を始める前に、仲間が更新した最新のデータをGitHubから自分のPCに取り込もう！",
        mentor: "アキ",
        mentorAdvice:
          "作業前には必ず git pull（または git pull origin main）で最新の状態と同期しようね！",
        placeholder: "git pull origin main",
        expectedPatterns: [/^git\s+pull(\s+origin\s+main)?$/i],
        terminalOutput: [
          "From https://github.com/team/festival-app",
          " * branch            main       -> FETCH_HEAD",
          "Already up to date.",
        ],
      },
      {
        instruction:
          "完成したログイン画面のコミット履歴を、GitHubの main ブランチへ送信しよう！",
        mentor: "レン",
        mentorAdvice:
          "自分の変更履歴をリモートへ送信するには git push origin main を実行するんだ。",
        placeholder: "git push origin main",
        expectedPatterns: [/^git\s+push(\s+-u)?\s+origin\s+main$/i],
        terminalOutput: [
          "Enumerating objects: 5, done.",
          "To https://github.com/team/festival-app.git",
          "   1a2b3c4..5d6e7f8  main -> main",
        ],
      },
    ],
  },
  "4": {
    id: "4",
    number: "04",
    chapter: "第2章：チーム開発への挑戦",
    title: "交差する開発",
    theme: "branch・switch・merge",
    goal: "作業を分離できる",
    steps: [
      {
        instruction:
          "main ブランチに直接手を加えないよう、自分専用の作業ブランチ「feature/button」を作成しよう！",
        mentor: "レン",
        mentorAdvice:
          "git branch feature/button で新しい枝（ブランチ）を作成できるぞ。",
        placeholder: "git branch feature/button",
        expectedPatterns: [/^git\s+branch\s+feature\/button$/i],
        terminalOutput: [
          "✓ ブランチ 'feature/button' を作成しました。",
        ],
      },
      {
        instruction:
          "作成した「feature/button」ブランチへ作業場所を移動しよう！",
        mentor: "レン",
        mentorAdvice:
          "ブランチの切り替えには git switch feature/button（または git checkout feature/button）を使う。",
        placeholder: "git switch feature/button",
        expectedPatterns: [/^git\s+(switch|checkout)\s+feature\/button$/i],
        terminalOutput: [
          "Switched to branch 'feature/button'",
        ],
      },
      {
        instruction:
          "作業が完了し main ブランチに戻った状態で、feature/button の変更を main に統合しよう！",
        mentor: "レン",
        mentorAdvice:
          "統合したいブランチ名を指定して git merge feature/button を実行するんだ。",
        placeholder: "git merge feature/button",
        expectedPatterns: [/^git\s+merge\s+feature\/button$/i],
        terminalOutput: [
          "Updating 5d6e7f8..9a0b1c2",
          "Fast-forward",
          " app.js | 4 ++--",
        ],
      },
    ],
  },
  "5": {
    id: "5",
    number: "05",
    chapter: "第2章：チーム開発への挑戦",
    title: "開発の衝突",
    theme: "コンフリクト",
    goal: "競合を解決できる",
    steps: [
      {
        instruction:
          "マージ時にコンフリクトが発生！まずはどのファイルで競合が起きているか状態を確認しろ！",
        mentor: "カイ",
        mentorAdvice:
          "慌てるな。まずは git status を打って unmerged paths（競合ファイル）を確認しろ。",
        placeholder: "git status",
        expectedPatterns: [/^git\s+status$/i],
        terminalOutput: [
          "On branch main",
          "Unmerged paths:",
          "  both modified:   app.js",
        ],
      },
      {
        instruction:
          "<<<<<<< HEAD や ======= の記号を消して正しいコードに修正した！競合解決を記録するためステージングに追加しろ！",
        mentor: "カイ",
        mentorAdvice:
          "不要なマーカー記号を消して保存したら、git add app.js（または git add .）で解決済みをマークしろ。",
        placeholder: "git add app.js",
        expectedPatterns: [/^git\s+add\s+(app\.js|\.)$/i],
        terminalOutput: [
          "✓ app.js のコンフリクト解消をステージングしました。",
        ],
      },
      {
        instruction:
          "コンフリクトを解決した履歴をコミットしてマージを完了させろ！",
        mentor: "カイ",
        mentorAdvice:
          'git commit -m "コンフリクトを解決" でコミットすれば競合解決の完了だ。',
        placeholder: 'git commit -m "コンフリクトを解決"',
        expectedPatterns: [/^git\s+commit(\s+-m\s+["'].+["'])?$/i],
        terminalOutput: [
          "[main 3e4f5a6] コンフリクトを解決",
          "✓ コンフリクトが正常に解決されました！",
        ],
      },
    ],
  },
  "6": {
    id: "6",
    number: "06",
    chapter: "第2章：チーム開発への挑戦",
    title: "コードを提出せよ",
    theme: "Pull Request・レビュー",
    goal: "変更を提出できる",
    steps: [
      {
        instruction:
          "Pull Request を作成する前に、作業ブランチ「feature/login」をGitHubへプッシュしよう！",
        mentor: "レン",
        mentorAdvice:
          "まずは自分のブランチを git push origin feature/login でGitHub上にアップロードするんだ。",
        placeholder: "git push origin feature/login",
        expectedPatterns: [/^git\s+push(\s+-u)?\s+origin\s+feature\/login$/i],
        terminalOutput: [
          "To https://github.com/team/festival-app.git",
          " * [new branch]      feature/login -> feature/login",
        ],
      },
      {
        instruction:
          "PRの説明文に「Issue #12 を自動で閉じる」ためのキーワードを記述しよう！（Closes #12）",
        mentor: "レン",
        mentorAdvice:
          "PRの説明欄に Closes #12 と書くと、マージ時に該当のIssueも自動でクローズされるぞ。",
        placeholder: "Closes #12",
        expectedPatterns: [/^closes\s+#12$/i],
        terminalOutput: [
          "✓ Pull Request #15 を作成しました（Linked: Issue #12）",
          "✓ カイから Approve（LGTM）を受け取りました！",
        ],
      },
    ],
  },
  "7": {
    id: "7",
    number: "07",
    chapter: "第3章：一人前の開発者へ",
    title: "開発チームの司令塔",
    theme: "Issue・Projects・Flow",
    goal: "チーム開発を管理できる",
    steps: [
      {
        instruction:
          "GitHub Flow の第一歩！Issue #20「ランキングAPI実装」の作業用ブランチ「feature/ranking」を作成して切り替えよう！",
        mentor: "レン",
        mentorAdvice:
          "git switch -c feature/ranking（または git checkout -b feature/ranking）なら作成と移動を同時に行えるぞ。",
        placeholder: "git switch -c feature/ranking",
        expectedPatterns: [/^git\s+(switch\s+-c|checkout\s+-b)\s+feature\/ranking$/i],
        terminalOutput: [
          "Switched to a new branch 'feature/ranking'",
          "✓ GitHub Projects のステータスが「In Progress」に移動しました。",
        ],
      },
      {
        instruction:
          "実装したAPIコードをステージング・コミット後、リモートブランチへプッシュしてPRの準備を整えよう！",
        mentor: "レン",
        mentorAdvice:
          "git push origin feature/ranking でGitHubへ送信し、レビュー依頼へ進もう。",
        placeholder: "git push origin feature/ranking",
        expectedPatterns: [/^git\s+push(\s+-u)?\s+origin\s+feature\/ranking$/i],
        terminalOutput: [
          " * [new branch]      feature/ranking -> feature/ranking",
          "✓ チーム開発フローが正常に確立されました！",
        ],
      },
    ],
  },
  "8": {
    id: "8",
    number: "08",
    chapter: "第3章：一人前の開発者へ",
    title: "予期せぬエラー",
    theme: "log・diff・restore等",
    goal: "トラブルに対応できる",
    steps: [
      {
        instruction:
          "アプリが真っ白になって起動しない！まずは過去のコミット履歴を調べて原因のコミットIDを特定しろ！",
        mentor: "カイ",
        mentorAdvice:
          "履歴一覧を表示する git log（または git log --oneline）で直近のコミットを確認しろ！",
        placeholder: "git log --oneline",
        expectedPatterns: [/^git\s+log(\s+--oneline)?$/i],
        terminalOutput: [
          "9f8e7d6 (HEAD -> main) バグ混入コミット",
          "5c4b3a2 正常動作していた最終コミット",
        ],
      },
      {
        instruction:
          "まだコミットしていない作業中のミスファイル config.js を、直前の状態に安全に戻そう！",
        mentor: "カイ",
        mentorAdvice:
          "コミット前の作業ミスを取り消すには git restore config.js を使うんだ。",
        placeholder: "git restore config.js",
        expectedPatterns: [/^git\s+restore\s+config\.js$/i],
        terminalOutput: [
          "✓ config.js を直前のコミット状態に復元しました。",
        ],
      },
      {
        instruction:
          "すでにプッシュ済みのバグコミット（9f8e7d6）を、履歴を消さずに安全な新しいコミットで打ち消そう！",
        mentor: "アキ",
        mentorAdvice:
          "チーム開発では過去の履歴を消す reset ではなく、git revert 9f8e7d6 で打ち消すのが鉄則だよ！",
        placeholder: "git revert 9f8e7d6",
        expectedPatterns: [/^git\s+revert\s+9f8e7d6$/i],
        terminalOutput: [
          "[main 7a8b9c0] Revert \"バグ混入コミット\"",
          "✓ アプリが正常に復旧しました！",
        ],
      },
    ],
  },
  "9": {
    id: "9",
    number: "09",
    chapter: "第3章：一人前の開発者へ（最終試験）",
    title: "僕たちの完成形",
    theme: "総合開発",
    goal: "一連の開発を実践できる",
    isFinal: true,
    steps: [
      {
        instruction:
          "【最終試験 1/3】main から最終統合ブランチ「feature/final-release」を作成して同時に切り替えろ！",
        mentor: "レン",
        mentorAdvice:
          "git switch -c feature/final-release で作業用ブランチを切って移動するんだ。",
        placeholder: "git switch -c feature/final-release",
        expectedPatterns: [
          /^git\s+(switch\s+-c|checkout\s+-b)\s+feature\/final-release$/i,
        ],
        terminalOutput: [
          "Switched to a new branch 'feature/final-release'",
        ],
      },
      {
        instruction:
          "【最終試験 2/3】すべての変更ファイルをステージングに追加しよう！（git add .）",
        mentor: "アキ",
        mentorAdvice:
          "これまで通り基本に忠実に！git add . で全ファイルをステージングに載せよう。",
        placeholder: "git add .",
        expectedPatterns: [/^git\s+add\s+(\.|-A)$/i],
        terminalOutput: [
          "✓ 全ファイルの変更をステージングしました。",
        ],
      },
      {
        instruction:
          "【最終試験 3/3】最終ブランチをGitHubへプッシュして、チームの集大成を提出しろ！",
        mentor: "カイ",
        mentorAdvice:
          "git push origin feature/final-release で俺たちの完成形を提出しろ！",
        placeholder: "git push origin feature/final-release",
        expectedPatterns: [
          /^git\s+push(\s+-u)?\s+origin\s+feature\/final-release$/i,
        ],
        terminalOutput: [
          "To https://github.com/team/festival-app.git",
          " * [new branch]      feature/final-release -> feature/final-release",
          "★ ビルド成功！学園祭アプリがついに完成しました！",
        ],
      },
    ],
  },
};

const CHARACTER_STYLES: Record<
  CharacterName,
  { badgeBg: string; badgeText: string; role: string }
> = {
  カイ: {
    badgeBg: "bg-indigo-100",
    badgeText: "text-indigo-800",
    role: "GitHub・チーム開発担当",
  },
  アキ: {
    badgeBg: "bg-sky-100",
    badgeText: "text-sky-800",
    role: "Gitの基本担当",
  },
  ミナ: {
    badgeBg: "bg-pink-100",
    badgeText: "text-pink-800",
    role: "初心者仲間",
  },
  レン: {
    badgeBg: "bg-slate-200",
    badgeText: "text-slate-800",
    role: "チーム開発統率",
  },
};

function QuestPlayContent() {
  const params = useParams();
  const router = useRouter();
  const questId = typeof params?.id === "string" ? params.id : "1";

  const quest = QUESTS_DATA[questId] ?? QUESTS_DATA["1"];

  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [commandInput, setCommandInput] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showMentorHint, setShowMentorHint] = useState(false);
  const [terminalLogs, setTerminalLogs] = useState<
    { command: string; outputs: string[] }[]
  >([]);

  const currentStep = quest.steps[currentStepIndex];
  const isLastStep = currentStepIndex === quest.steps.length - 1;

  // クリア時の保存と遷移処理
  const completeAndRedirect = () => {
    try {
      const saved = window.localStorage.getItem(COMPLETED_QUESTS_STORAGE_KEY);
      const parsed = saved ? JSON.parse(saved) : [];
      const nextCompleted = Array.isArray(parsed)
        ? Array.from(new Set([...parsed.map(String), quest.id]))
        : [quest.id];
      window.localStorage.setItem(
        COMPLETED_QUESTS_STORAGE_KEY,
        JSON.stringify(nextCompleted)
      );
    } catch {
      // localStorage エラー時は遷移のみ続行
    }

    router.push(`/quest/${quest.id}/clear`);
  };

  // コマンド実行時の判定処理
  const handleRunCommand = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = commandInput.trim();
    if (!trimmed) {
      setErrorMessage("コマンドを入力してから実行してください。");
      return;
    }

    const isMatched = currentStep.expectedPatterns.some((pattern) =>
      pattern.test(trimmed)
    );

    if (!isMatched) {
      setErrorMessage(
        "コマンドが少し違うようです！下の「仲間のアドバイスを見る」や入力例を参考にしてみましょう。"
      );
      return;
    }

    // 正解時のログ追加
    setErrorMessage(null);
    setShowMentorHint(false);
    setTerminalLogs((prev) => [
      ...prev,
      { command: trimmed, outputs: currentStep.terminalOutput },
    ]);
    setCommandInput("");

    // 最終ステップなら少し間をおいてクリア画面へ、そうでなければ次のステップへ
    if (isLastStep) {
      setTimeout(() => {
        completeAndRedirect();
      }, 900);
    } else {
      setCurrentStepIndex((prev) => prev + 1);
    }
  };

  const mentorStyle = CHARACTER_STYLES[currentStep.mentor];

  return (
    <div className="max-w-[1000px] mx-auto space-y-5 text-[#1e3a8a]">
      {/* 上部ナビゲーション（一覧へ戻る・ストーリー確認・ヒントページ） */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Link
            href="/quest/1"
            className="px-4 py-2 rounded-full bg-white/90 hover:bg-white border border-blue-200 text-[#264b9e] text-[13px] font-extrabold shadow-xs transition"
          >
            ← クエスト一覧へ
          </Link>
          <Link
            href={`/quest/${quest.id}/story`}
            className="px-4 py-2 rounded-full bg-white/90 hover:bg-white border border-blue-200 text-[#3b5ea8] text-[13px] font-extrabold shadow-xs transition"
          >
            📖 ストーリーを見る
          </Link>
        </div>

        <Link
          href={`/quest/${quest.id}/hint`}
          className="px-4 py-2 rounded-full bg-amber-100 hover:bg-amber-200 border border-amber-300 text-amber-800 text-[13px] font-extrabold shadow-xs transition"
        >
          💡 ヒントページへ
        </Link>
      </div>

      {/* メインミッションカード */}
      <section className="bg-white/92 backdrop-blur-md rounded-[24px] border border-white shadow-[0_6px_24px_rgba(30,58,138,0.06)] p-6 sm:p-7 space-y-5">
        {/* ヘッダー情報 */}
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-blue-100 pb-4">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span
                className={`px-3 py-0.5 rounded-full text-[12px] font-black ${
                  quest.isFinal
                    ? "bg-amber-100 text-amber-800"
                    : "bg-[#e3edff] text-[#2b5bc4]"
                }`}
              >
                {quest.isFinal
                  ? `Final Quest：${quest.theme}`
                  : `Quest ${quest.number}：${quest.theme}`}
              </span>
              <span className="text-[12px] font-bold text-[#5a75ab]">
                {quest.chapter}
              </span>
            </div>
            <h2 className="text-[24px] sm:text-[28px] font-black text-[#1e3a8a] leading-tight">
              第{quest.number}話「{quest.title}」
            </h2>
          </div>

          <div className="px-4 py-2 rounded-2xl bg-[#f4f8ff] border border-blue-100 text-[12.5px] font-extrabold text-[#3b5ea8]">
            達成ゴール：{quest.goal}
          </div>
        </div>

        {/* ステップ進行インジケーター */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-[12.5px] font-extrabold text-[#3b5ea8]">
            <span>
              ミッション進行度：ステップ {currentStepIndex + 1} /{" "}
              {quest.steps.length}
            </span>
            <span>
              {Math.round(
                ((terminalLogs.length) / quest.steps.length) * 100
              )}
              % 完了
            </span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-[#e2eaf9] overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#5c96fa] to-[#427ef0] transition-all duration-500"
              style={{
                width: `${(terminalLogs.length / quest.steps.length) * 100}%`,
              }}
            />
          </div>
        </div>

        {/* 現在のステップ指示ボックス */}
        <div className="bg-gradient-to-r from-[#f4f8ff] to-[#ebf2ff] border border-blue-200/80 rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[13px] font-black text-[#264b9e]">
              <span className="w-6 h-6 rounded-full bg-[#4b86f6] text-white text-[12px] flex items-center justify-center">
                {currentStepIndex + 1}
              </span>
              現在のミッション
            </span>

            <button
              type="button"
              onClick={() => setShowMentorHint((prev) => !prev)}
              className="text-[12px] font-extrabold text-[#3b76f6] hover:underline cursor-pointer"
            >
              {showMentorHint
                ? "アドバイスを閉じる"
                : `💬 ${currentStep.mentor}のアドバイスを見る`}
            </button>
          </div>

          <p className="text-[15.5px] font-extrabold text-[#1e3a8a] leading-relaxed">
            {currentStep.instruction}
          </p>

          {/* キャラクターの吹き出しアドバイス（開閉式） */}
          {showMentorHint && (
            <div className="bg-white/95 border border-blue-200 rounded-xl p-3.5 flex items-start gap-3 animate-fadeIn">
              <span
                className={`px-2.5 py-1 rounded-lg text-[11.5px] font-black shrink-0 ${mentorStyle.badgeBg} ${mentorStyle.badgeText}`}
              >
                {currentStep.mentor}
              </span>
              <div className="text-[13px] font-bold text-[#1e3a8a] leading-relaxed">
                <p>{currentStep.mentorAdvice}</p>
                <p className="text-[11.5px] text-[#5a75ab] mt-1">
                  コマンド例：
                  <code className="bg-[#f1f6ff] px-2 py-0.5 rounded border border-blue-200 text-[#2b5bc4] font-mono">
                    {currentStep.placeholder}
                  </code>
                </p>
              </div>
            </div>
          )}
        </div>

        {/* ターミナル実行エリア */}
        <form onSubmit={handleRunCommand} className="space-y-4">
          <div className="rounded-2xl bg-[#0f172a] p-5 text-slate-100 font-mono text-[13.5px] shadow-inner space-y-3 min-h-[190px] flex flex-col justify-between">
            <div className="space-y-2.5">
              {/* ターミナルヘッダー */}
              <div className="flex items-center justify-between border-b border-slate-800 pb-2 text-xs text-slate-400">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                  <span className="ml-1 font-sans font-bold">
                    GitBuddy Terminal — ~/festival-app
                  </span>
                </div>
                <span className="text-[11px] text-slate-500">bash</span>
              </div>

              {/* 実行済みコマンドの履歴ログ */}
              {terminalLogs.map((log, index) => (
                <div key={index} className="space-y-1">
                  <div className="flex items-center gap-2 text-emerald-300">
                    <span className="text-emerald-400 font-bold">$</span>
                    <span>{log.command}</span>
                  </div>
                  {log.outputs.map((line, i) => (
                    <div key={i} className="text-slate-300 pl-4 text-[12.5px]">
                      {line}
                    </div>
                  ))}
                </div>
              ))}
            </div>

            {/* コマンド入力行 */}
            {terminalLogs.length < quest.steps.length && (
              <div className="flex items-center gap-2 pt-2 border-t border-slate-800/80">
                <span className="text-emerald-400 font-bold">$</span>
                <input
                  type="text"
                  value={commandInput}
                  onChange={(e) => setCommandInput(e.target.value)}
                  placeholder="ここにGitコマンドを入力..."
                  autoFocus
                  className="flex-1 bg-transparent text-white placeholder-slate-500 focus:outline-none"
                />
              </div>
            )}
          </div>

          {/* エラーフィードバック表示 */}
          {errorMessage && (
            <div className="px-4 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-[13px] font-extrabold text-rose-600">
              {errorMessage}
            </div>
          )}

          {/* 実行ボタン群 */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <button
              type="button"
              onClick={() => setCommandInput(currentStep.placeholder)}
              className="px-4 py-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 text-[12.5px] font-extrabold transition cursor-pointer"
            >
              入力例をセットする
            </button>

            <button
              type="submit"
              disabled={terminalLogs.length >= quest.steps.length}
              className="px-7 py-3 rounded-full bg-gradient-to-b from-[#669efa] to-[#427ef0] hover:from-[#5491f7] hover:to-[#336fe0] disabled:opacity-50 text-white font-extrabold text-[15px] shadow-[0_4px_14px_rgba(66,126,240,0.38)] transition cursor-pointer"
            >
              {isLastStep
                ? "コマンドを実行してクエストクリア →"
                : "コマンドを実行する →"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

export default function QuestPlayPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#edf3fe]" />}>
      <Layout>
        <Suspense
          fallback={
            <div className="p-8 text-center font-bold text-[#264b9e]">
              クエストを読み込み中...
            </div>
          }
        >
          <QuestPlayContent />
        </Suspense>
      </Layout>
    </Suspense>
  );
}