import { NextRequest, NextResponse } from "next/server";
import jwt from "jsonwebtoken";
import type { JwtPayload } from "jsonwebtoken";

// ============ TYPES ============

interface DecodedToken extends JwtPayload {
  id: string;
  role: "agent" | "admin" | "buyer";
  iat?: number;
  exp?: number;
}

// ============ CONFIGURATION ============

const PUBLIC_ROUTES = [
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

const CSP_PUBLIC = "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' https:; font-src 'self';";
const CSP_PROTECTED = "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' https:;";

// ============ MIDDLEWARE ============

/**
 * Authentication middleware
 * - Validates JWT tokens
 * - Enforces role-based access control
 * - Redirects unauthenticated users
 * - Sets security headers
 */
export function middleware(req: NextRequest): NextResponse {
  const token = req.cookies.get("token")?.value;
  const { pathname } = req.nextUrl;

  // Check if route is public
  const isPublicRoute = PUBLIC_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(route)
  );

  if (isPublicRoute) {
    // Add Content Security Policy header for public routes
    const response = NextResponse.next();
    response.headers.set("Content-Security-Policy", CSP_PUBLIC);
    return response;
  }

  // Protected routes - require token
  const isProtectedRoute =
    pathname.startsWith("/agent") ||
    pathname.startsWith("/admin") ||
    pathname.startsWith("/buyer") ||
    pathname.startsWith("/dashboard");

  if (isProtectedRoute) {
    if (!token) {
      return NextResponse.redirect(new URL("/login", req.url));
    }

    try {
      // Verify JWT signature and expiration
      const secret = process.env.JWT_SECRET;
      if (!secret) {
        throw new Error("JWT_SECRET not configured");
      }

      const decoded = jwt.verify(token, secret, {
        issuer: "sglanded",
        audience: "sglanded-users",
      }) as DecodedToken;

      // Validate token structure
      if (!decoded.id || !decoded.role) {
        return NextResponse.redirect(new URL("/login", req.url));
      }

      // Agent-only routes
      if (pathname.startsWith("/agent")) {
        if (decoded.role !== "agent") {
          return NextResponse.redirect(new URL("/", req.url));
        }
      }

      // Buyer-only routes
      if (pathname.startsWith("/buyer")) {
        if (decoded.role !== "buyer") {
          return NextResponse.redirect(new URL("/", req.url));
        }
      }

      // Admin-only routes
      if (pathname.startsWith("/admin")) {
        if (decoded.role !== "admin") {
          return NextResponse.redirect(new URL("/", req.url));
        }
      }

      const response = NextResponse.next();
      // Add security headers for protected routes
      response.headers.set("Content-Security-Policy", CSP_PROTECTED);
      return response;
    } catch (err) {
      // Invalid or expired token
      const errorMsg = err instanceof Error ? err.message : "Token verification failed";
      console.error("Token verification failed:", errorMsg);
      return NextResponse.redirect(new URL("/login", req.url));
    }
  }

  return NextResponse.next();
}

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
