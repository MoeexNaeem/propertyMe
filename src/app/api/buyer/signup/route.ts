import { connectDB } from "@/lib/db";
import User from "@/lib/models/User";
import bcrypt from "bcrypt";
import { validateBuyerSignup, sanitizeInput } from "@/lib/validation";
import { getClientIP, rateLimitCheck, createRateLimitResponse } from "@/lib/rateLimiter";

interface BuyerSignupBody {
  readonly name?: string;
  readonly email?: string;
  readonly password?: string;
  readonly confirmPassword?: string;
}

export async function POST(req: Request): Promise<Response> {
  try {
    // Rate limiting: 5 attempts per 15 minutes per IP
    const clientIP = getClientIP(req);
    const limitInfo = rateLimitCheck(clientIP, {
      maxRequests: 5,
      windowMs: 15 * 60 * 1000,
      keyPrefix: "buyer_signup",
    });

    if (!limitInfo.allowed) {
      return createRateLimitResponse(limitInfo);
    }

    await connectDB();

    const { name, email, password, confirmPassword }: BuyerSignupBody = await req.json();

    // Validate all inputs
    const validation = validateBuyerSignup({
      name,
      email,
      password,
      confirmPassword,
    });

    if (!validation.isValid) {
      return Response.json(
        { error: "Validation failed", details: validation.errors },
        { status: 400 }
      );
    }

    // TYPE FIX: Type narrowing after validation - validation ensures these are not undefined
    if (!email || !password || !name) {
      return Response.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    // Sanitize inputs
    const cleanName = sanitizeInput(name);
    const cleanEmail = email.toLowerCase().trim();

    // Check if email already exists (any role)
    const existing = await User.findOne({ email: cleanEmail });
    if (existing) {
      return Response.json(
        { error: "This email is already registered" },
        { status: 400 }
      );
    }

    // Hash password with bcrypt salt rounds of 10
    const hashed = await bcrypt.hash(password, 10);

    // Create buyer user
    await User.create({
      name: cleanName,
      email: cleanEmail,
      password: hashed,
      role: "buyer",
      isVerified: true, // Buyers don't need admin verification
      buyerProfile: {
        interests: [],
        maxBudget: undefined,
        minBudget: undefined,
      },
    });

    return Response.json(
      { message: "Account created successfully. You can now log in." },
      { status: 201 }
    );
  } catch (err: unknown) {
    console.error("Buyer signup error:", err);
    return Response.json(
      { error: "Failed to create account" },
      { status: 500 }
    );
  }
}
