import { connectDB } from "@/lib/db";
import User from "@/lib/models/User";
import bcrypt from "bcrypt";
import { generateToken } from "@/lib/auth";
import { cookies } from "next/headers";
import { getClientIP, rateLimitCheck, createRateLimitResponse, resetRateLimit } from "@/lib/rateLimiter";

interface AgentLoginBody {
  readonly email?: string;
  readonly password?: string;
  readonly rememberMe?: boolean;
}

export async function POST(req: Request): Promise<Response> {
  try {
    // Rate limiting: 20 attempts per 5 minutes per IP
    const clientIP = getClientIP(req);
    const limitInfo = rateLimitCheck(clientIP, {
      maxRequests: 20,
      windowMs: 5 * 60 * 1000,
      keyPrefix: "agent_login",
    });

    if (!limitInfo.allowed) {
      return createRateLimitResponse(limitInfo);
    }

    await connectDB();

    const { email, password, rememberMe }: AgentLoginBody = await req.json();

    // Validate required fields
    if (!email || !password) {
      return Response.json(
        { error: "Invalid credentials" },
        { status: 401 }
      );
    }

    // Find agent by email - exclude password from initial query
    const user = await User.findOne({ email: email.toLowerCase().trim(), role: "agent" });
    if (!user) {
      return Response.json(
        { error: "Invalid credentials" },
        { status: 401 }
      );
    }

    // Verify password
    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      return Response.json(
        { error: "Invalid credentials" },
        { status: 401 }
      );
    }

    // Generate JWT token
    const token = generateToken(
      { id: user._id.toString(), role: user.role },
      rememberMe
    );

    // Set cookie with security flags
    const cookieStore = await cookies();
    cookieStore.set("token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      // lax: session survives top-level return from Stripe Checkout / OAuth (strict omits cookie on cross-site redirect)
      sameSite: "lax",
      path: "/",
      maxAge: rememberMe ? 60 * 60 * 24 * 30 : 60 * 60 * 24,
    });

    return Response.json({ message: "Logged in" });
  } catch (err: unknown) {
    console.error("Agent login error:", err);
    return Response.json(
      { error: "Login failed" },
      { status: 500 }
    );
  }
}