import { cookies } from "next/headers";
import { generateToken } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import User from "@/lib/models/User";
import bcrypt from "bcrypt";
import { getClientIP, rateLimitCheck, createRateLimitResponse } from "@/lib/rateLimiter";
import {
  getSuperAdminEmail,
  verifySuperAdminLogin,
} from "@/lib/adminLogin";

interface AdminLoginBody {
  readonly email?: string;
  readonly password?: string;
  readonly rememberMe?: boolean;
}

export async function POST(req: Request): Promise<Response> {
  try {
    const clientIP = getClientIP(req);
    const limitInfo = rateLimitCheck(clientIP, {
      maxRequests: 5,
      windowMs: 15 * 60 * 1000,
      keyPrefix: "admin_login",
    });

    if (!limitInfo.allowed) {
      return createRateLimitResponse(limitInfo);
    }

    const { email, password, rememberMe }: AdminLoginBody = await req.json();

    if (!email || !password) {
      return Response.json(
        { error: "Email and password are required" },
        { status: 400 }
      );
    }

    const cleanEmail = email.toLowerCase().trim();
    const superEmail = getSuperAdminEmail();

    if (superEmail && cleanEmail === superEmail) {
      const result = await verifySuperAdminLogin(cleanEmail, password);
      if (!result.ok) {
        if (result.reason === "not_configured") {
          return Response.json(
            { error: "Admin login is not configured on this server" },
            { status: 503 }
          );
        }
        return Response.json(
          { error: "Invalid admin credentials" },
          { status: 401 }
        );
      }

      const token = generateToken(
        {
          id: "super_admin",
          email: superEmail,
          role: "admin",
          adminRole: "super_admin",
        },
        rememberMe
      );

      const cookieStore = await cookies();
      cookieStore.set("token", token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: rememberMe ? 60 * 60 * 24 * 30 : 60 * 60 * 24,
      });

      return Response.json({
        message: "Super admin logged in",
        success: true,
        adminRole: "super_admin",
      });
    }

    await connectDB();

    const subadmin = await User.findOne({
      email: cleanEmail,
      role: "admin",
      adminRole: "sub_admin",
    });

    if (!subadmin) {
      return Response.json(
        {
          error:
            "Invalid admin credentials. Use the Admin tab on login or go to /admin/login",
        },
        { status: 401 }
      );
    }

    if (subadmin.adminStatus !== "active") {
      return Response.json(
        { error: "This admin account is inactive" },
        { status: 403 }
      );
    }

    const passwordMatch = await bcrypt.compare(password, subadmin.password);
    if (!passwordMatch) {
      return Response.json(
        { error: "Invalid admin credentials" },
        { status: 401 }
      );
    }

    const token = generateToken(
      {
        id: subadmin._id.toString(),
        email: subadmin.email,
        role: "admin",
        adminRole: "sub_admin",
      },
      rememberMe
    );

    const cookieStore = await cookies();
    cookieStore.set("token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: rememberMe ? 60 * 60 * 24 * 30 : 60 * 60 * 24,
    });

    return Response.json({
      message: "Subadmin logged in",
      success: true,
      adminRole: "sub_admin",
    });
  } catch (err: unknown) {
    console.error("Admin login error:", err);
    return Response.json({ error: "Login failed" }, { status: 500 });
  }
}
