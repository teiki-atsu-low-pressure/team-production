"use client";

import React, { useState, useEffect, useRef, Suspense } from "react";
import { notFound, useParams, useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { Layout } from "../../../../components/Layout";
import type { QuestCheckResult } from "@/lib/quest-check";
import { useAuth } from "@clerk/nextjs";
import { getUserStorageKey } from "@/lib/user-storage";
import LoadingScreen from "@/components/LoadingScreen";
import QuestProgressGuard from "@/components/QuestProgressGuard";

// ★ キャラクターごとの画像と顔アップ位置をここで一括管理（全話共通）
const CHARACTER_CONFIG: Record<string, { image: string; avatarClass: string }> =
  {
    カイ: {
      image: "/images/kai/normal.png",
      avatarClass: "object-[72%_12%] scale-[2.25] origin-[72%_12%]",
    },
    アキ: {
      image: "/images/aki/normal.png",
      avatarClass: "object-[50%_14%] scale-[2.3] origin-[50%_14%]",
    },
    レン: {
      image: "/images/ren/normal.png",
      avatarClass: "object-[56%_12%] scale-[2.25] origin-[56%_12%]",
    },
    ミナ: {
      image: "/images/mina/normal.png",
      avatarClass: "object-[52%_18%] scale-[2.15] origin-[52%_18%]",
    },
  };

interface MissionStep {
  id: string;
  label: string;
  completed: boolean;
}

interface QuestSyncLog {
  timestamp: string;
  message: string;
  type: "info" | "success" | "error" | "command";
}
interface GitCommit {
  id: string;
  message: string;
  timestamp: string;
}

interface BranchState {
  committedFiles: Record<string, string>;
  pushedFiles: Record<string, string>;
  hasCommitted: boolean;
  hasPushed: boolean;
  hasPullRequest: boolean;
  commitHistory: GitCommit[];
}
interface QuestProgress {
  repoInfo: {
    owner: string;
    repo: string;
    url: string;
  } | null;
  activeFile: string;
  files: Record<string, string>;
  stagedFiles: Record<string, string> | null;
  committedFiles: Record<string, string>;
  pushedFiles: Record<string, string>;
  isDirty: boolean;
  dirtyFiles?: string[];
  currentBranch: string;
  branches?: Record<string, BranchState>;
  hasStaged: boolean;
  hasCommitted: boolean;
  hasPushed: boolean;
  hasPullRequest: boolean;
  commitHistory: GitCommit[];
  missions: MissionStep[];
  dialogue: string;
  logs: QuestSyncLog[];
}
const MAX_TERMINAL_LOGS = 300;
const getQuestStorageKey = (userId: string, questId: string) =>
  getUserStorageKey(userId, `gitbuddy_quest_progress_${questId}`);

interface QuestMasterItem {
  title: string;
  description: string;
  characterName: string;
  initialDialogue: string;
  repoCreatedDialogue: string;
  clearedDialogue: string;
  targetFile: string;
  sampleCode: string;
  initialMissions: string[];
}

const isRecord = (value: unknown): value is Record<string, unknown> => {
  return typeof value === "object" && value !== null && !Array.isArray(value);
};

const isFileMap = (
  value: unknown,
  targetFile: string,
): value is Record<string, string> => {
  return (
    isRecord(value) &&
    Object.hasOwn(value, targetFile) &&
    Object.values(value).every((content) => typeof content === "string")
  );
};
const areFilesEqual = (
  first: Record<string, string>,
  second: Record<string, string>,
): boolean => {
  const firstKeys = Object.keys(first);
  const secondKeys = Object.keys(second);

  return (
    firstKeys.length === secondKeys.length &&
    firstKeys.every((key) => first[key] === second[key])
  );
};
const isValidBranchName = (name: unknown): name is string => {
  return (
    typeof name === "string" &&
    /^[a-zA-Z0-9][a-zA-Z0-9._/-]*$/.test(name) &&
    !name.includes("..") &&
    !name.includes("//") &&
    name
      .split("/")
      .every(
        (part) =>
          part.length > 0 &&
          !part.startsWith(".") &&
          !part.endsWith(".") &&
          !part.endsWith(".lock"),
      )
  );
};

const isValidCommit = (value: unknown): value is GitCommit => {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.message === "string" &&
    typeof value.timestamp === "string"
  );
};

const isValidLog = (value: unknown): value is QuestSyncLog => {
  return (
    isRecord(value) &&
    typeof value.timestamp === "string" &&
    typeof value.message === "string" &&
    typeof value.type === "string" &&
    ["info", "success", "error", "command"].includes(value.type)
  );
};

const isQuestCompleted = (userId: string, questId: string): boolean => {
  try {
    const saved = window.localStorage.getItem(
      getUserStorageKey(userId, "gitbuddy_completed_quests"),
    );
    const completed: unknown = saved ? JSON.parse(saved) : [];

    return Array.isArray(completed) && completed.includes(questId);
  } catch {
    return false;
  }
};

const loadQuestProgress = (
  userId: string,
  questId: string,
): Partial<QuestProgress> | null => {
  try {
    const saved = window.localStorage.getItem(
      getQuestStorageKey(userId, questId),
    );

    if (!saved) return null;

    const parsed: unknown = JSON.parse(saved);

    if (!isRecord(parsed)) return null;

    const quest = QUEST_MASTER[questId];

    if (!quest) return null;

    if (
      !isFileMap(parsed.files, quest.targetFile) ||
      !isFileMap(parsed.committedFiles, quest.targetFile) ||
      !isFileMap(parsed.pushedFiles, quest.targetFile)
    ) {
      return null;
    }

    if (
      parsed.stagedFiles !== null &&
      !isFileMap(parsed.stagedFiles, quest.targetFile)
    ) {
      return null;
    }

    if (
      parsed.repoInfo !== null &&
      (!isRecord(parsed.repoInfo) ||
        typeof parsed.repoInfo.owner !== "string" ||
        typeof parsed.repoInfo.repo !== "string" ||
        typeof parsed.repoInfo.url !== "string" ||
        !parsed.repoInfo.owner ||
        !parsed.repoInfo.repo ||
        parsed.repoInfo.url !==
          `https://github.com/${parsed.repoInfo.owner}/${parsed.repoInfo.repo}`)
    ) {
      return null;
    }

    if (!isValidBranchName(parsed.currentBranch)) {
      return null;
    }

    if (
      typeof parsed.hasCommitted !== "boolean" ||
      typeof parsed.hasPushed !== "boolean" ||
      typeof parsed.hasPullRequest !== "boolean"
    ) {
      return null;
    }

    if (
      parsed.hasPushed &&
      (!parsed.hasCommitted ||
        !areFilesEqual(parsed.committedFiles, parsed.pushedFiles))
    ) {
      return null;
    }

    if (parsed.branches !== undefined) {
      if (
        !isRecord(parsed.branches) ||
        !Object.hasOwn(parsed.branches, "main") ||
        !Object.hasOwn(parsed.branches, parsed.currentBranch)
      ) {
        return null;
      }

      for (const [name, branch] of Object.entries(parsed.branches)) {
        if (
          !isValidBranchName(name) ||
          !isRecord(branch) ||
          !isFileMap(branch.committedFiles, quest.targetFile) ||
          !isFileMap(branch.pushedFiles, quest.targetFile) ||
          typeof branch.hasCommitted !== "boolean" ||
          typeof branch.hasPushed !== "boolean" ||
          typeof branch.hasPullRequest !== "boolean" ||
          (branch.commitHistory !== undefined &&
            (!Array.isArray(branch.commitHistory) ||
              !branch.commitHistory.every(isValidCommit)))
        ) {
          return null;
        }
      }
    }

    if (
      !Array.isArray(parsed.missions) ||
      parsed.missions.length !== quest.initialMissions.length ||
      !parsed.missions.every(
        (mission, index) =>
          isRecord(mission) &&
          mission.id === `m-${index}` &&
          mission.label === quest.initialMissions[index] &&
          typeof mission.completed === "boolean",
      )
    ) {
      return null;
    }

    const progress = parsed as unknown as Partial<QuestProgress>;

    progress.hasStaged = parsed.stagedFiles !== null;

    progress.dirtyFiles = Array.isArray(parsed.dirtyFiles)
      ? parsed.dirtyFiles.filter(
          (name): name is string => typeof name === "string",
        )
      : undefined;

    progress.commitHistory = Array.isArray(parsed.commitHistory)
      ? parsed.commitHistory.filter(isValidCommit)
      : undefined;

    progress.logs = Array.isArray(parsed.logs)
      ? parsed.logs.filter(isValidLog).slice(-MAX_TERMINAL_LOGS)
      : [];

    return progress;
  } catch {
    return null;
  }
};

const getChangedFiles = (
  before: Record<string, string>,
  after: Record<string, string>,
): string[] => {
  const fileNames = new Set([...Object.keys(before), ...Object.keys(after)]);

  return [...fileNames].filter(
    (fileName) => before[fileName] !== after[fileName],
  );
};

const createFileDiff = (
  before: Record<string, string>,
  after: Record<string, string>,
): string => {
  const changedFiles = getChangedFiles(before, after);

  if (changedFiles.length === 0) {
    return "変更はありません。";
  }

  return changedFiles
    .map((fileName) => {
      const oldLines = before[fileName]?.split("\n") ?? [];
      const newLines = after[fileName]?.split("\n") ?? [];

      let start = 0;

      while (
        start < oldLines.length &&
        start < newLines.length &&
        oldLines[start] === newLines[start]
      ) {
        start++;
      }

      let oldEnd = oldLines.length;
      let newEnd = newLines.length;

      while (
        oldEnd > start &&
        newEnd > start &&
        oldLines[oldEnd - 1] === newLines[newEnd - 1]
      ) {
        oldEnd--;
        newEnd--;
      }

      return [
        `diff --git a/${fileName} b/${fileName}`,
        `--- a/${fileName}`,
        `+++ b/${fileName}`,
        ...oldLines.slice(start, oldEnd).map((line) => `- ${line}`),
        ...newLines.slice(start, newEnd).map((line) => `+ ${line}`),
      ].join("\n");
    })
    .join("\n\n");
};
const isQuestCodeFixed = (
  questId: string,
  targetFiles: Record<string, string>,
): boolean => {
  if (questId === "5") {
    const code = targetFiles["style.css"] ?? "";

    if (
      code.includes("<<<<<<<") ||
      code.includes("=======") ||
      code.includes(">>>>>>>")
    ) {
      return false;
    }

    const cleanCode = code.replace(/\/\*[\s\S]*?\*\//g, "");

    const buttonRule = cleanCode.match(/\.btn-primary\s*\{([^{}]*)\}/);

    if (!buttonRule) return false;

    const declarations = buttonRule[1]
      .split(";")
      .map((value) => value.trim())
      .filter(Boolean);

    const backgroundColors = declarations.filter((value) =>
      /^background-color\s*:/i.test(value),
    );

    const textColors = declarations.filter((value) =>
      /^color\s*:/i.test(value),
    );

    return (
      backgroundColors.length === 1 &&
      /^background-color\s*:\s*#(?:ef4444|3b82f6)$/i.test(
        backgroundColors[0],
      ) &&
      textColors.length === 1 &&
      /^color\s*:\s*#ffffff$/i.test(textColors[0])
    );
  }

  if (questId === "8") {
    const code = targetFiles["index.html"] ?? "";

    const document = new DOMParser().parseFromString(code, "text/html");

    const app = document.querySelector("div#app");

    return (
      document.querySelectorAll("#app").length === 1 &&
      app !== null &&
      app.classList.contains("status-ok") &&
      document.querySelector(".status-error") === null &&
      (app.textContent ?? "").trim().length > 0
    );
  }

  return true;
};
const QUEST_MASTER: Record<string, QuestMasterItem> = {
  "1": {
    title: "第1章 第1話「始まりのプロジェクト」",
    description:
      "GitHubアカウントを使って、新しいリポジトリを作成しよう！下のボタンから練習用リポジトリを自動生成し、GitHub上でリポジトリを確認してください。",
    characterName: "カイ",
    initialDialogue:
      "よし、準備はできたな。\nさっそく練習用リポジトリを自動生成してみようぜ。",
    repoCreatedDialogue:
      "よし、GitHub上で練習用リポジトリが自動生成されたな。『GitHubでリポジトリを開く ↗』やターミナルで状態を確認して「提出する」を押そうぜ！",
    clearedDialogue:
      "ふん、まあ最初の一歩としては悪くない。次は実際に履歴を記録してもらうぞ。",
    targetFile: "README.md",
    sampleCode: `# GitBuddy 練習用プロジェクト\n\n第1話：リポジトリの作成と確認\nGitHub上でリポジトリが正しく作成されているか確認しよう！`,
    initialMissions: [
      "GitHubアカウントの連携",
      "練習用リポジトリの自動生成",
      "リポジトリの状態を確認する（git status 等）",
    ],
  },
  "2": {
    title: "第1章 第2話「開発の記録」",
    description:
      '中央のエディタでファイルを編集し、下のターミナルに git add . → git commit -m "update" → git push を入力して変更履歴を残してください。',
    characterName: "アキ",
    initialDialogue:
      "変更履歴を残す練習だよ！まずは練習用リポジトリを作って、エディタでコードを編集してみよう！",
    repoCreatedDialogue:
      'リポジトリの準備ができたね！中央のエディタで文字を編集したら、下のターミナルで git add . と git commit -m "更新"、git push を打ってみよう！',
    clearedDialogue:
      "完璧！ちゃんと変更履歴が残せてるね。これなら間違えても過去の記録に戻れるよ！",
    targetFile: "index.html",
    sampleCode: `<!DOCTYPE html>\n<html lang="ja">\n  <head>\n    <meta charset="UTF-8" />\n    <title>学園祭アプリ</title>\n  </head>\n  <body>\n    <h1>変更履歴を記録しよう！</h1>\n  </body>\n</html>`,
    initialMissions: [
      "練習用リポジトリを用意する",
      "ファイルを編集して git add / commit する",
      "git push でリモートへ変更を送信する",
    ],
  },
  "3": {
    title: "第1章 第3話「仲間とつながる場所」",
    description:
      "ローカルリポジトリとGitHub上のリモートリポジトリを同期（git pull / git push）してください。",
    characterName: "レン",
    initialDialogue:
      "リモートリポジトリとの同期を実践するぞ。まずは練習用リポジトリを生成しろ。",
    repoCreatedDialogue:
      "リポジトリが生成された。ターミナルで git pull を実行し、編集後に git add . / git commit / git push で同期しろ。",
    clearedDialogue:
      "よし、リモートとの同期が確認できた。これでチーム開発の土台が整ったな。",
    targetFile: "login.html",
    sampleCode: `<!-- ログイン画面ベース -->\n<div class="login-container">\n  <h2>学園祭アプリ ログイン</h2>\n</div>`,
    initialMissions: [
      "git pull で最新データを取り込む",
      "ファイルを編集してコミットする",
      "git push で変更をリモートへ送信する",
    ],
  },
  "4": {
    title: "第2章 第1話「交差する開発」",
    description:
      "mainブランチを汚さないよう、ターミナルで git switch -c feature-a（または git branch）を実行し、作業ブランチで変更をPushしてください。",
    characterName: "レン",
    initialDialogue:
      "全員が直接 main にプッシュすると作業が衝突する。自分専用のブランチを切って作業を分離しろ。",
    repoCreatedDialogue:
      "ターミナルで git switch -c feature-a と打って作業用ブランチを作成・移動し、編集後にコミット＆プッシュしろ。",
    clearedDialogue:
      "よし、綺麗に作業が分離できているな。これで互いの開発を邪魔せずに済む。",
    targetFile: "app.js",
    sampleCode: `// 作業用ブランチで機能を開発\nfunction initApp() {\n  console.log("Branch feature ready!");\n}`,
    initialMissions: [
      "デフォルト以外の作業用ブランチを作成する",
      "作業用ブランチでコミットを作成する",
      "作成したブランチをGitHubへ push する",
    ],
  },
  "5": {
    title: "第2章 第2話「開発の衝突」",
    description:
      "エディタ内のコンフリクトマーカー（<<<<<<< / ======= / >>>>>>>）を消して正しいコードに修正し、コミット・プッシュしてください。",
    characterName: "カイ",
    initialDialogue:
      "ついにコンフリクトを踏んだな。ビビるな、記号の意味を見極めて正しいコードに修正しろ！",
    repoCreatedDialogue:
      "エディタの <<<<<<< HEAD と >>>>>>> の不要な記号を消してコードを統合し、ターミナルでコミット＆プッシュしろ！",
    clearedDialogue:
      "…お前、前よりずっとマジになったな。競合を自力で解決できれば一人前だ。",
    targetFile: "style.css",
    sampleCode: `/* コンフリクトを解消して正しいスタイルに修正しよう */\n.btn-primary {\n<<<<<<< HEAD\n  background-color: #ef4444;\n=======\n  background-color: #3b82f6;\n>>>>>>> feature/button-color\n  color: #ffffff;\n}`,
    initialMissions: [
      "競合マーカー（<<<<<<< / >>>>>>>）を解消する",
      "正しいコードに修正してコミットする",
      "解消結果をリモートへ push する",
    ],
  },
  "6": {
    title: "第2章 第3話「コードを提出せよ」",
    description:
      "作業ブランチの変更を main ブランチへ取り込むため、コミット＆プッシュ後に Pull Request（gh pr create）を作成してください。",
    characterName: "カイ",
    initialDialogue:
      "人間の目を通さずに main へ混ぜるのは危険だ。Pull Request を作って俺たちに変更を提出しろ！",
    repoCreatedDialogue:
      "作業ブランチ（git switch -c fix-ui）でコミット＆プッシュしたら、GitHubまたは gh pr create で PR を作成しろ！",
    clearedDialogue: "コードの可読性も悪くない。LGTM（問題なし）だ！",
    targetFile: "feature.js",
    sampleCode: `// Pull Request 提出用コード\nexport function submitFeature() {\n  return "Ready for review!";\n}`,
    initialMissions: [
      "作業用ブランチにコミットを push する",
      "Pull Request（PR）を作成する",
      "PRの準備完了を確認する",
    ],
  },
  "7": {
    title: "第3章 第1話「開発チームの司令塔」",
    description:
      "GitHub Flow（ブランチ作成 → コミット＆プッシュ → PR作成）に沿ってタスクを進行・提出してください。",
    characterName: "レン",
    initialDialogue:
      "司令塔としての仕事だ。開発フローを回して、タスクを確実に形にしろ。",
    repoCreatedDialogue:
      "タスク用のブランチを切り（git switch -c task-7）、変更をプッシュして Pull Request を提出しろ。",
    clearedDialogue: "見事な采配だ。今のキミはチーム開発を管理できる存在だな。",
    targetFile: "ranking.js",
    sampleCode: `// ランキング機能APIタスク\nexport const getRanking = () => {\n  return [];\n};`,
    initialMissions: [
      "タスク用ブランチを作成する",
      "実装コミットを push する",
      "Pull Request を作成して提出する",
    ],
  },
  "8": {
    title: "第3章 第2話「予期せぬエラー」",
    description:
      "エディタ内の status-error を status-ok に修正し、安全な方法で復旧コミットをプッシュしてください。",
    characterName: "アキ",
    initialDialogue:
      "落ち着いて！git log や git diff で原因を調べて、安全な方法でアプリを復旧させよう！",
    repoCreatedDialogue:
      "index.html の status-error を status-ok に修正したら、新しいコミットを作って git push してね！",
    clearedDialogue:
      "動いた……！アプリが完全に復活したよ！トラブル対応もバッチリだね。",
    targetFile: "index.html",
    sampleCode: `<!-- バグ発生中：status-error を status-ok に修正しよう -->\n<div id="app" class="status-error">\n  <p>システムエラー発生中</p>\n</div>`,
    initialMissions: [
      "不具合の原因箇所を確認する",
      "status-error を status-ok に修正する",
      "復旧コミットをリモートへ push する",
    ],
  },
  "9": {
    title: "第3章 第3話「僕たちの完成形」",
    description:
      "これまでの総仕上げです。ブランチ作成、実装コミットのプッシュ、Pull Request作成までの一連の開発フローを実践してください。",
    characterName: "ミナ",
    initialDialogue:
      "私たちが作ったデザインと機能、ひとつに繋げよう！\nこれまでの全部の力を合わせて、いってらっしゃい！",
    repoCreatedDialogue:
      "リポジトリ準備OK！ブランチを作って、最後の機能をコミット＆プッシュして、PRを出そう！",
    clearedDialogue:
      "やったーーー！！アプリが完成したよ！会場のお客さんもみんな笑顔で使ってくれてるよ！",
    targetFile: "festival-app.js",
    sampleCode: `// 学園祭アプリ 完成版\nexport function launchFestivalApp() {\n  console.log("GitBuddy Festival App Launched!");\n}`,
    initialMissions: [
      "最終仕上げ用のブランチを作成する",
      "仕上げの実装をコミット＆push する",
      "完成版の Pull Request を提出する",
    ],
  },
};
export default function QuestPlayPage() {
  return (
    <Suspense fallback={<LoadingScreen />}>
      <QuestPlayRoute />
    </Suspense>
  );
}

function QuestPlayRoute() {
  const params = useParams();
  const { isLoaded, userId } = useAuth();
  const questId = params?.id;

  if (typeof questId !== "string" || !Object.hasOwn(QUEST_MASTER, questId)) {
    notFound();
  }

  if (!isLoaded || !userId) {
    return null;
  }

  return (
    <QuestProgressGuard questId={questId} mode="play">
      <QuestPlayContent
        key={`${userId}:${questId}`}
        questId={questId}
        userId={userId}
      />
    </QuestProgressGuard>
  );
}
function QuestPlayContent({
  questId,
  userId,
}: {
  questId: string;
  userId: string;
}) {
  const router = useRouter();

  const questNumber = Number(questId);
  const episodeNumber = ((questNumber - 1) % 3) + 1;
  const questLabel = `Quest ${String(episodeNumber).padStart(2, "0")}`;
  const quest = QUEST_MASTER[questId];

  // 全3章で実際の練習用リポジトリを生成する。
  const USE_MOCK_REPO_API = false;

  // クエストの達成判定は疑似ターミナルの操作結果を使用する。
  const USE_MOCK_QUEST_CHECK_API = true;

  const character =
    CHARACTER_CONFIG[quest.characterName] ?? CHARACTER_CONFIG["カイ"];
  const characterDialogue = (messages: Record<string, string>) =>
    messages[quest.characterName] ?? messages["カイ"];

  // クエスト進捗の読み込み完了フラグ
  const [isProgressLoaded, setIsProgressLoaded] = useState(false);

  // 現在の進捗を読み込み済みのクエストID
  const [loadedQuestId, setLoadedQuestId] = useState<string | null>(null);
  // 左ペイン（ミッション）の開閉状態
  const [isMissionCollapsed, setIsMissionCollapsed] = useState(false);

  const [repoInfo, setRepoInfo] = useState<{
    owner: string;
    repo: string;
    url: string;
  } | null>(null);
  const [isGeneratingRepo, setIsGeneratingRepo] = useState(false);
  const [isCheckingJudge, setIsCheckingJudge] = useState(false);
  const submissionLockRef = useRef(false);
  const isMountedRef = useRef(true);
  const clearTimerRef = useRef<number | null>(null);

  useEffect(() => {
    isMountedRef.current = true;

    return () => {
      isMountedRef.current = false;

      if (clearTimerRef.current !== null) {
        window.clearTimeout(clearTimerRef.current);
        clearTimerRef.current = null;
      }
    };
  }, []);

  // ★ VS Code風エディタで編集可能なファイル管理ステート
  const [activeFile, setActiveFile] = useState<string>(quest.targetFile);
  const [files, setFiles] = useState<Record<string, string>>(() => {
    const readmeContent = `# GitBuddy ${questLabel}
  ${quest.title}
  ${quest.description}`;

    if (quest.targetFile === "README.md") {
      return {
        "README.md": quest.sampleCode,
      };
    }

    return {
      [quest.targetFile]: quest.sampleCode,
      "README.md": readmeContent,
    };
  });
  const [dirtyFiles, setDirtyFiles] = useState<string[]>([]);
  const isDirty = dirtyFiles.includes(activeFile);
  const [stagedFiles, setStagedFiles] = useState<Record<string, string> | null>(
    null,
  );
  const [committedFiles, setCommittedFiles] = useState<Record<string, string>>({
    ...files,
  });
  const [pushedFiles, setPushedFiles] = useState<Record<string, string>>({
    ...files,
  });

  // ★ ターミナル入力・擬似Git状態管理
  const [commandInput, setCommandInput] = useState("");
  const [currentBranch, setCurrentBranch] = useState("main");
  const [branches, setBranches] = useState<Record<string, BranchState>>({
    main: {
      committedFiles: { ...files },
      pushedFiles: { ...files },
      hasCommitted: false,
      hasPushed: false,
      hasPullRequest: false,
      commitHistory: [],
    },
  });
  const [hasStaged, setHasStaged] = useState(false);
  const [hasCommitted, setHasCommitted] = useState(false);
  const [hasPushed, setHasPushed] = useState(false);
  const [hasPullRequest, setHasPullRequest] = useState(false);
  const [commitHistory, setCommitHistory] = useState<GitCommit[]>([]);
  const terminalEndRef = useRef<HTMLDivElement | null>(null);
  const terminalInputRef = useRef<HTMLInputElement | null>(null);

  const [missions, setMissions] = useState<MissionStep[]>(
    quest.initialMissions.map((label, idx) => ({
      id: `m-${idx}`,
      label,
      completed: false,
    })),
  );

  const [dialogue, setDialogue] = useState<string>(quest.initialDialogue);

  const [logs, setRawLogs] = useState<QuestSyncLog[]>([
    {
      timestamp: "09:30:00",
      message: `${questLabel} の実践画面を起動しました（エディタ編集・ターミナル入力が可能です）`,
      type: "info",
    },
  ]);
  const setLogs = (action: React.SetStateAction<QuestSyncLog[]>) => {
    setRawLogs((prev) => {
      const next = typeof action === "function" ? action(prev) : action;

      return next.slice(-MAX_TERMINAL_LOGS);
    });
  };

  // 保存されているクエスト進捗を復元
  useEffect(() => {
    // クエストごとの初期状態にリセット
    setRepoInfo(null);
    setActiveFile(quest.targetFile);

    const readmeContent = `# GitBuddy ${questLabel}

${quest.title}
${quest.description}`;

    const initialFiles: Record<string, string> =
      quest.targetFile === "README.md"
        ? { "README.md": quest.sampleCode }
        : {
            [quest.targetFile]: quest.sampleCode,
            "README.md": readmeContent,
          };

    setFiles(initialFiles);
    setStagedFiles(null);
    setCommittedFiles({ ...initialFiles });
    setPushedFiles({ ...initialFiles });
    setDirtyFiles([]);
    setCurrentBranch("main");
    setBranches({
      main: {
        committedFiles: { ...initialFiles },
        pushedFiles: { ...initialFiles },
        hasCommitted: false,
        hasPushed: false,
        hasPullRequest: false,
        commitHistory: [],
      },
    });
    setHasStaged(false);
    setHasCommitted(false);
    setHasPushed(false);
    setHasPullRequest(false);
    setCommitHistory([]);

    setMissions(
      quest.initialMissions.map((label, idx) => ({
        id: `m-${idx}`,
        label,
        completed: false,
      })),
    );

    setDialogue(quest.initialDialogue);

    setRawLogs([
      {
        timestamp: "09:30:00",
        message: `${questLabel} の実践画面を起動しました（エディタ編集・ターミナル入力が可能です）`,
        type: "info",
      },
    ]);

    const savedProgress = loadQuestProgress(userId, questId);

    // 旧デモモードのリポジトリ情報は復元しない。
    // エディターやミッションの進捗は維持する。
    if (
      savedProgress?.repoInfo &&
      savedProgress.repoInfo.owner === "gitbuddy-user" &&
      /^gitbuddy-quest-0[1-9]$/.test(savedProgress.repoInfo.repo)
    ) {
      savedProgress.repoInfo = null;
    }

    if (savedProgress) {
      if (savedProgress.repoInfo !== undefined) {
        setRepoInfo(savedProgress.repoInfo);
      }
      if (
        typeof savedProgress.activeFile === "string" &&
        Object.hasOwn(
          savedProgress.files ?? initialFiles,
          savedProgress.activeFile,
        )
      ) {
        setActiveFile(savedProgress.activeFile);
      }
      if (savedProgress.files !== undefined) {
        setFiles(savedProgress.files);
      }
      if (savedProgress.stagedFiles !== undefined) {
        setStagedFiles(savedProgress.stagedFiles);
      }
      if (savedProgress.committedFiles !== undefined) {
        setCommittedFiles(savedProgress.committedFiles);
      }
      if (savedProgress.pushedFiles !== undefined) {
        setPushedFiles(savedProgress.pushedFiles);
      }
      if (Array.isArray(savedProgress.dirtyFiles)) {
        setDirtyFiles(
          savedProgress.dirtyFiles.filter((fileName) =>
            Object.hasOwn(savedProgress.files ?? initialFiles, fileName),
          ),
        );
      } else if (savedProgress.isDirty === true) {
        const savedFile = savedProgress.activeFile ?? quest.targetFile;

        if (Object.hasOwn(savedProgress.files ?? initialFiles, savedFile)) {
          setDirtyFiles([savedFile]);
        }
      }
      if (savedProgress.currentBranch !== undefined) {
        setCurrentBranch(savedProgress.currentBranch);
      }
      if (savedProgress.branches !== undefined) {
        setBranches(
          Object.fromEntries(
            Object.entries(savedProgress.branches).map(([name, state]) => [
              name,
              {
                ...state,
                commitHistory: state.commitHistory ?? [],
              },
            ]),
          ),
        );
      } else {
        const savedBranch = savedProgress.currentBranch ?? "main";
        setBranches({
          main: {
            committedFiles: { ...initialFiles },
            pushedFiles: { ...initialFiles },
            hasCommitted: false,
            hasPushed: false,
            hasPullRequest: false,
            commitHistory: [],
          },
          [savedBranch]: {
            committedFiles: {
              ...(savedProgress.committedFiles ?? initialFiles),
            },
            pushedFiles: {
              ...(savedProgress.pushedFiles ?? initialFiles),
            },
            hasCommitted: savedProgress.hasCommitted ?? false,
            hasPushed: savedProgress.hasPushed ?? false,
            hasPullRequest: savedProgress.hasPullRequest ?? false,
            commitHistory: savedProgress.commitHistory ?? [],
          },
        });
      }

      setHasStaged(savedProgress.stagedFiles != null);
      if (savedProgress.hasCommitted !== undefined) {
        setHasCommitted(savedProgress.hasCommitted);
      }
      if (savedProgress.hasPushed !== undefined) {
        setHasPushed(savedProgress.hasPushed);
      }
      if (savedProgress.hasPullRequest !== undefined) {
        setHasPullRequest(savedProgress.hasPullRequest);
      }
      setCommitHistory(
        savedProgress.commitHistory ??
          savedProgress.branches?.[savedProgress.currentBranch ?? "main"]
            ?.commitHistory ??
          [],
      );
      if (savedProgress.missions !== undefined) {
        setMissions(savedProgress.missions);
      }
      if (!savedProgress.repoInfo) {
        setDialogue(quest.initialDialogue);
      } else {
        const savedMissions = savedProgress.missions ?? [];
        const nextMission = savedMissions.find((m) => !m.completed);

        if (
          savedMissions.length === 0 ||
          savedMissions.every((m) => !m.completed)
        ) {
          setDialogue(quest.repoCreatedDialogue);
        } else if (nextMission) {
          const messages: Record<string, string> = {
            カイ: `続きから始めるぞ。次は「${nextMission.label}」だ。`,
            アキ: `続きから始めよう！次は「${nextMission.label}」だよ！`,
            レン: `次は「${nextMission.label}」だ。`,
            ミナ: `おかえり！次は「${nextMission.label}」をやってみよう！`,
          };
          setDialogue(messages[quest.characterName] ?? messages["カイ"]);
        } else if (isQuestCompleted(userId, questId)) {
          setDialogue(quest.clearedDialogue);
        } else {
          const messages: Record<string, string> = {
            カイ: `すべてのミッションが終わっているぞ。「提出する」を押しな。`,
            アキ: `すべてのミッションが終わっているよ！提出しよう！`,
            レン: `全条件を達成している。提出しな。`,
            ミナ: `全部のミッションが終わってるよ！提出しようね！`,
          };
          setDialogue(messages[quest.characterName] ?? messages["カイ"]);
        }
      }
      if (Array.isArray(savedProgress.logs)) {
        setRawLogs(savedProgress.logs.slice(-MAX_TERMINAL_LOGS));
      }
    }

    setLoadedQuestId(questId);
    // 復元処理が完了したことを通知
    setIsProgressLoaded(true);
  }, [
    userId,
    questId,
    questLabel,
    quest.characterName,
    quest.description,
    quest.initialDialogue,
    quest.initialMissions,
    quest.repoCreatedDialogue,
    quest.clearedDialogue,
    quest.sampleCode,
    quest.targetFile,
    quest.title,
  ]);

  // クエストの進捗を自動保存
  useEffect(() => {
    // 保存データの読み込みが完了するまでは保存しない
    if (!isProgressLoaded || loadedQuestId !== questId) return;

    const progress: QuestProgress = {
      repoInfo,
      activeFile,
      files,
      stagedFiles,
      committedFiles,
      pushedFiles,
      isDirty: dirtyFiles.length > 0,
      dirtyFiles,
      currentBranch,
      branches: {
        ...branches,
        [currentBranch]: {
          committedFiles: { ...committedFiles },
          pushedFiles: { ...pushedFiles },
          hasCommitted,
          hasPushed,
          hasPullRequest,
          commitHistory: [...commitHistory],
        },
      },
      hasStaged,
      hasCommitted,
      hasPushed,
      hasPullRequest,
      commitHistory,
      missions,
      dialogue,
      logs,
    };

    try {
      window.localStorage.setItem(
        getQuestStorageKey(userId, questId),
        JSON.stringify(progress),
      );
    } catch (error) {
      console.error("クエスト進捗の保存に失敗しました:", error);
    }
  }, [
    userId,
    isProgressLoaded,
    questId,
    repoInfo,
    activeFile,
    files,
    stagedFiles,
    committedFiles,
    pushedFiles,
    dirtyFiles,
    currentBranch,
    branches,
    hasStaged,
    hasCommitted,
    hasPushed,
    hasPullRequest,
    commitHistory,
    missions,
    dialogue,
    logs,
    loadedQuestId,
  ]);

  // ログ追加時にターミナルを自動スクロール
  useEffect(() => {
    const terminalEnd = terminalEndRef.current;
    const terminal = terminalEnd?.parentElement;

    if (terminal) {
      terminal.scrollTop = terminal.scrollHeight;
    }
  }, [logs]);

  const completedCount = missions.filter((m) => m.completed).length;
  const getCurrentTime = () => new Date().toTimeString().split(" ")[0];

  // ミッションの特定ステップを完了にするヘルパー
  const completeMissionStep = (index: number) => {
    setMissions((prev) =>
      prev.map((m, idx) => (idx === index ? { ...m, completed: true } : m)),
    );
  };

  // クリア済みクエストIDを localStorage に保存するヘルパー
  const markQuestAsCompleted = (id: string) => {
    try {
      const saved = window.localStorage.getItem(
        getUserStorageKey(userId, "gitbuddy_completed_quests"),
      );
      const parsed = saved ? JSON.parse(saved) : [];
      const next = Array.from(
        new Set([
          ...(Array.isArray(parsed) ? parsed.map(String) : []),
          String(id),
        ]),
      );
      window.localStorage.setItem(
        getUserStorageKey(userId, "gitbuddy_completed_quests"),
        JSON.stringify(next),
      );

      window.dispatchEvent(new Event("gitbuddy-storage-sync"));
    } catch (error) {
      console.error("クリア情報の保存に失敗しました:", error);
      const storageError = new Error("クリア情報の保存に失敗しました。");
      storageError.name = "QuestStorageError";
      throw storageError;
    }
  };

  // エディタの文字変更ハンドラ
  const handleCodeChange = (newValue: string) => {
    if (!repoInfo || submissionLockRef.current || isCheckingJudge) {
      return;
    }

    const nextFiles = {
      ...files,
      [activeFile]: newValue,
    };

    setFiles(nextFiles);
    setDirtyFiles((prev) =>
      prev.includes(activeFile) ? prev : [...prev, activeFile],
    );

    if (["5", "8"].includes(questId) && activeFile === quest.targetFile) {
      const workingFixed = isQuestCodeFixed(questId, nextFiles);

      const committedFixed = isQuestCodeFixed(questId, committedFiles);

      const pushedFixed = isQuestCodeFixed(questId, pushedFiles);

      setMissions((prev) =>
        prev.map((m, idx) => {
          if (questId === "5") {
            if (idx === 0) {
              return { ...m, completed: workingFixed };
            }

            if (idx === 1) {
              return {
                ...m,
                completed: hasCommitted && committedFixed,
              };
            }
          }

          if (questId === "8" && idx === 1) {
            return { ...m, completed: workingFixed };
          }

          if (idx === 2) {
            return {
              ...m,
              completed: hasPushed && pushedFixed,
            };
          }

          return m;
        }),
      );
    }
  };

  // Ctrl+S / Cmd+S 保存ハンドラ
  const handleSaveFile = () => {
    if (!repoInfo || submissionLockRef.current || isCheckingJudge) {
      return;
    }
    setDirtyFiles((prev) => prev.filter((fileName) => fileName !== activeFile));
    setLogs((prev) => [
      ...prev,
      {
        timestamp: getCurrentTime(),
        message: `💾 ${activeFile} を保存しました`,
        type: "info",
      },
    ]);
  };

  // ★ ターミナルコマンド実行ハンドラ
  const handleCommandSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (submissionLockRef.current || isCheckingJudge) {
      return;
    }

    const rawCmd = commandInput.trim();
    if (!rawCmd) return;

    if (!repoInfo) {
      setDialogue(
        characterDialogue({
          カイ: "おいおい、まずは練習用リポジトリを作成しろ。",
          アキ: "まって！まずは練習用リポジトリを作成しよう！",
          レン: "先に練習用リポジトリを作成しろ。",
          ミナ: "すとっぷ！まずは練習用リポジトリを作成してね！",
        }),
      );
      setLogs((prev) => [
        ...prev,
        {
          timestamp: getCurrentTime(),
          message: "先に練習用リポジトリを作成してください。",
          type: "error",
        },
      ]);
      setCommandInput("");
      return;
    }
    setCommandInput("");
    const now = getCurrentTime();

    // 入力されたコマンドをログに表示
    setLogs((prev) => [
      ...prev,
      {
        timestamp: now,
        message: `PS C:\\GitBuddy\\${repoInfo?.repo ?? "my-project"}> ${rawCmd}`,
        type: "command",
      },
    ]);

    const cmd = rawCmd.toLowerCase();

    // 1. git status
    if (cmd === "git status") {
      if (questId === "1") {
        completeMissionStep(2);
      }
      const stagedChanges = stagedFiles
        ? getChangedFiles(committedFiles, stagedFiles)
        : [];

      const unstagedChanges = getChangedFiles(
        stagedFiles ?? committedFiles,
        files,
      );

      const statusMessages = [`On branch ${currentBranch}`];

      if (stagedChanges.length > 0) {
        statusMessages.push(
          "",
          "Changes to be committed:",
          ...stagedChanges.map((file) => `    ${file}`),
        );
      }

      if (unstagedChanges.length > 0) {
        statusMessages.push(
          "",
          "Changes not staged for commit:",
          ...unstagedChanges.map((file) => `    ${file}`),
        );
      }

      if (stagedChanges.length === 0 && unstagedChanges.length === 0) {
        statusMessages.push("nothing to commit, working tree clean");
      }
      setLogs((prev) => [
        ...prev,
        {
          timestamp: now,
          message: statusMessages.join("\n"),
          type: "info",
        },
      ]);
      return;
    }

    // 2. git pull / git clone
    if (cmd === "git pull" || cmd === "git clone") {
      if (questId === "3" && cmd === "git pull") {
        completeMissionStep(0);
      }
      setLogs((prev) => [
        ...prev,
        {
          timestamp: now,
          message: "Already up to date. リモートリポジトリと同期しました。",
          type: "success",
        },
      ]);
      return;
    }

    // 3. git branch / git switch / git checkout -b
    if (cmd === "git branch") {
      const branchNames = Array.from(
        new Set([...Object.keys(branches), currentBranch]),
      ).sort();
      setLogs((prev) => [
        ...prev,
        {
          timestamp: now,
          message: branchNames
            .map((name) => (name === currentBranch ? `* ${name}` : `  ${name}`))
            .join("\n"),
          type: "info",
        },
      ]);
      return;
    }
    const createMatch = rawCmd.match(
      /^git (?:branch |switch -c |checkout -b )(\S+)$/,
    );
    const switchMatch = rawCmd.match(/^git (?:switch|checkout) (\S+)$/);
    if (createMatch || switchMatch) {
      const branchName = (createMatch ?? switchMatch)![1];
      const shouldCreate = createMatch !== null;
      const shouldSwitch = !rawCmd.startsWith("git branch ");

      const branchExists =
        branchName === currentBranch || Object.hasOwn(branches, branchName);

      const addBranchLog = (message: string, type: QuestSyncLog["type"]) => {
        setLogs((prev) => [...prev, { timestamp: now, message, type }]);
      };
      if (!isValidBranchName(branchName)) {
        addBranchLog("使用できないブランチ名です。", "error");
        return;
      }
      if (shouldCreate && branchExists) {
        addBranchLog(
          `fatal: A branch named '${branchName}' already exists.`,
          "error",
        );
        return;
      }
      if (!shouldCreate && !branchExists) {
        addBranchLog(`fatal: invalid reference: ${branchName}`, "error");
        return;
      }
      if (!shouldCreate && branchName === currentBranch) {
        addBranchLog(`Already on '${branchName}'`, "info");
        return;
      }

      const currentState: BranchState = {
        committedFiles: { ...committedFiles },
        pushedFiles: { ...pushedFiles },
        hasCommitted,
        hasPushed,
        hasPullRequest,
        commitHistory: [...commitHistory],
      };

      const nextState: BranchState = shouldCreate
        ? {
            committedFiles: { ...committedFiles },
            pushedFiles: { ...committedFiles },
            hasCommitted: false,
            hasPushed: false,
            hasPullRequest: false,
            commitHistory: [...commitHistory],
          }
        : branches[branchName];

      const canCarryChanges = areFilesEqual(
        committedFiles,
        nextState.committedFiles,
      );

      const hasLocalChanges =
        !areFilesEqual(files, committedFiles) || stagedFiles !== null;

      if (shouldSwitch && hasLocalChanges && !canCarryChanges) {
        addBranchLog(
          "未コミットの変更が上書きされる可能性があります。\n" +
            "変更を残す場合：git add . → git commit を実行してください。\n" +
            "変更を別の新規ブランチで続ける場合：git switch -c 新しいブランチ名 を実行してください。\n" +
            "変更が不要な場合：git restore --source=HEAD --staged --worktree . で取り消せます。\n" +
            "変更を整理してから、再度ブランチを切り替えてください。",
          "error",
        );
        return;
      }

      setBranches((prev) => ({
        ...prev,
        [currentBranch]: currentState,
        [branchName]: nextState,
      }));
      if (shouldCreate && ["4", "7", "9"].includes(questId)) {
        completeMissionStep(0);
      }
      if (!shouldSwitch) {
        addBranchLog(`ブランチ '${branchName}' を作成しました。`, "success");
        return;
      }
      setCurrentBranch(branchName);

      if (!canCarryChanges) {
        setFiles({ ...nextState.committedFiles });
        setStagedFiles(null);
        setHasStaged(false);
        setDirtyFiles([]);
      }

      setCommittedFiles({ ...nextState.committedFiles });
      setPushedFiles({ ...nextState.pushedFiles });
      setHasCommitted(nextState.hasCommitted);
      setHasPushed(nextState.hasPushed);
      setHasPullRequest(nextState.hasPullRequest);
      setCommitHistory(nextState.commitHistory ?? []);

      const nextFiles = canCarryChanges ? files : nextState.committedFiles;

      setActiveFile(
        Object.hasOwn(nextFiles, activeFile) ? activeFile : quest.targetFile,
      );
      if (["4", "6", "7", "9"].includes(questId)) {
        setMissions((prev) =>
          prev.map((mission, idx) => {
            const isWorkBranch = branchName !== "main";

            if (questId === "4") {
              if (idx === 1) {
                return {
                  ...mission,
                  completed: isWorkBranch && nextState.hasCommitted,
                };
              }
              if (idx === 2) {
                return {
                  ...mission,
                  completed: isWorkBranch && nextState.hasPushed,
                };
              }
            }

            if (questId === "6") {
              return {
                ...mission,
                completed:
                  isWorkBranch &&
                  nextState.hasPushed &&
                  (idx === 0 || nextState.hasPullRequest),
              };
            }

            if (["7", "9"].includes(questId)) {
              if (idx === 1) {
                return {
                  ...mission,
                  completed: isWorkBranch && nextState.hasPushed,
                };
              }
              if (idx === 2) {
                return {
                  ...mission,
                  completed:
                    isWorkBranch &&
                    nextState.hasPushed &&
                    nextState.hasPullRequest,
                };
              }
            }

            return mission;
          }),
        );
      }

      if (["2", "3", "5", "8"].includes(questId)) {
        setMissions((prev) =>
          prev.map((mission, idx) => {
            if (questId === "5" || questId === "8") {
              const workingFixed = isQuestCodeFixed(questId, nextFiles);
              const committedFixed = isQuestCodeFixed(
                questId,
                nextState.committedFiles,
              );

              const pushedFixed = isQuestCodeFixed(
                questId,
                nextState.pushedFiles,
              );
              if (idx === (questId === "5" ? 0 : 1)) {
                return { ...mission, completed: workingFixed };
              }

              if (questId === "5" && idx === 1) {
                return {
                  ...mission,
                  completed: committedFixed && nextState.hasCommitted,
                };
              }

              if (idx === 2) {
                return {
                  ...mission,
                  completed: pushedFixed && nextState.hasPushed,
                };
              }

              return mission;
            }

            if (idx === 1) {
              return {
                ...mission,
                completed: nextState.hasCommitted,
              };
            }

            if (idx === 2) {
              return {
                ...mission,
                completed: nextState.hasPushed,
              };
            }

            return mission;
          }),
        );
      }
      addBranchLog(
        shouldCreate
          ? `Switched to a new branch '${branchName}'`
          : `Switched to branch '${branchName}'`,
        "success",
      );
      setDialogue(
        characterDialogue({
          カイ: `よし、ブランチ「${branchName}」に切り替わったな。`,
          アキ: `ブランチ「${branchName}」に切り替わったね！`,
          レン: `ブランチ「${branchName}」に切り替えたな。`,
          ミナ: `ブランチ「${branchName}」に切り替わったよ！`,
        }),
      );
      return;
    }

    // 4. git add
    if (cmd === "git add .") {
      if (areFilesEqual(files, committedFiles)) {
        setStagedFiles(null);
        setHasStaged(false);
        setDirtyFiles([]);
        setLogs((prev) => [
          ...prev,
          {
            timestamp: now,
            message: "ステージングする変更がありません。",
            type: "info",
          },
        ]);
        return;
      }
      setStagedFiles({ ...files });
      setDirtyFiles([]);
      setHasStaged(true);
      setLogs((prev) => [
        ...prev,
        {
          timestamp: now,
          message: "変更をステージングエリア(index)に追加しました。",
          type: "success",
        },
      ]);
      return;
    }

    // 5. git commit
    if (cmd === "git commit" || cmd.startsWith("git commit ")) {
      const commitMatch = rawCmd.match(
        /^git commit -m\s+(?:"([^"]*)"|'([^']*)')$/,
      );
      const commitMessage = (commitMatch?.[1] ?? commitMatch?.[2] ?? "").trim();

      if (!commitMatch || !commitMessage) {
        setLogs((prev) => [
          ...prev,
          {
            timestamp: now,
            message:
              'コミットメッセージを入力してください。例: git commit -m "update"',
            type: "error",
          },
        ]);
        return;
      }
      if (["4", "6", "7", "9"].includes(questId) && currentBranch === "main") {
        setLogs((prev) => [
          ...prev,
          {
            timestamp: now,
            message: "作業用ブランチを作成してからコミットしてください。",
            type: "error",
          },
        ]);
        return;
      }
      if (questId === "3" && !missions[0]?.completed) {
        setLogs((prev) => [
          ...prev,
          {
            timestamp: now,
            message: "先に git pull を実行してください。",
            type: "error",
          },
        ]);
        return;
      }

      if (!stagedFiles || areFilesEqual(stagedFiles, committedFiles)) {
        setLogs((prev) => [
          ...prev,
          {
            timestamp: now,
            message:
              "コミットする変更がありません。先に git add . を実行してください。",
            type: "error",
          },
        ]);
        return;
      }

      if (questId === "8" && !missions[0]?.completed) {
        setLogs((prev) => [
          ...prev,
          {
            timestamp: now,
            message:
              "先に git log または git diff で不具合の原因を確認してください。",
            type: "error",
          },
        ]);
        return;
      }

      if (
        ["5", "8"].includes(questId) &&
        !isQuestCodeFixed(questId, stagedFiles)
      ) {
        setLogs((prev) => [
          ...prev,
          {
            timestamp: now,
            message:
              "ステージングされたコードが正しくありません。コードを修正して、再度 git add . を実行してください。",
            type: "error",
          },
        ]);
        return;
      }

      const commitId = crypto.randomUUID().replace(/-/g, "").slice(0, 7);

      const newCommit: GitCommit = {
        id: commitId,
        message: commitMessage,
        timestamp: new Date().toISOString(),
      };

      setCommitHistory((prev) => [newCommit, ...prev]);

      setCommittedFiles({ ...stagedFiles });
      setStagedFiles(null);
      setHasStaged(false);
      setHasCommitted(true);
      setHasPushed(false);

      setMissions((prev) =>
        prev.map((m, idx) => {
          if (["2", "3", "4", "5"].includes(questId)) {
            if (idx === 1) return { ...m, completed: true };
            if (idx === 2) return { ...m, completed: false };
          }
          if (["6", "7", "8", "9"].includes(questId)) {
            if (questId === "6") {
              return { ...m, completed: false };
            }
            if (questId === "8" && idx === 2) {
              return { ...m, completed: false };
            }
            if (["7", "9"].includes(questId) && idx >= 1) {
              return { ...m, completed: false };
            }
          }
          return m;
        }),
      );

      setLogs((prev) => [
        ...prev,
        {
          timestamp: now,
          message: `[${currentBranch} ${commitId}] ${commitMessage}`,
          type: "success",
        },
      ]);
      setDialogue(
        characterDialogue({
          カイ: "コミットできたな！次はミッションを確認しろ",
          アキ: "コミットできたね！次はミッションを確認しよう！",
          レン: "コミットを確認した。順調だ。次のミッションを確認しな。",
          ミナ: "コミットできたよ！次のミッションに進もう！",
        }),
      );
      return;
    }

    // 6. git push
    if (cmd === "git push") {
      if (hasPushed) {
        setLogs((prev) => [
          ...prev,
          {
            timestamp: now,
            message: "Everything up-to-date（すでにプッシュされています。）",
            type: "info",
          },
        ]);
        return;
      }

      if (!hasCommitted) {
        setLogs((prev) => [
          ...prev,
          {
            timestamp: now,
            message:
              "プッシュするコミットがありません。ファイルを編集し、git add . → git commit を実行してください。",
            type: "error",
          },
        ]);
        return;
      }
      if (["4", "6", "7", "9"].includes(questId) && currentBranch === "main") {
        setLogs((prev) => [
          ...prev,
          {
            timestamp: now,
            message:
              "作業用ブランチを作成してから git push を実行してください。",
            type: "error",
          },
        ]);
        return;
      }
      if (
        ["5", "8"].includes(questId) &&
        !isQuestCodeFixed(questId, committedFiles)
      ) {
        setLogs((prev) => [
          ...prev,
          {
            timestamp: now,
            message:
              "コミットされたコードが正しく修正されていません。修正後に再度コミットしてください。",
            type: "error",
          },
        ]);
        return;
      }

      if (questId === "8" && !missions[0]?.completed) {
        setLogs((prev) => [
          ...prev,
          {
            timestamp: now,
            message: "先に不具合の原因を確認してください。",
            type: "error",
          },
        ]);
        return;
      }
      setPushedFiles({ ...committedFiles });
      setHasPushed(true);

      if (["2", "3", "4", "5", "8"].includes(questId)) {
        completeMissionStep(2);
      }
      if (questId === "6") {
        completeMissionStep(0);

        if (hasPullRequest) {
          completeMissionStep(1);
          completeMissionStep(2);
        }
      }

      if (["7", "9"].includes(questId)) {
        completeMissionStep(1);

        if (hasPullRequest) {
          completeMissionStep(2);
        }
      }

      if (hasPullRequest) {
        setLogs((prev) => [
          ...prev,
          {
            timestamp: now,
            message: `既存の Pull Request を更新しました (${currentBranch} -> main)`,
            type: "success",
          },
        ]);
      }

      setLogs((prev) => [
        ...prev,
        {
          timestamp: now,
          message: `To github.com:${repoInfo?.owner ?? "user"}/${
            repoInfo?.repo ?? "repo"
          }.git -> ${currentBranch} (プッシュ完了)`,
          type: "success",
        },
      ]);

      if (["6", "7", "9"].includes(questId) && hasPullRequest) {
        setDialogue(
          characterDialogue({
            カイ: "追加の変更が Pull Request に反映されたぞ。右下の「▶ 提出する」を押して完了しろ。",
            アキ: "追加の変更が Pull Request に反映されたよ！右下の「▶ 提出する」を押して完了しよう！",
            レン: "Pull Request の更新を確認した。右下の「▶ 提出する」を押して完了しなよ。",
            ミナ: "Pull Request が更新されたよ！右下の「▶ 提出する」を押して完了しようね！",
          }),
        );
      } else if (["6", "7", "9"].includes(questId)) {
        setDialogue(
          characterDialogue({
            カイ: "プッシュ完了だ。最後に gh pr create と入力して Pull Request を作成しろ。",
            アキ: "プッシュできたね！最後に gh pr create と入力して Pull Request を作成しよう！",
            レン: "プッシュを確認した。最後に gh pr create と入力して Pull Request を作成しろ。",
            ミナ: "プッシュできたよ！最後に gh pr create と入力して Pull Request を作成しようね！",
          }),
        );
      } else {
        setDialogue(
          characterDialogue({
            カイ: "リモートへのプッシュが完了したぞ。右下の「▶ 提出する」ボタンからクリア判定を受けようぜ。",
            アキ: "リモートへのプッシュが完了したね！右下の「▶ 提出する」ボタンからクリア判定を受けよう！",
            レン: "リモートへのプッシュが完了したな。右下の「▶ 提出する」ボタンからクリア判定を受けろ。",
            ミナ: "リモートへのプッシュが完了したよ！右下の「▶ 提出する」ボタンからクリア判定を受けようね！",
          }),
        );
      }
      return;
    }

    // 7. gh pr create (Pull Request 作成)
    if (cmd === "gh pr create" || cmd === "pr") {
      if (currentBranch === "main") {
        setLogs((prev) => [
          ...prev,
          {
            timestamp: now,
            message:
              "作業用ブランチに切り替えてから Pull Request を作成してください。",
            type: "error",
          },
        ]);
        return;
      }

      if (hasPullRequest) {
        setLogs((prev) => [
          ...prev,
          {
            timestamp: now,
            message: `ブランチ「${currentBranch}」の Pull Request はすでに作成されています。`,
            type: "error",
          },
        ]);
        return;
      }

      if (!hasCommitted || !hasPushed) {
        setLogs((prev) => [
          ...prev,
          {
            timestamp: now,
            message: "Pull Requestを作成する前に git push を実行してください。",
            type: "error",
          },
        ]);
        return;
      }

      setHasPullRequest(true);
      if (questId === "6") {
        completeMissionStep(1);
        completeMissionStep(2);
      }
      if (["7", "9"].includes(questId)) {
        completeMissionStep(2);
      }
      setLogs((prev) => [
        ...prev,
        {
          timestamp: now,
          message: `Pull Request を作成しました (${currentBranch} -> main)`,
          type: "success",
        },
      ]);
      setDialogue(
        characterDialogue({
          カイ: "Pull Request の作成を確認したぞ。右下の「▶ 提出する」を押して完了しろ。",
          アキ: "Pull Request の作成を確認したよ！右下の「▶ 提出する」を押して完了しよう！",
          レン: "Pull Request の作成を確認した。右下の「▶ 提出する」を押して完了しな。",
          ミナ: "Pull Request の作成を確認したよ！右下の「▶ 提出する」を押して完了しようね！",
        }),
      );
      return;
    }

    // 8. git log / git diff
    if (
      cmd === "git log" ||
      cmd === "git diff" ||
      cmd === "git diff --staged"
    ) {
      if (questId === "8") {
        const originalCode = committedFiles[quest.targetFile] ?? "";

        if (
          !isQuestCodeFixed(questId, committedFiles) &&
          originalCode.includes('class="status-error"')
        ) {
          completeMissionStep(0);

          setLogs((prev) => [
            ...prev,
            {
              timestamp: now,
              message:
                "原因を確認しました。index.html の status-error を status-ok に修正してください。",
              type: "info",
            },
          ]);
        }
      }

      let message: string;

      if (cmd === "git log") {
        message =
          commitHistory.length === 0
            ? "記録されたコミット履歴はありません。"
            : commitHistory
                .map(
                  (commit, index) =>
                    `commit ${commit.id}${
                      index === 0 ? ` (HEAD -> ${currentBranch})` : ""
                    }\nDate: ${commit.timestamp}\n\n    ${commit.message}`,
                )
                .join("\n\n");
      } else if (cmd === "git diff --staged") {
        message = stagedFiles
          ? createFileDiff(committedFiles, stagedFiles)
          : "ステージングされた変更はありません。";
      } else {
        message = createFileDiff(stagedFiles ?? committedFiles, files);
      }

      setLogs((prev) => [
        ...prev,
        {
          timestamp: now,
          message,
          type: "info",
        },
      ]);
      return;
    }

    // git restore
    if (
      cmd === "git restore ." ||
      cmd === "git restore --staged ." ||
      cmd === "git restore --source=head --staged --worktree ."
    ) {
      const restoreStaged =
        cmd === "git restore --staged ." ||
        cmd === "git restore --source=head --staged --worktree .";

      const restoreWorking =
        cmd === "git restore ." ||
        cmd === "git restore --source=head --staged --worktree .";

      const nextFiles = restoreWorking
        ? {
            ...(restoreStaged
              ? committedFiles
              : (stagedFiles ?? committedFiles)),
          }
        : files;

      const nextStagedFiles = restoreStaged ? null : stagedFiles;

      const hasWorkingChanges =
        restoreWorking && !areFilesEqual(files, nextFiles);

      const hasStagedChanges = restoreStaged && stagedFiles !== null;

      if (!hasWorkingChanges && !hasStagedChanges) {
        setLogs((prev) => [
          ...prev,
          {
            timestamp: now,
            message: "取り消す変更はありません。",
            type: "info",
          },
        ]);
        return;
      }

      if (hasWorkingChanges || (restoreWorking && hasStagedChanges)) {
        const confirmed = window.confirm(
          "未コミットの編集内容を取り消しますか？この操作は元に戻せません。",
        );

        if (!confirmed) {
          setLogs((prev) => [
            ...prev,
            {
              timestamp: now,
              message: "変更の取り消しをキャンセルしました。",
              type: "info",
            },
          ]);
          return;
        }
      }

      setFiles(nextFiles);
      setStagedFiles(nextStagedFiles);
      setHasStaged(nextStagedFiles !== null);

      if (restoreWorking) {
        setDirtyFiles([]);

        if (!Object.hasOwn(nextFiles, activeFile)) {
          setActiveFile(quest.targetFile);
        }
      }

      if (["5", "8"].includes(questId)) {
        const workingFixed = isQuestCodeFixed(questId, nextFiles);

        const committedFixed = isQuestCodeFixed(questId, committedFiles);

        const pushedFixed = isQuestCodeFixed(questId, pushedFiles);

        setMissions((prev) =>
          prev.map((mission, idx) => {
            if (questId === "5") {
              if (idx === 0) {
                return {
                  ...mission,
                  completed: workingFixed,
                };
              }

              if (idx === 1) {
                return {
                  ...mission,
                  completed: hasCommitted && committedFixed,
                };
              }
            }

            if (questId === "8" && idx === 1) {
              return {
                ...mission,
                completed: workingFixed,
              };
            }

            if (idx === 2) {
              return {
                ...mission,
                completed: hasPushed && pushedFixed,
              };
            }

            return mission;
          }),
        );
      }

      setLogs((prev) => [
        ...prev,
        {
          timestamp: now,
          message:
            restoreWorking && restoreStaged
              ? "未コミットの変更とステージングを取り消しました。"
              : restoreStaged
                ? "ステージングを解除しました。編集内容は残っています。"
                : "編集内容を復元しました。",
          type: "success",
        },
      ]);

      setDialogue(
        characterDialogue({
          カイ: "よし、変更を取り消したぞ。もう一度挑戦しな！",
          アキ: "変更を取り消せたよ！もう一度やってみよう！",
          レン: "変更を取り消した。作業を続けろ。",
          ミナ: "元に戻せたよ！もう一度挑戦しようね！",
        }),
      );

      return;
    }

    // 9. help
    if (cmd === "help") {
      setLogs((prev) => [
        ...prev,
        {
          timestamp: now,
          message:
            "使用可能コマンド:\n" +
            "git status\n" +
            "git add .\n" +
            'git commit -m "msg"\n' +
            "git push\n" +
            "git pull\n" +
            "git clone\n" +
            "git branch\n" +
            "git branch ブランチ名\n" +
            "git switch ブランチ名\n" +
            "git switch -c ブランチ名\n" +
            "git checkout ブランチ名\n" +
            "git checkout -b ブランチ名\n" +
            "git log\n" +
            "git diff\n" +
            "git diff --staged\n" +
            "git restore .\n" +
            "git restore --staged .\n" +
            "git restore --source=HEAD --staged --worktree .\n" +
            "gh pr create\n" +
            "help",
          type: "info",
        },
      ]);
      return;
    }

    // 未対応コマンド
    setLogs((prev) => [
      ...prev,
      {
        timestamp: now,
        message: `コマンド '${rawCmd}' は使用できません。（ヒント: help と入力すると使用可能なコマンドを確認できます）`,
        type: "error",
      },
    ]);
  };

  // ① 練習用リポジトリの自動生成
  const handleCreateRepository = async () => {
    if (repoInfo || isGeneratingRepo || submissionLockRef.current) {
      return;
    }

    setIsGeneratingRepo(true);
    try {
      if (USE_MOCK_REPO_API) {
        await new Promise((resolve) => setTimeout(resolve, 600));
        if (!isMountedRef.current) return;
        const mockData = {
          owner: "gitbuddy-user",
          repo: `gitbuddy-quest-0${questId}`,
          url: `https://github.com/gitbuddy-user/gitbuddy-quest-0${questId}`,
        };
        setRepoInfo(mockData);
        if (["1", "2"].includes(questId)) {
          completeMissionStep(0);
          if (questId === "1") completeMissionStep(1);
        }
        setDialogue(quest.repoCreatedDialogue);
        setLogs((prev) => [
          ...prev,
          {
            timestamp: getCurrentTime(),
            message: `[DEMO] 練習用リポジトリを作成しました: ${mockData.repo}（実際のGitHubには作成されません）`,
            type: "success",
          },
        ]);
        return;
      }

      const res = await fetch("/api/practice-repo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ questId }),
      });
      if (!isMountedRef.current) return;

      if (!res.ok) {
        const errData = await res.json().catch(() => null);

        throw new Error(
          typeof errData?.error === "string" && errData.error.trim()
            ? errData.error
            : "リポジトリの自動生成に失敗しました",
        );
      }

      const data = await res.json();
      if (!isMountedRef.current) return;

      if (
        !data ||
        typeof data.owner !== "string" ||
        typeof data.repo !== "string" ||
        typeof data.url !== "string" ||
        !/^[a-zA-Z0-9-]+$/.test(data.owner) ||
        !/^[a-zA-Z0-9._-]+$/.test(data.repo) ||
        data.repo === "." ||
        data.repo === ".." ||
        data.url !== `https://github.com/${data.owner}/${data.repo}`
      ) {
        throw new Error("リポジトリ生成APIの返却データが正しくありません。");
      }

      setRepoInfo({
        owner: data.owner,
        repo: data.repo,
        url: data.url,
      });
      if (["1", "2"].includes(questId)) {
        completeMissionStep(0);
        if (questId === "1") completeMissionStep(1);
      }
      setDialogue(quest.repoCreatedDialogue);
      setLogs((prev) => [
        ...prev,
        {
          timestamp: getCurrentTime(),
          message: `練習用リポジトリを作成しました: ${data.url}`,
          type: "success",
        },
      ]);
    } catch (error) {
      if (!isMountedRef.current) return;

      setLogs((prev) => [
        ...prev,
        {
          timestamp: getCurrentTime(),
          message:
            error instanceof Error ? error.message : "リポジトリ生成エラー",
          type: "error",
        },
      ]);
    } finally {
      if (isMountedRef.current) {
        setIsGeneratingRepo(false);
      }
    }
  };

  // ② クリア判定の実行
  const handleCheckSubmission = async () => {
    if (submissionLockRef.current || isCheckingJudge || isGeneratingRepo) {
      return;
    }

    if (!repoInfo) {
      setDialogue(
        characterDialogue({
          カイ: "おいおい、まずは左のボタンから練習用リポジトリを作らないと判定できないぞ",
          アキ: "まって！まずは左のボタンから練習用リポジトリを作らないと判定できないよ！",
          レン: "少し待ちなよ。まずは左のボタンから練習用リポジトリを作らないと判定できないよ。",
          ミナ: "すとっぷ！まずは左のボタンから練習用リポジトリを作らないと判定できないよ！",
        }),
      );
      return;
    }

    submissionLockRef.current = true;
    setIsCheckingJudge(true);

    let isCleared = false;
    try {
      if (USE_MOCK_QUEST_CHECK_API) {
        await new Promise((resolve) => setTimeout(resolve, 800));
        if (!isMountedRef.current) return;
        if (
          missions.length !== quest.initialMissions.length ||
          missions.some(
            (mission, index) =>
              mission.id !== `m-${index}` ||
              mission.label !== quest.initialMissions[index] ||
              typeof mission.completed !== "boolean",
          )
        ) {
          setLogs((prev) => [
            ...prev,
            {
              timestamp: getCurrentTime(),
              message:
                "ミッション情報が正しくありません。画面を再読み込みしてください。",
              type: "error",
            },
          ]);
          return;
        }

        const firstFailed = missions.find((m) => !m.completed);
        if (firstFailed) {
          setDialogue(
            characterDialogue({
              カイ: `まだ終わっていない条件があるぞ。「${firstFailed.label}」を確認しな。`,
              アキ: `まだ終わっていない条件があるよ！「${firstFailed.label}」を確認しよう！`,
              レン: `まだ終わっていない条件があるから「${firstFailed.label}」を確認しなよ。`,
              ミナ: `まだ終わっていない条件があるね！「${firstFailed.label}」を確認しよう！`,
            }),
          );
          setLogs((prev) => [
            ...prev,
            {
              timestamp: getCurrentTime(),
              message: `未達成: ${firstFailed.label}`,
              type: "error",
            },
          ]);
          return;
        }
        markQuestAsCompleted(questId);
        setDialogue(quest.clearedDialogue);
        setLogs((prev) => [
          ...prev,
          {
            timestamp: getCurrentTime(),
            message: "すべての達成条件を確認しました！クリア画面へ移動します…",
            type: "success",
          },
        ]);
        isCleared = true;
        clearTimerRef.current = window.setTimeout(() => {
          router.push(`/quest/${questId}/clear`);
        }, 1200);
        return;
      }

      const res = await fetch("/api/quest-check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          questId,
          owner: repoInfo.owner,
          repo: repoInfo.repo,
        }),
      });
      if (!isMountedRef.current) return;
      if (!res.ok) {
        const errData = await res.json().catch(() => null);
        if (!isMountedRef.current) return;

        const errorMessage =
          typeof errData?.error === "string" && errData.error.trim()
            ? errData.error
            : "クエストの達成判定に失敗しました。";

        setDialogue(
          characterDialogue({
            カイ: `確認中にエラーが出たみたいだぞ：${errorMessage}`,
            アキ: `確認中にエラーが出たみたいだね！：${errorMessage}`,
            レン: `確認中にエラーが出たみたいだ：${errorMessage}`,
            ミナ: `確認中にエラーが出たみたいだよ！：${errorMessage}`,
          }),
        );
        return;
      }

      const result: QuestCheckResult = await res.json();
      if (!isMountedRef.current) return;

      if (
        !result ||
        result.questId !== questId ||
        typeof result.passed !== "boolean" ||
        !Array.isArray(result.checks) ||
        result.checks.length === 0 ||
        !result.checks.every(
          (check) =>
            check &&
            typeof check.type === "string" &&
            typeof check.message === "string" &&
            typeof check.passed === "boolean",
        ) ||
        result.passed !== result.checks.every((check) => check.passed)
      ) {
        throw new Error("クリア判定APIの返却データが正しくありません。");
      }

      if (result.passed) {
        setMissions(
          quest.initialMissions.map((label, idx) => ({
            id: `m-${idx}`,
            label,
            completed: true,
          })),
        );
      }

      if (result.passed) {
        markQuestAsCompleted(questId);
        setDialogue(quest.clearedDialogue);
        setLogs((prev) => [
          ...prev,
          {
            timestamp: getCurrentTime(),
            message: "すべての達成条件を確認しました！クリア画面へ移動します…",
            type: "success",
          },
        ]);
        isCleared = true;
        clearTimerRef.current = window.setTimeout(() => {
          router.push(`/quest/${questId}/clear`);
        }, 1200);
      } else {
        const firstFailed = result.checks.find((c) => !c.passed);
        if (firstFailed) {
          setDialogue(
            characterDialogue({
              カイ: `まだ終わっていない条件があるぞ。「${firstFailed.message}」を確認しな。`,
              アキ: `まだ終わっていない条件があるよ！「${firstFailed.message}」を確認しよう！`,
              レン: `まだ終わっていない条件があるから「${firstFailed.message}」を確認しなよ。`,
              ミナ: `まだ終わっていない条件があるね！「${firstFailed.message}」を確認しよ！`,
            }),
          );
          setLogs((prev) => [
            ...prev,
            {
              timestamp: getCurrentTime(),
              message: `未達成: ${firstFailed.message}`,
              type: "error",
            },
          ]);
        }
      }
    } catch (error) {
      if (!isMountedRef.current) return;

      const errorMessage =
        error instanceof Error
          ? error.message
          : "クリア判定中に予期しないエラーが発生しました。";

      const isStorageError =
        error instanceof Error && error.name === "QuestStorageError";

      if (isStorageError) {
        setDialogue(
          characterDialogue({
            カイ: "達成条件は満たしているぞ。ただ、クリア情報を保存できなかったみたいだな。ブラウザの設定や空き容量を確認して、もう一度提出しろ。",
            アキ: "達成条件は満たしているよ！クリア情報を保存できなかったみたいだね。ブラウザの設定や空き容量を確認して、もう一度提出しよう！",
            レン: "達成条件は満たしている。保存に失敗した。ブラウザの設定や空き容量を確認して、再提出しな。",
            ミナ: "達成条件は満たしているよ！でも、クリア情報を保存できなかったみたい。ブラウザの設定や空き容量を確認して、もう一度提出しようね！",
          }),
        );
      } else {
        setDialogue(
          characterDialogue({
            カイ: "クリア判定に失敗したみたいだな。通信環境を確認して、もう一度試してくれ。",
            アキ: "クリア判定に失敗したみたいだね！通信環境を確認して、もう一度試してくれ！",
            レン: "クリア判定に失敗した。通信環境を確認して、もう一度試してみな。",
            ミナ: "クリア判定に失敗したみたいだね！通信環境を確認して、もう一度試してみよう！",
          }),
        );
      }

      setLogs((prev) => [
        ...prev,
        {
          timestamp: getCurrentTime(),
          message: errorMessage,
          type: "error",
        },
      ]);
    } finally {
      if (!isCleared) {
        submissionLockRef.current = false;

        if (isMountedRef.current) {
          setIsCheckingJudge(false);
        }
      }
    }
  };

  const currentCode = files[activeFile] ?? "";
  const lineCount = currentCode.split("\n").length;

  return (
    <div className="quest-play-wrapper">
      {/* 共通Layoutのヘッダーだけを残し、左側の縦長サイドバー（aside）を非表示にする */}
      <style>{`
        .quest-play-wrapper aside {
          display: none !important;
        }
        .quest-play-bg {
          background-color: #e8f1ff;
          background-image:
            linear-gradient(
              135deg,
              rgba(255, 255, 255, 0.45) 25%,
              transparent 25%,
              transparent 50%,
              rgba(255, 255, 255, 0.45) 50%,
              rgba(255, 255, 255, 0.45) 75%,
              transparent 75%,
              transparent
            ),
            linear-gradient(to bottom, #e6f0ff, #f3f7ff, #dce8ff);
          background-size:
            96px 96px,
            100% 100%;
        }
      `}</style>

      <Layout>
        <div className="quest-play-bg min-h-[calc(100vh-4rem)] lg:h-[calc(100vh-4rem)] text-slate-800 flex flex-col justify-between relative overflow-x-hidden lg:overflow-hidden">
          {/* 背景のキラキラ装飾 */}
          <span
            aria-hidden="true"
            className="pointer-events-none select-none absolute bottom-24 left-24 text-blue-300/70 text-2xl"
          >
            ✦
          </span>
          <span
            aria-hidden="true"
            className="pointer-events-none select-none absolute bottom-32 right-16 text-blue-300/80 text-3xl"
          >
            ✦
          </span>

          {/* パンくずリスト（GitBuddyロゴのすぐ下に配置） */}
          <nav
            aria-label="パンくずリスト"
            className="max-w-[1440px] w-full mx-auto px-4 lg:px-6 pt-2.5 pb-0.5 flex items-center gap-1.5 text-xs font-extrabold text-[#3b5bdb] relative z-10 shrink-0"
          >
            <Link
              href="/"
              className="hover:underline hover:text-blue-700 transition"
            >
              ホーム
            </Link>
            <span className="text-blue-400">&gt;</span>
            <Link
              href={`/quest/${questId}`}
              className="hover:underline hover:text-blue-700 transition"
            >
              クエスト
            </Link>
            <span className="text-blue-400">&gt;</span>
            <Link
              href={`/quest/${questId}`}
              className="hover:underline hover:text-blue-700 transition"
            >
              {questLabel}
            </Link>
          </nav>

          {/* メイン3ペイン（左ペイン開閉連動で中央コード画面の幅が自動拡張） */}
          <main className="flex-1 min-h-0 max-w-[1440px] w-full mx-auto px-4 lg:px-6 pt-2 pb-2 flex flex-col lg:flex-row gap-4 relative z-10">
            {/* 左ペイン：ミッション＆リポジトリ生成（開閉可能） */}
            {isMissionCollapsed ? (
              <section className="lg:w-12 shrink-0 flex lg:flex-col items-center justify-between lg:justify-start gap-2">
                <button
                  onClick={() => setIsMissionCollapsed(false)}
                  title="ミッションパネルを開く"
                  className="w-full lg:h-full bg-white/95 hover:bg-blue-50 backdrop-blur rounded-2xl py-3 px-2 shadow-[0_6px_20px_rgba(59,130,246,0.08)] border border-blue-200 flex lg:flex-col items-center justify-center gap-2 text-[#2563eb] font-extrabold transition group"
                >
                  <span className="w-6 h-6 rounded-full bg-blue-100 group-hover:bg-blue-600 group-hover:text-white flex items-center justify-center text-xs transition">
                    ▶
                  </span>
                  <span className="text-base">📖</span>
                  <span className="text-xs tracking-widest lg:[writing-mode:vertical-rl]">
                    ミッションを開く
                  </span>
                </button>
              </section>
            ) : (
              <section className="lg:w-[290px] xl:w-[310px] shrink-0 flex flex-col gap-3 min-h-0 transition-all">
                <div className="shrink-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 px-4 py-1 rounded-full bg-gradient-to-r from-[#5a94f8] to-[#74a8ff] text-white text-xs font-extrabold tracking-wide shadow-[0_3px_10px_rgba(74,132,240,0.35)] border border-white/50">
                      <span>🚩</span>
                      {questLabel}
                    </span>

                    <button
                      onClick={() => setIsMissionCollapsed(true)}
                      title="ミッションパネルを閉じてコード画面を広げる"
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/90 hover:bg-blue-50 text-[#2563eb] text-[11px] font-extrabold border border-blue-200 shadow-xs transition"
                    >
                      <span>◀</span>
                      <span>閉じる</span>
                    </button>
                  </div>

                  <h2 className="text-lg font-extrabold text-[#1e3a8a] tracking-tight mt-1.5 drop-shadow-[0_1px_0_rgba(255,255,255,0.8)]">
                    {quest.title}
                  </h2>
                </div>

                <div className="bg-white/95 backdrop-blur rounded-2xl p-4 shadow-[0_6px_20px_rgba(59,130,246,0.08)] border border-blue-100/90 flex-1 flex flex-col min-h-0 overflow-y-auto">
                  <div className="flex items-center justify-between pb-2 border-b border-blue-100">
                    <div className="flex items-center gap-2 text-[#2563eb] font-extrabold text-sm">
                      <span>📖</span>
                      <span>ミッション</span>
                    </div>
                  </div>

                  <p className="text-xs font-bold text-[#1e40af] leading-relaxed mt-2.5">
                    {quest.description}
                  </p>

                  {/* Step 1 & 2：実GitHub連携ボタン */}
                  <div className="mt-4 space-y-2.5">
                    <button
                      onClick={handleCreateRepository}
                      disabled={
                        isGeneratingRepo || !!repoInfo || isCheckingJudge
                      }
                      className={`w-full py-2.5 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition shadow-sm ${
                        repoInfo
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200 cursor-default"
                          : "bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white"
                      }`}
                    >
                      {isGeneratingRepo ? (
                        <span>⏳ リポジトリ生成中...</span>
                      ) : repoInfo ? (
                        <span>✅ ① 練習用リポジトリ生成済み</span>
                      ) : (
                        <span>📁 ① 練習用リポジトリを自動生成する</span>
                      )}
                    </button>

                    <a
                      href={
                        !USE_MOCK_REPO_API && repoInfo
                          ? repoInfo.url
                          : undefined
                      }
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-disabled={USE_MOCK_REPO_API || !repoInfo}
                      onClick={(e) => {
                        if (USE_MOCK_REPO_API || !repoInfo) {
                          e.preventDefault();
                        }
                      }}
                      className={`w-full py-2.5 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 border transition ${
                        !USE_MOCK_REPO_API && repoInfo
                          ? "bg-white hover:bg-blue-50 text-blue-700 border-blue-300 shadow-sm"
                          : "bg-slate-50 text-slate-400 border-slate-200 cursor-not-allowed"
                      }`}
                    >
                      <span>
                        {USE_MOCK_REPO_API
                          ? "② GitHubで開く（デモモード）"
                          : "② GitHubでリポジトリを開く ↗"}
                      </span>
                    </a>
                  </div>
                </div>
              </section>
            )}

            {/* 中央ペイン：VS Code風 編集可能エディタ＆インタラクティブターミナル */}
            <section className="flex-1 bg-[#1e1e1e] rounded-2xl shadow-[0_10px_28px_rgba(15,23,42,0.22)] border border-slate-700/80 overflow-hidden flex flex-col min-h-[380px] lg:min-h-0">
              {/* VS Code メニューバー */}
              {/* コードエディタ メニューバー */}
              <div className="h-7 bg-[#323233] px-3 flex items-center justify-between border-b border-[#252526] text-[11px] text-slate-300 select-none shrink-0">
                <div className="flex items-center gap-3 overflow-x-auto whitespace-nowrap">
                  <div className="flex items-center gap-1.5 shrink-0 mr-1">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#ff5f56]" />
                    <span className="w-2.5 h-2.5 rounded-full bg-[#ffbd2e]" />
                    <span className="w-2.5 h-2.5 rounded-full bg-[#27c93f]" />
                  </div>
                  <button
                    type="button"
                    onClick={handleSaveFile}
                    disabled={isCheckingJudge || !repoInfo}
                    className="hover:text-white transition disabled:opacity-50 disabled:cursor-not-allowed"
                    title="ファイルを保存 (Ctrl+S)"
                  >
                    ファイル(F)
                  </button>
                  <span>編集(E)</span>
                  <span>選択(S)</span>
                  <span>表示(V)</span>
                  <span className="hidden sm:inline">移動(G)</span>
                  <span className="hidden sm:inline">実行(R)</span>
                  <span className="hidden sm:inline">ターミナル(T)</span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {isDirty && (
                    <button
                      type="button"
                      onClick={handleSaveFile}
                      disabled={isCheckingJudge || !repoInfo}
                      className="px-2 py-0.5 rounded bg-blue-600 hover:bg-blue-500 text-white text-[10px] font-bold transition disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      保存 (Ctrl+S)
                    </button>
                  )}
                  <span
                    className={`w-2 h-2 rounded-full ${
                      isCheckingJudge
                        ? "bg-amber-400"
                        : repoInfo
                          ? "bg-emerald-400 animate-pulse"
                          : "bg-slate-400"
                    }`}
                  />
                  <span
                    className={`font-bold text-[10px] ${
                      isCheckingJudge
                        ? "text-amber-400"
                        : repoInfo
                          ? "text-emerald-400"
                          : "text-slate-400"
                    }`}
                  >
                    {isCheckingJudge
                      ? "判定中"
                      : repoInfo
                        ? "編集可能"
                        : "リポジトリ未作成"}
                  </span>
                </div>
              </div>

              <div className="flex-1 grid grid-cols-12 overflow-hidden min-h-0">
                {/* エクスプローラー（クリックでファイル切り替え可能） */}
                <div className="col-span-3 xl:col-span-3 bg-[#252526] border-r border-[#333333] p-2.5 text-xs text-slate-300 select-none">
                  <p className="text-[10px] uppercase tracking-wider text-slate-400 font-bold mb-1.5">
                    エクスプローラー
                  </p>
                  <div className="font-semibold text-slate-200 mb-1 truncate">
                    ▾ {repoInfo?.repo ?? "my-project"}
                  </div>
                  <ul className="space-y-1 pl-1">
                    {Object.keys(files).map((fileName) => {
                      const isSelected = activeFile === fileName;
                      return (
                        <li key={fileName}>
                          <button
                            type="button"
                            onClick={() => setActiveFile(fileName)}
                            className={`w-full text-left px-2 py-1 rounded flex items-center gap-1.5 transition ${
                              isSelected
                                ? "bg-[#37373d] text-white font-semibold"
                                : "text-slate-400 hover:bg-[#2a2d2e] hover:text-slate-200"
                            }`}
                          >
                            <span
                              className={
                                fileName.endsWith(".md")
                                  ? "text-sky-400 font-bold"
                                  : "text-orange-400 font-bold"
                              }
                            >
                              {fileName.endsWith(".md") ? "#" : "<>"}
                            </span>
                            <span className="truncate">{fileName}</span>
                            {dirtyFiles.includes(fileName) && (
                              <span className="ml-auto shrink-0 text-slate-400">
                                ●
                              </span>
                            )}{" "}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>

                {/* コードエディタ（直接入力・編集可能） */}
                <div className="col-span-9 xl:col-span-9 bg-[#1e1e1e] flex flex-col overflow-hidden">
                  <div className="bg-[#252526] flex items-center justify-between border-b border-[#333333] shrink-0">
                    <div className="bg-[#1e1e1e] text-slate-200 px-3 py-1 text-[11px] flex items-center gap-1.5 border-t-2 border-blue-400">
                      <span className="text-orange-400 font-bold">
                        &lt;&gt;
                      </span>
                      <span>{activeFile}</span>
                      <span className="text-slate-400 ml-1">
                        {isDirty ? "●" : "×"}
                      </span>
                    </div>
                    <span className="text-[10px] text-slate-400 pr-3">
                      {isCheckingJudge
                        ? "クリア判定中は編集できません"
                        : repoInfo
                          ? "クリックしてコードを直接編集できます"
                          : "練習用リポジトリを作成すると編集できます"}
                    </span>
                  </div>

                  {/* 行番号 ＋ テキストエリア */}
                  <div className="flex-1 flex overflow-hidden font-mono text-xs relative">
                    <div
                      key={`lines-${activeFile}`}
                      aria-hidden="true"
                      className="w-10 shrink-0 py-3.5 pr-2 text-right text-slate-500 select-none bg-[#1e1e1e] border-r border-[#2b2b2b] leading-relaxed overflow-hidden"
                    >
                      {Array.from({ length: lineCount }).map((_, i) => (
                        <div key={i}>{i + 1}</div>
                      ))}
                    </div>
                    <textarea
                      key={`editor-${activeFile}`}
                      value={currentCode}
                      readOnly={!repoInfo || isCheckingJudge}
                      onScroll={(e) => {
                        const lineNumbers =
                          e.currentTarget.previousElementSibling;
                        if (lineNumbers instanceof HTMLElement) {
                          lineNumbers.scrollTop = e.currentTarget.scrollTop;
                        }
                      }}
                      onChange={(e) => handleCodeChange(e.target.value)}
                      onKeyDown={(e) => {
                        if ((e.ctrlKey || e.metaKey) && e.key === "s") {
                          e.preventDefault();
                          handleSaveFile();
                        }
                      }}
                      spellCheck={false}
                      wrap="off"
                      aria-label="コードエディタ"
                      className="flex-1 min-w-0 bg-[#1e1e1e] text-sky-200 p-3.5 leading-relaxed resize-none overflow-auto focus:outline-none selection:bg-blue-500/40"
                    />
                  </div>
                </div>
              </div>

              {/* インタラクティブターミナル（直接コマンド入力・Enter実行可能） */}
              <div
                onClick={() => terminalInputRef.current?.focus()}
                className="h-32 bg-[#181818] border-t border-[#333333] px-3 py-2 font-mono text-xs flex flex-col shrink-0 cursor-text"
              >
                <div className="flex items-center justify-between text-slate-400 text-[11px] pb-1 border-b border-[#2b2b2b] shrink-0">
                  <div className="flex items-center gap-4">
                    <span>問題</span>
                    <span>出力</span>
                    <span className="text-white font-bold border-b border-blue-400 pb-0.5">
                      ターミナル（コマンド入力可能）
                    </span>
                  </div>
                  <span className="text-[10px] text-slate-400">
                    例: git add . / git commit -m &quot;update&quot; / git push
                  </span>
                </div>

                <div className="flex-1 overflow-y-auto mt-1.5 space-y-1 text-[11px]">
                  {logs.map((log, index) => (
                    <div key={index} className="flex items-start gap-2">
                      {log.type !== "command" && (
                        <span className="text-slate-500 shrink-0">
                          [{log.timestamp}]
                        </span>
                      )}
                      <span
                        className={`min-w-0 whitespace-pre-wrap break-words ${
                          log.type === "success"
                            ? "text-emerald-400"
                            : log.type === "error"
                              ? "text-rose-400"
                              : log.type === "command"
                                ? "text-amber-300 font-semibold"
                                : "text-slate-300"
                        }`}
                      >
                        {log.message}
                      </span>
                    </div>
                  ))}

                  {/* 実際のコマンド入力フォーム */}
                  <form
                    onSubmit={handleCommandSubmit}
                    className="flex items-center gap-1.5 text-slate-200 pt-0.5"
                  >
                    <span className="text-emerald-400 shrink-0">
                      PS C:\GitBuddy\{repoInfo?.repo ?? "my-project"}&gt;
                    </span>
                    <input
                      ref={terminalInputRef}
                      disabled={isCheckingJudge}
                      type="text"
                      value={commandInput}
                      onChange={(e) => setCommandInput(e.target.value)}
                      placeholder="ここに git コマンドを入力して Enter..."
                      className="flex-1 bg-transparent text-white placeholder:text-slate-600 focus:outline-none"
                    />
                  </form>
                  <div ref={terminalEndRef} />
                </div>
              </div>

              {/* VS Code ステータスバー */}
              <div className="h-5 bg-[#007acc] px-3 flex items-center justify-between text-[10px] text-white font-medium select-none shrink-0">
                <div className="flex items-center gap-3">
                  <span>
                    ⑂ {currentBranch}
                    {!areFilesEqual(files, committedFiles) ||
                    stagedFiles !== null
                      ? "*"
                      : ""}
                  </span>
                  <span>
                    {hasPullRequest
                      ? "PR Open"
                      : hasPushed
                        ? "✓ Pushed"
                        : "⊗ 0 ⚠ 0"}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span>スペース: 2</span>
                  <span>UTF-8</span>
                  <span>{activeFile.split(".").pop()?.toUpperCase()}</span>
                </div>
              </div>
            </section>

            {/* 右ペイン：ミッション進捗＆ヒント */}
            <section className="lg:w-[270px] xl:w-[290px] shrink-0 flex flex-col gap-3 min-h-0">
              <div className="bg-white/95 backdrop-blur rounded-2xl p-4 shadow-[0_6px_20px_rgba(59,130,246,0.08)] border border-blue-100/90 flex-1 min-h-0 overflow-y-auto">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2 text-[#2563eb] font-extrabold text-sm">
                    <span>🚩</span>
                    <span>ミッションの進捗</span>
                  </div>
                  <span className="text-sm font-extrabold text-[#1e3a8a]">
                    {completedCount} / {missions.length}
                  </span>
                </div>

                <div className="w-full h-1.5 bg-blue-100 rounded-full overflow-hidden mb-3">
                  <div
                    className="h-full bg-gradient-to-r from-blue-500 to-indigo-500 transition-all duration-500"
                    style={{
                      width: `${
                        missions.length > 0
                          ? (completedCount / missions.length) * 100
                          : 0
                      }%`,
                    }}
                  />
                </div>

                <ul className="space-y-2">
                  {missions.map((mission) => (
                    <li
                      key={mission.id}
                      className={`p-2.5 rounded-xl border flex items-center gap-2.5 transition ${
                        mission.completed
                          ? "bg-emerald-50/80 border-emerald-200 text-emerald-900"
                          : "bg-[#f8fbff] border-blue-100/80 text-[#1e3a8a]"
                      }`}
                    >
                      {mission.completed ? (
                        <span className="w-4 h-4 rounded-full bg-emerald-500 text-white text-[10px] flex items-center justify-center shrink-0 font-bold">
                          ✓
                        </span>
                      ) : (
                        <span className="w-4 h-4 rounded-full border-2 border-blue-300 bg-white shrink-0" />
                      )}
                      <span className="text-xs font-extrabold leading-snug">
                        {mission.label}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* ヒントページへ遷移 */}
              <button
                onClick={() => router.push(`/quest/${questId}/hint`)}
                disabled={isCheckingJudge}
                className="bg-white/95 hover:bg-white backdrop-blur rounded-2xl px-4 py-3 shadow-[0_6px_20px_rgba(59,130,246,0.08)] border border-blue-100/90 flex items-center justify-between transition group shrink-0"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-amber-100/90 border border-amber-200 flex items-center justify-center text-sm">
                    💡
                  </div>
                  <span className="text-sm font-extrabold text-[#1e3a8a] group-hover:text-blue-600">
                    ヒントを見る
                  </span>
                </div>
                <span className="text-blue-500 font-extrabold group-hover:translate-x-0.5 transition">
                  &gt;
                </span>
              </button>
            </section>
          </main>

          {/* 下部フッター（戻るボタンを削除し、吹き出しを広く表示） */}
          <footer className="max-w-[1440px] w-full mx-auto px-4 lg:px-6 pb-3 pt-1 flex flex-col md:flex-row items-center justify-between gap-4 relative z-10 shrink-0">
            {/* キャラクター吹き出し */}
            <div className="flex-1 w-full bg-white/95 backdrop-blur rounded-2xl px-4 py-2.5 shadow-[0_6px_22px_rgba(59,130,246,0.1)] border border-blue-100 flex items-center gap-3.5">
              <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-blue-100 to-indigo-100 border border-blue-200 shrink-0 overflow-hidden flex items-center justify-center shadow-inner">
                <Image
                  src={character.image}
                  alt={quest.characterName}
                  width={56}
                  height={56}
                  className={`w-full h-full object-cover ${character.avatarClass}`}
                />
              </div>
              <div className="flex-1">
                <span className="inline-block px-3 py-0.5 rounded-full bg-gradient-to-r from-[#4b89f5] to-[#68a0ff] text-white text-[11px] font-extrabold mb-0.5 shadow-xs">
                  {quest.characterName}
                </span>
                <p className="text-[13px] font-extrabold text-[#1e3a8a] leading-snug whitespace-pre-line">
                  {dialogue}
                </p>
              </div>
            </div>

            <div className="flex flex-col items-end self-end md:self-center">
              <button
                onClick={handleCheckSubmission}
                disabled={isCheckingJudge || isGeneratingRepo}
                className="px-7 py-3 rounded-full bg-gradient-to-r from-[#5a94f8] to-[#3b76f6] hover:from-[#4884ec] hover:to-[#2b65e6] text-white font-extrabold text-sm shadow-[0_6px_16px_rgba(59,118,246,0.38)] border border-white/40 flex items-center gap-2 transition disabled:opacity-60"
              >
                {isCheckingJudge ? (
                  <span>⏳ 判定中...</span>
                ) : (
                  <>
                    <span className="text-xs">▶</span>
                    <span>提出する</span>
                  </>
                )}
              </button>
            </div>
          </footer>
        </div>
      </Layout>
    </div>
  );
}
