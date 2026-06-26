import { connectDB } from "@/lib/db";
import User from "@/lib/models/User";
import bcrypt from "bcrypt";
import { generateToken } from "@/lib/auth";
import { cookies } from "next/headers";
import { getClientIP, rateLimitCheck, createRateLimitResponse, resetRateLimit } from "@/lib/rateLimiter";

interface BuyerLoginBody {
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
      keyPrefix: "buyer_login",
    });

    if (!limitInfo.allowed) {
      return createRateLimitResponse(limitInfo);
    }

    await connectDB();

    const { email, password, rememberMe }: BuyerLoginBody = await req.json();

    // Validate required fields
    if (!email || !password) {
      return Response.json(
        { error: "Invalid email or password" },
        { status: 401 }
      );
    }

    // Find buyer by email
    const user = await User.findOne({ email: email.toLowerCase().trim(), role: "buyer" });
    if (!user) {
      return Response.json(
        { error: "Invalid email or password" },
        { status: 401 }
      );
    }

    // Verify password
    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      return Response.json(
        { error: "Invalid email or password" },
        { status: 401 }
      );
    }

    // Generate JWT token
    // TYPE FIX: Convert ObjectId to string for token payload
    const token = generateToken(
      { id: user._id.toString(), role: user.role, email: user.email },
      rememberMe
    );

    // Set cookie with security flags
    const cookieStore = await cookies();
    cookieStore.set("token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: rememberMe ? 60 * 60 * 24 * 30 : 60 * 60 * 24,
    });

    // Clear rate limit on success so the user isn't penalised for earlier failed attempts
    resetRateLimit(clientIP, "buyer_login");

    return Response.json(
      {
        message: "Logged in successfully",
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
        },
      },
      { status: 200 }
    );
  } catch (err: unknown) {
    console.error("Buyer login error:", err);
    return Response.json(
      { error: "Login failed" },
      { status: 500 }
    );
  }
}