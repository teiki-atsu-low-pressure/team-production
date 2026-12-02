import { SignIn } from "@clerk/nextjs";
/*import { Suspense } from "react";

export default function LoginPage() {
  return (
    <main style={{ padding: "2rem" }}>
      <h1>ログイン画面</h1>
      <Suspense fallback={<p>ログインフォームを読み込み中…</p>}>
        <SignIn />
      </Suspense>
    </main>
  );
}*/
import Link from "next/link";

export default function LoginPage() {
  return (
    <main style={{ padding: "2rem" }}>
      <h1>ログイン画面</h1>
      <p>現在は開発中のため認証機能を停止しています。</p>
      <Link href="/quest">クエスト画面へ</Link>
    </main>
  );
}
