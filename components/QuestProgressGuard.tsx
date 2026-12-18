"use client";

import {
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@clerk/nextjs";
import { getUserStorageKey } from "@/lib/user-storage";
import LoadingScreen from "@/components/LoadingScreen";

type Props = {
  questId: string;
  mode: "play" | "story" | "clear" | "epilogue";
  children: ReactNode;
};

type ProgressStatus =
  "loading" | "completed" | "started" | "unstarted" | "error";

type CheckProps = Props & {
  userId: string;
};

function subscribe(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener("gitbuddy-storage-sync", onStoreChange);
  window.addEventListener("pageshow", onStoreChange);

  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener("gitbuddy-storage-sync", onStoreChange);
    window.removeEventListener("pageshow", onStoreChange);
  };
}

function subscribeHydration() {
  return () => {};
}

function getServerHydration() {
  return false;
}

function getClientHydration() {
  return true;
}

function getServerSnapshot(): ProgressStatus {
  return "loading";
}

function readQuestIds(userId: string, key: string): string[] {
  const raw = window.localStorage.getItem(getUserStorageKey(userId, key));

  const parsed: unknown = raw ? JSON.parse(raw) : [];

  if (!Array.isArray(parsed)) {
    throw new Error("クエスト進捗データの形式が正しくありません。");
  }

  return parsed.map(String);
}

function getProgressStatus(userId: string, questId: string): ProgressStatus {
  try {
    const completedIds = readQuestIds(userId, "gitbuddy_completed_quests");

    if (completedIds.includes(questId)) {
      return "completed";
    }

    const startedIds = readQuestIds(userId, "gitbuddy_started_quests");

    return startedIds.includes(questId) ? "started" : "unstarted";
  } catch {
    return "error";
  }
}

export default function QuestProgressGuard(props: Props) {
  const { isLoaded, userId } = useAuth();

  const isHydrated = useSyncExternalStore(
    subscribeHydration,
    getClientHydration,
    getServerHydration,
  );

  if (!isLoaded || !userId || !isHydrated) {
    return <LoadingScreen />;
  }

  const key = `${userId}:${props.questId}:${props.mode}`;

  if (props.mode === "play") {
    return <PlayProgressCheck key={key} {...props} userId={userId} />;
  }

  return <QuestProgressCheck key={key} {...props} userId={userId} />;
}

// プレイ画面への入場時に進捗を確認する。
// プレイ中にクリア情報が保存されても、既存のクリア演出を維持する。
function PlayProgressCheck(props: CheckProps) {
  const [status] = useState<ProgressStatus>(() =>
    getProgressStatus(props.userId, props.questId),
  );

  return <ProgressGate {...props} status={status} />;
}

function QuestProgressCheck(props: CheckProps) {
  const status = useSyncExternalStore(
    subscribe,
    () => getProgressStatus(props.userId, props.questId),
    getServerSnapshot,
  );

  return <ProgressGate {...props} status={status} />;
}

function ProgressGate({
  questId,
  mode,
  children,
  status,
}: CheckProps & { status: ProgressStatus }) {
  const router = useRouter();

  let redirectTo: string | null = null;

  if (status === "completed") {
    if (mode === "play") {
      redirectTo = `/quest/${questId}/clear`;
    }
  } else if (status === "started" || status === "unstarted") {
    if (mode === "clear" || mode === "epilogue") {
      redirectTo = `/quest/${questId}`;
    } else if (mode === "story" && status === "started") {
      redirectTo = `/quest/${questId}/play`;
    } else if (mode === "play" && status === "unstarted") {
      redirectTo = `/quest/${questId}/story`;
    }
  }

  useEffect(() => {
    if (redirectTo) {
      router.replace(redirectTo);
    }
  }, [redirectTo, router]);

  if (status === "loading" || redirectTo) {
    return <LoadingScreen />;
  }

  if (status === "error") {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4">
        <p>クエストの進捗情報を読み込めませんでした。</p>
        <button
          type="button"
          onClick={() => router.replace(`/quest/${questId}`)}
          className="rounded-lg bg-blue-600 px-6 py-2 font-bold text-white"
        >
          クエスト一覧へ戻る
        </button>
      </div>
    );
  }

  return <>{children}</>;
}
