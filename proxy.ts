import { clerkMiddleware } from "@clerk/nextjs/server";

export default clerkMiddleware();

export const config = {
  matcher: ["/", "/login/:path*", "/quest/:path*", "/study", "/__clerk/:path*"],
};
