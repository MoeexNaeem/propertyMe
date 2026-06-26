/**
 * Shared edge auth + CSP logic for `src/proxy.ts`.
 * Matcher paths are defined only in `src/proxy.ts` (Next.js requires a static `config.matcher`).
 *
 * Auth sources must match `getAuthUser`: (1) httpOnly `token` cookie from email/password login,
 * (2) NextAuth session cookie from Google OAuth (`getToken` / `NEXTAUTH_SECRET`).
 */
import { NextRequest, NextResponse } from "next/server";
import { getToken } from "next-auth/jwt";
import { jwtVerify } from "jose";

interface DecodedToken {
  id: string;
  role: "agent" | "admin" | "buyer";
  iat?: number;
  exp?: number;
}

const PUBLIC_ROUTES = [
  "/admin/login",
  "/login",
  "/signup",
  "/forgot-password",
  "/reset-password",
  "/",
  "/listings",
  "/districts",
  "/properties",
  "/contact",
  "/agents",
] as const;

const CSP_PUBLIC =
  "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' https:; font-src 'self';";
const isDev = process.env.NODE_ENV === "development";
const CSP_PROTECTED = `default-src 'self'; connect-src 'self'; script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}; style-src 'self' 'unsafe-inline'; img-src 'self' https:;`;

function loginUrlForPath(pathname: string, req: NextRequest): URL {
  if (pathname.startsWith("/admin")) {
    return new URL("/admin/login", req.url);
  }
  return new URL("/login", req.url);
}

function isRole(
  r: string | undefined
): r is DecodedToken["role"] {
  return r === "agent" || r === "admin" || r === "buyer";
}

/**
 * Resolve identity for edge checks: custom app JWT first, then NextAuth session JWT.
 */
async function resolveUserForProtectedRoute(
  req: NextRequest
): Promise<DecodedToken | null> {
  const customCookie = req.cookies.get("token")?.value;

  if (customCookie) {
    try {
      const secretValue = process.env.JWT_SECRET;
      if (!secretValue) {
        throw new Error("JWT_SECRET not configured");
      }

      const secret = new TextEncoder().encode(secretValue);
      const { payload } = await jwtVerify(customCookie, secret, {
        issuer: "sglanded",
        audience: "sglanded-users",
      });
      const decoded = payload as unknown as DecodedToken;
      if (decoded.id && isRole(decoded.role)) {
        return decoded;
      }
    } catch {
      // Invalid/expired app token — try NextAuth (e.g. user switched to Google sign-in)
    }
  }

  const nextAuthSecret = process.env.NEXTAUTH_SECRET;
  if (!nextAuthSecret) {
    return null;
  }

  const session = await getToken({ req, secret: nextAuthSecret });
  if (!session) {
    return null;
  }

  const id =
    (typeof session.id === "string" && session.id) ||
    (typeof session.sub === "string" && session.sub) ||
    "";
  const roleRaw = session.role as string | undefined;

  if (!id || !isRole(roleRaw)) {
    return null;
  }

  return { id, role: roleRaw };
}

/**
 * Edge auth + CSP for matched routes. Used by `src/proxy.ts` (Next.js 16+).
 */
export async function runEdgeAuthProxy(req: NextRequest): Promise<NextResponse> {
  const { pathname } = req.nextUrl;

  const isPublicRoute = PUBLIC_ROUTES.some((route) => {
    if (route === "/") return pathname === "/";
    return pathname === route || pathname.startsWith(`${route}/`);
  });

  if (isPublicRoute) {
    const response = NextResponse.next();
    response.headers.set("Content-Security-Policy", CSP_PUBLIC);
    return response;
  }

  const isProtectedRoute =
    pathname.startsWith("/agent") ||
    pathname.startsWith("/admin") ||
    pathname.startsWith("/buyer") ||
    pathname.startsWith("/dashboard");

  if (isProtectedRoute) {
    try {
      const decoded = await resolveUserForProtectedRoute(req);

      if (!decoded) {
        return NextResponse.redirect(loginUrlForPath(pathname, req));
      }

      if (pathname.startsWith("/agent") && decoded.role !== "agent") {
        return NextResponse.redirect(new URL("/", req.url));
      }

      if (pathname.startsWith("/buyer") && decoded.role !== "buyer") {
        return NextResponse.redirect(new URL("/", req.url));
      }

      if (pathname.startsWith("/admin") && decoded.role !== "admin") {
        return NextResponse.redirect(new URL("/", req.url));
      }

      const response = NextResponse.next();
      response.headers.set("Content-Security-Policy", CSP_PROTECTED);
      return response;
    } catch (err) {
      if (process.env.NODE_ENV === "development") {
        const errorMsg =
          err instanceof Error ? err.message : "Token verification failed";
        console.error("Token verification failed:", errorMsg);
      }
      return NextResponse.redirect(loginUrlForPath(pathname, req));
    }
  }

  return NextResponse.next();
}
