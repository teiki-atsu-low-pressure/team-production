"use client";

import React, { useState, useEffect, useRef, Suspense } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { Layout } from "../../../../components/Layout";
import type { QuestCheckResult } from "@/lib/quest-check";

// ★ バックエンドのAPIが完成して繋ぐときは false に変更してください
const USE_MOCK_API = true;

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

interface QuestProgress {
  repoInfo: {
    owner: string;
    repo: string;
    url: string;
  } | null;
  activeFile: string;
  files: Record<string, string>;
  isDirty: boolean;
  currentBranch: string;
  hasStaged: boolean;
  hasCommitted: boolean;
  hasPushed: boolean;
  hasPullRequest: boolean;
  missions: MissionStep[];
  dialogue: string;
  logs: QuestSyncLog[];
}

const getQuestStorageKey = (questId: string) =>
  `gitbuddy_quest_progress_${questId}`;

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

const loadQuestProgress = (questId: string): Partial<QuestProgress> | null => {
  try {
    const saved = window.localStorage.getItem(getQuestStorageKey(questId));

    if (!saved) return null;

    return JSON.parse(saved) as Partial<QuestProgress>;
  } catch {
    return null;
  }
};

const QUEST_MASTER: Record<string, QuestMasterItem> = {
  "1": {
    title: "第1話「始まりのプロジェクト」",
    description:
      "GitHubアカウントを使って、新しいリポジトリを作成しよう！下のボタンから練習用リポジトリを自動生成し、GitHub上でリポジトリを確認してください。",
    characterName: "カイ",
    initialDialogue:
      "よし、準備はできたな。\nさっそく練習用リポジトリを自動生成してみようぜ！",
    repoCreatedDialogue:
      "よし、GitHub上で練習用リポジトリが自動生成されたな。『GitHubでリポジトリを開く ↗』やターミナルで状態を確認して「提出する」を押そうぜ！",
    clearedDialogue:
      "ふん、まあ最初の一歩としては悪くない。次は実際に履歴を記録してもらうぞ！",
    targetFile: "README.md",
    sampleCode: `# GitBuddy 練習用プロジェクト\n\n第1話：リポジトリの作成と確認\nGitHub上でリポジトリが正しく作成されているか確認しよう！`,
    initialMissions: [
      "GitHubアカウントの連携",
      "練習用リポジトリの自動生成",
      "リポジトリの状態を確認する（git status 等）",
    ],
  },
  "2": {
    title: "第2話「開発の記録」",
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
    title: "第3話「仲間とつながる場所」",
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
    title: "第4話「交差する開発」",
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
    title: "第5話「開発の衝突」",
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
    title: "第6話「コードを提出せよ」",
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
    title: "第7話「開発チームの司令塔」",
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
    title: "第8話「予期せぬエラー」",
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
    title: "第9話「僕たちの完成形」",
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
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#e6f0ff] flex items-center justify-center text-blue-700 font-bold">
          クエスト画面を読み込み中...
        </div>
      }
    >
      <QuestPlayContent />
    </Suspense>
  );
}

function QuestPlayContent() {
  const router = useRouter();
  const params = useParams();
  const questId = String(params?.id ?? "1");

  const quest = QUEST_MASTER[questId] ?? QUEST_MASTER["1"];
  const character =
    CHARACTER_CONFIG[quest.characterName] ?? CHARACTER_CONFIG["カイ"];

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

  // ★ VS Code風エディタで編集可能なファイル管理ステート
  const [activeFile, setActiveFile] = useState<string>(quest.targetFile);
  const [files, setFiles] = useState<Record<string, string>>(() => {
    const readmeContent = `# GitBuddy Quest 0${questId}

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
  const [isDirty, setIsDirty] = useState(false);

  // ★ ターミナル入力・擬似Git状態管理
  const [commandInput, setCommandInput] = useState("");
  const [currentBranch, setCurrentBranch] = useState("main");
  const [hasStaged, setHasStaged] = useState(false);
  const [hasCommitted, setHasCommitted] = useState(false);
  const [hasPushed, setHasPushed] = useState(false);
  const [hasPullRequest, setHasPullRequest] = useState(false);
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

  const [logs, setLogs] = useState<QuestSyncLog[]>([
    {
      timestamp: "09:30:00",
      message: `Quest 0${questId} の実践画面を起動しました（エディタ編集・ターミナル入力が可能です）`,
      type: "info",
    },
  ]);

  // 保存されているクエスト進捗を復元
  useEffect(() => {
    // クエストごとの初期状態にリセット
    setRepoInfo(null);
    setActiveFile(quest.targetFile);

    const readmeContent = `# GitBuddy Quest 0${questId}

${quest.title}
${quest.description}`;

    setFiles(
      quest.targetFile === "README.md"
        ? { "README.md": quest.sampleCode }
        : {
            [quest.targetFile]: quest.sampleCode,
            "README.md": readmeContent,
          },
    );

    setIsDirty(false);
    setCurrentBranch("main");
    setHasStaged(false);
    setHasCommitted(false);
    setHasPushed(false);
    setHasPullRequest(false);

    setMissions(
      quest.initialMissions.map((label, idx) => ({
        id: `m-${idx}`,
        label,
        completed: false,
      })),
    );

    setDialogue(quest.initialDialogue);

    setLogs([
      {
        timestamp: "09:30:00",
        message: `Quest 0${questId} の実践画面を起動しました（エディタ編集・ターミナル入力が可能です）`,
        type: "info",
      },
    ]);

    const savedProgress = loadQuestProgress(questId);

    if (savedProgress) {
      if (savedProgress.repoInfo !== undefined) {
        setRepoInfo(savedProgress.repoInfo);
      }
      if (savedProgress.activeFile !== undefined) {
        setActiveFile(savedProgress.activeFile);
      }
      if (savedProgress.files !== undefined) {
        setFiles(savedProgress.files);
      }
      if (savedProgress.isDirty !== undefined) {
        setIsDirty(savedProgress.isDirty);
      }
      if (savedProgress.currentBranch !== undefined) {
        setCurrentBranch(savedProgress.currentBranch);
      }
      if (savedProgress.hasStaged !== undefined) {
        setHasStaged(savedProgress.hasStaged);
      }
      if (savedProgress.hasCommitted !== undefined) {
        setHasCommitted(savedProgress.hasCommitted);
      }
      if (savedProgress.hasPushed !== undefined) {
        setHasPushed(savedProgress.hasPushed);
      }
      if (savedProgress.hasPullRequest !== undefined) {
        setHasPullRequest(savedProgress.hasPullRequest);
      }
      if (savedProgress.missions !== undefined) {
        setMissions(savedProgress.missions);
      }
      if (savedProgress.dialogue !== undefined) {
        setDialogue(savedProgress.dialogue);
      }
      if (savedProgress.logs !== undefined) {
        setLogs(savedProgress.logs);
      }
    }

    setLoadedQuestId(questId);
    // 復元処理が完了したことを通知
    setIsProgressLoaded(true);
  }, [
    questId,
    quest.description,
    quest.initialDialogue,
    quest.initialMissions,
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
      isDirty,
      currentBranch,
      hasStaged,
      hasCommitted,
      hasPushed,
      hasPullRequest,
      missions,
      dialogue,
      logs,
    };

    try {
      window.localStorage.setItem(
        getQuestStorageKey(questId),
        JSON.stringify(progress),
      );
    } catch (error) {
      console.error("クエスト進捗の保存に失敗しました:", error);
    }
  }, [
    isProgressLoaded,
    questId,
    repoInfo,
    activeFile,
    files,
    isDirty,
    currentBranch,
    hasStaged,
    hasCommitted,
    hasPushed,
    hasPullRequest,
    missions,
    dialogue,
    logs,
    loadedQuestId,
  ]);

  // ログ追加時にターミナルを自動スクロール
  useEffect(() => {
    terminalEndRef.current?.scrollIntoView({ behavior: "smooth" });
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
      const saved = window.localStorage.getItem("gitbuddy_completed_quests");
      const parsed = saved ? JSON.parse(saved) : [];
      const next = Array.from(
        new Set([
          ...(Array.isArray(parsed) ? parsed.map(String) : []),
          String(id),
        ]),
      );
      window.localStorage.setItem(
        "gitbuddy_completed_quests",
        JSON.stringify(next),
      );
    } catch {
      // 保存失敗時は無視
    }
  };

  // エディタの文字変更ハンドラ
  const handleCodeChange = (newValue: string) => {
    setFiles((prev) => ({
      ...prev,
      [activeFile]: newValue,
    }));
    setIsDirty(true);

    // 第5話：コンフリクトマーカーが消えたら1つ目のミッション達成
    if (
      questId === "5" &&
      activeFile === "style.css" &&
      !newValue.includes("<<<<<<<") &&
      !newValue.includes("=======") &&
      !newValue.includes(">>>>>>>")
    ) {
      completeMissionStep(0);
    }

    // 第8話：status-error が消えて status-ok になったら2つ目のミッション達成
    if (
      questId === "8" &&
      activeFile === "index.html" &&
      !newValue.includes("status-error") &&
      newValue.includes("status-ok")
    ) {
      completeMissionStep(1);
    }
  };

  // Ctrl+S / Cmd+S 保存ハンドラ
  const handleSaveFile = () => {
    setIsDirty(false);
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
    const rawCmd = commandInput.trim();
    if (!rawCmd) return;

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
      setLogs((prev) => [
        ...prev,
        {
          timestamp: now,
          message: `On branch ${currentBranch} / ${
            hasStaged
              ? "Changes to be committed (staged)"
              : isDirty || files[quest.targetFile] !== quest.sampleCode
                ? "Changes not staged for commit: modified " + activeFile
                : "nothing to commit, working tree clean"
          }`,
          type: "info",
        },
      ]);
      return;
    }

    // 2. git pull / git clone
    if (cmd.startsWith("git pull") || cmd.startsWith("git clone")) {
      if (questId === "3") {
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
    if (
      cmd.startsWith("git branch ") ||
      cmd.startsWith("git switch ") ||
      cmd.startsWith("git checkout -b ") ||
      cmd.startsWith("git checkout ")
    ) {
      const parts = rawCmd.split(/\s+/);
      const branchName = parts[parts.length - 1];
      if (branchName && branchName !== "main" && !branchName.startsWith("-")) {
        setCurrentBranch(branchName);
        if (["4", "6", "7", "9"].includes(questId)) {
          completeMissionStep(0);
        }
        setLogs((prev) => [
          ...prev,
          {
            timestamp: now,
            message: `Switched to a new branch '${branchName}'`,
            type: "success",
          },
        ]);
        setDialogue(
          `よし、ブランチ「${branchName}」に切り替わったな！次は変更をコミット＆プッシュしようぜ！`,
        );
      } else {
        setLogs((prev) => [
          ...prev,
          {
            timestamp: now,
            message: `Current branch: ${currentBranch}（作業用ブランチ名を指定してください 例: git switch -c feature-1）`,
            type: "info",
          },
        ]);
      }
      return;
    }

    // 4. git add
    if (cmd.startsWith("git add")) {
      setIsDirty(false);
      setHasStaged(true);
      setLogs((prev) => [
        ...prev,
        {
          timestamp: now,
          message: "変更をステージングエリア（index）に追加しました。",
          type: "success",
        },
      ]);
      return;
    }

    // 5. git commit
    if (cmd.startsWith("git commit")) {
      if (!hasStaged) {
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

      setHasStaged(false);
      setHasCommitted(true);
      setHasPushed(false);

      if (["2", "3", "4", "5"].includes(questId)) {
        completeMissionStep(1);
      }
      setLogs((prev) => [
        ...prev,
        {
          timestamp: now,
          message: `[${currentBranch} 1a2b3c4] コミットを作成しました！`,
          type: "success",
        },
      ]);
      setDialogue(
        "コミット成功だ！次は git push でリモートリポジトリに送信しよう！",
      );
      return;
    }

    // 6. git push
    if (cmd.startsWith("git push")) {
      if (!hasCommitted || hasStaged) {
        setLogs((prev) => [
          ...prev,
          {
            timestamp: now,
            message:
              "Everything up-to-date（プッシュする新しいコミットがありません。先に編集 → git add . → git commit を実行してください）",
            type: "error",
          },
        ]);
        return;
      }
      setHasPushed(true);

      if (["2", "3", "4", "5", "8"].includes(questId)) {
        completeMissionStep(2);
      }
      if (["6", "7", "9"].includes(questId)) {
        completeMissionStep(0);
        completeMissionStep(1);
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

      if (["6", "7", "9"].includes(questId)) {
        setDialogue(
          "プッシュ完了！最後は gh pr create と入力して Pull Request を作成しよう！",
        );
      } else {
        setDialogue(
          "リモートへのプッシュが完了したぞ！右下の「▶ 提出する」ボタンからクリア判定を受けよう！",
        );
      }
      return;
    }

    // 7. gh pr create (Pull Request 作成)
    if (cmd.startsWith("gh pr create") || cmd === "pr") {
      if (!hasPushed) {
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
      if (["6", "7", "9"].includes(questId)) {
        completeMissionStep(1);
        completeMissionStep(2);
      }
      setLogs((prev) => [
        ...prev,
        {
          timestamp: now,
          message: `Pull Request #1 を作成しました (${currentBranch} -> main)`,
          type: "success",
        },
      ]);
      setDialogue(
        "Pull Request の作成を確認したぞ！右下の「▶ 提出する」を押して完了だ！",
      );
      return;
    }

    // 8. git log / git diff
    if (cmd.startsWith("git log") || cmd.startsWith("git diff")) {
      if (questId === "8") {
        completeMissionStep(0);
      }
      setLogs((prev) => [
        ...prev,
        {
          timestamp: now,
          message: cmd.startsWith("git diff")
            ? `- <div id="app" class="status-error">\n+ <div id="app" class="status-ok">`
            : `commit 8f9e0d1 (HEAD -> ${currentBranch}) fix: check status`,
          type: "info",
        },
      ]);
      return;
    }

    // 9. help
    if (cmd === "help") {
      setLogs((prev) => [
        ...prev,
        {
          timestamp: now,
          message:
            '使用可能コマンド: git status / git add . / git commit -m "msg" / git push / git pull / git switch -c ブランチ名 / gh pr create',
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
        message: `コマンド '${rawCmd}' を認識しました。（ヒント: help と打つと使えるコマンド一覧が見られます）`,
        type: "info",
      },
    ]);
  };

  // ① 練習用リポジトリの自動生成
  const handleCreateRepository = async () => {
    setIsGeneratingRepo(true);
    try {
      if (USE_MOCK_API) {
        await new Promise((resolve) => setTimeout(resolve, 600));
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
            message: `[DEMO] 練習用リポジトリを作成しました: ${mockData.url}`,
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

      if (!res.ok) {
        throw new Error("リポジトリの自動生成に失敗しました");
      }

      const data = await res.json();
      setRepoInfo(data);
      completeMissionStep(0);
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
      setIsGeneratingRepo(false);
    }
  };

  // ② クリア判定の実行
  const handleCheckSubmission = async () => {
    if (!repoInfo) {
      setDialogue(
        "おいおい、まずは左のボタンから練習用リポジトリを作らないと判定できないぜ？",
      );
      return;
    }

    setIsCheckingJudge(true);
    try {
      if (USE_MOCK_API) {
        await new Promise((resolve) => setTimeout(resolve, 800));
        setMissions((prev) => prev.map((m) => ({ ...m, completed: true })));
        setDialogue(quest.clearedDialogue);
        setLogs((prev) => [
          ...prev,
          {
            timestamp: getCurrentTime(),
            message: "すべての達成条件を確認しました！クリア画面へ移動します…",
            type: "success",
          },
        ]);
        markQuestAsCompleted(questId);
        setTimeout(() => {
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

      if (!res.ok) {
        const errData = await res.json();
        setDialogue(`確認中にエラーが出たみたいだ：${errData.message}`);
        return;
      }

      const result: QuestCheckResult = await res.json();

      setMissions(
        result.checks.map((check, idx) => ({
          id: `check-${idx}`,
          label: check.message,
          completed: check.passed,
        })),
      );

      if (result.passed) {
        setDialogue(quest.clearedDialogue);
        setLogs((prev) => [
          ...prev,
          {
            timestamp: getCurrentTime(),
            message: "すべての達成条件を確認しました！クリア画面へ移動します…",
            type: "success",
          },
        ]);
        markQuestAsCompleted(questId);
        setTimeout(() => {
          router.push(`/quest/${questId}/clear`);
        }, 1200);
      } else {
        const firstFailed = result.checks.find((c) => !c.passed);
        if (firstFailed) {
          setDialogue(
            `まだ終わっていない条件があるぜ。「${firstFailed.message}」を確認しな！`,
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
      const errorMessage =
        error instanceof Error
          ? error.message
          : "クリア判定中に予期しないエラーが発生しました。";

      setDialogue(
        "クリア判定に失敗したみたいだ。通信環境を確認して、もう一度試してくれ！",
      );

      setLogs((prev) => [
        ...prev,
        {
          timestamp: getCurrentTime(),
          message: errorMessage,
          type: "error",
        },
      ]);
    } finally {
      setIsCheckingJudge(false);
    }
  };

  const currentCode = files[activeFile] ?? "";
  const lineCount = currentCode.split("\n").length;

  return (
    <div className="quest-play-wrapper">
      {/* 共通Layoutのヘッダーだけを残し、左側の縦長サイドバー（aside）を非表示にする */}
      <style jsx global>{`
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
              {questId === "9" ? "Final Quest" : `Quest 0${questId}`}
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
                      {questId === "9" ? "Final Quest" : `Quest 0${questId}`}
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
                      disabled={isGeneratingRepo || !!repoInfo}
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
                      href={repoInfo?.url || "#"}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => {
                        if (!repoInfo) e.preventDefault();
                      }}
                      className={`w-full py-2.5 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 border transition ${
                        repoInfo
                          ? "bg-white hover:bg-blue-50 text-blue-700 border-blue-300 shadow-sm"
                          : "bg-slate-50 text-slate-400 border-slate-200 cursor-not-allowed"
                      }`}
                    >
                      <span>② GitHubでリポジトリを開く ↗</span>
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
                    className="hover:text-white transition"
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
                      className="px-2 py-0.5 rounded bg-blue-600 hover:bg-blue-500 text-white text-[10px] font-bold transition"
                    >
                      保存 (Ctrl+S)
                    </button>
                  )}
                  <span
                    className={`w-2 h-2 rounded-full ${
                      repoInfo ? "bg-emerald-400 animate-pulse" : "bg-slate-400"
                    }`}
                  />
                  <span
                    className={`font-bold text-[10px] ${
                      repoInfo ? "text-emerald-400" : "text-slate-400"
                    }`}
                  >
                    {repoInfo ? "同期中" : "編集可能"}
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
                      クリックしてコードを直接編集できます
                    </span>
                  </div>

                  {/* 行番号 ＋ テキストエリア */}
                  <div className="flex-1 flex overflow-hidden font-mono text-xs relative">
                    <div
                      aria-hidden="true"
                      className="w-10 py-3.5 pr-2 text-right text-slate-500 select-none bg-[#1e1e1e] border-r border-[#2b2b2b] leading-relaxed overflow-hidden"
                    >
                      {Array.from({ length: Math.max(lineCount, 12) }).map(
                        (_, i) => (
                          <div key={i}>{i + 1}</div>
                        ),
                      )}
                    </div>
                    <textarea
                      value={currentCode}
                      onChange={(e) => handleCodeChange(e.target.value)}
                      onKeyDown={(e) => {
                        if ((e.ctrlKey || e.metaKey) && e.key === "s") {
                          e.preventDefault();
                          handleSaveFile();
                        }
                      }}
                      spellCheck={false}
                      aria-label="コードエディタ"
                      className="flex-1 bg-[#1e1e1e] text-sky-200 p-3.5 leading-relaxed resize-none focus:outline-none selection:bg-blue-500/40"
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
                        className={
                          log.type === "success"
                            ? "text-emerald-400"
                            : log.type === "error"
                              ? "text-rose-400"
                              : log.type === "command"
                                ? "text-amber-300 font-semibold"
                                : "text-slate-300"
                        }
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
                  <span>⑂ {currentBranch}*</span>
                  <span>
                    {hasPullRequest
                      ? "PR #1 Open"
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
                      width: `${(completedCount / missions.length) * 100}%`,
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
                disabled={isCheckingJudge}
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
