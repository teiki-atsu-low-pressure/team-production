import { SignOutButton } from "@clerk/nextjs";
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
//import { Suspense, type ReactNode } from "react";
/*
export function QuestAccess({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<p>ログイン状態を確認中…</p>}>
      <SignedInQuest>{children}</SignedInQuest>
    </Suspense>
  );
}*/
import type { ReactNode } from "react";

// TODO: 結合テスト時にClerk認証を復元する
export function QuestAccess({ children }: { children: ReactNode }) {
  return <>{children}</>;
}

async function SignedInQuest({ children }: { children: ReactNode }) {
  const { userId } = await auth();

  if (!userId) {
    redirect("/login");
  }

  return (
    <>
      <SignOutButton redirectUrl="/login">
        <button type="button" className="m-4 w-fit rounded border px-3 py-1">
          ログアウト
        </button>
      </SignOutButton>
      {children}
    </>
  );
}
