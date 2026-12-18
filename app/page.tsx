import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { isGitHubConnected } from "@/lib/github-connection-status";
import HomeContent from "./HomeContent";
import LoadingScreen from "@/components/LoadingScreen";

export default function HomePage() {
  return (
    <Suspense fallback={<LoadingScreen />}>
      <AuthenticatedHomePage />
    </Suspense>
  );
}

async function AuthenticatedHomePage() {
  const { userId } = await auth();

  if (!userId) {
    redirect("/login");
  }

  const connected = await isGitHubConnected(userId);

  if (!connected) {
    redirect("/connect");
  }

  return <HomeContent />;
}
