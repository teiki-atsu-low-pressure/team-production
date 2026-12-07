import { SignIn } from "@clerk/nextjs";
import { Suspense } from "react";

export default function LoginPage() {
  return (
    <main style={{ padding: "2rem" }}>
      <h1>ログイン画面</h1>
      <Suspense fallback={<p>ログインフォームを読み込み中…</p>}>
        <SignIn />
      </Suspense>
    </main>
  );
}
