import { SignOutButton } from "@clerk/nextjs";
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { Suspense } from "react";

export default function MyPage() {
  return (
    <Suspense fallback={<p>ログイン状態を確認中…</p>}>
      <AuthenticatedMyPage />
    </Suspense>
  );
}

async function AuthenticatedMyPage() {
  const { userId } = await auth();

  if (!userId) {
    redirect("/login");
  }

  return (
    <main style={{ padding: "2rem" }}>
      <h1>マイページ画面</h1>
      <p>ここにマイページの内容を表示します</p>

      <SignOutButton redirectUrl="/login">
        <button type="button" className="m-4 w-fit rounded border px-3 py-1">
          ログアウト
        </button>
      </SignOutButton>
    </main>
  );
}
