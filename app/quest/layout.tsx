import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { isGitHubConnected } from "@/lib/github-connection-status";

export default function QuestLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<p>GitHub連携状態を確認中…</p>}>
      <AuthenticatedQuest>{children}</AuthenticatedQuest>
    </Suspense>
  );
}

async function AuthenticatedQuest({ children }: { children: ReactNode }) {
  // ログイン状態を確認
  const { userId } = await auth();

  if (!userId) {
    redirect("/login");
  }

  // GitHub連携状態を確認
  const connected = await isGitHubConnected(userId);

  if (!connected) {
    redirect("/connect");
  }

  return <>{children}</>;
}
