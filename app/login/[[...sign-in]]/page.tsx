import { SignIn } from "@clerk/nextjs";
import { Suspense } from "react";

export default function LoginPage() {
  return (
    <Suspense fallback={<p>読み込み中…</p>}>
      <SignIn forceRedirectUrl="/connect" signUpForceRedirectUrl="/connect" />
    </Suspense>
  );
}
