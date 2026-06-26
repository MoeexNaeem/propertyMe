import type { NextRequest } from "next/server";
import { runEdgeAuthProxy } from "@/lib/edgeAuthProxy";

/**
 * Next.js 16+ edge entry (replaces `middleware.ts`).
 * @see https://nextjs.org/docs/app/api-reference/file-conventions/proxy
 */
export async function proxy(req: NextRequest) {
  return await runEdgeAuthProxy(req);
}

/** Must be static strings (Next analyzes this at build time). Keep in sync with `src/lib/edgeAuthProxy.ts`. */
export const config = {
  matcher: [
    "/agent/:path*",
    "/admin/:path*",
    "/buyer/:path*",
    "/dashboard/:path*",
    "/login",
    "/signup",
  ],
};
