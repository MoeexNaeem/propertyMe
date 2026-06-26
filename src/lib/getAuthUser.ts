import { cookies } from "next/headers";
import { connectDB } from "@/lib/db";
import User from "@/lib/models/User";
import { verifyToken, TokenPayload } from "@/lib/auth";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/nextAuthOptions";
import type { IUserDocument } from "@/lib/models/User";

// ============ TYPES ============

interface VirtualSuperAdmin {
  readonly _id: string;
  readonly role: string;
  readonly adminRole: string;
  readonly email: string;
  readonly name: string;
  readonly isVerified: boolean;
}

type AuthUserResult = IUserDocument | VirtualSuperAdmin | null;

// ============ TYPE GUARDS ============

/**
 * Type guard to check if decoded token is an admin token
 */
function isAdminToken(
  decoded: TokenPayload | null
): decoded is TokenPayload & { adminRole: string } {
  return decoded !== null && decoded.role === "admin" && !!decoded.adminRole;
}

// ============ UTILITIES ============

/**
 * Get authenticated user from cookies or NextAuth session
 * Prioritizes custom JWT token, falls back to NextAuth session
 * @returns User document or null if not authenticated
 */
export async function getAuthUser(_req?: Request): Promise<AuthUserResult> {
  try {
    const cookieStore = await cookies();

    // First, try to get custom JWT token (traditional login)
    const token = cookieStore.get("token")?.value;

    if (token) {
      // Verify token
      const decoded = verifyToken(token);
      if (!decoded) return null;

      // If super admin token, return virtual super admin user
      if (decoded.role === "admin" && decoded.adminRole === "super_admin") {
        const virtualAdmin: VirtualSuperAdmin = {
          _id: "super_admin",
          role: "admin",
          adminRole: "super_admin",
          email: decoded.email || process.env.ADMIN_EMAIL || "",
          name: "Super Admin",
          isVerified: true,
        };
        return virtualAdmin;
      }

      // If subadmin token, fetch from database
      if (decoded.role === "admin" && decoded.adminRole === "sub_admin") {
        await connectDB();
        const user = await User.findById(decoded.id).select("-password");
        if (!user) return null;
        return user as IUserDocument;
      }

      // Otherwise, fetch user from DB
      await connectDB();
      const user = await User.findById(decoded.id).select("-password");
      if (!user) return null;
      return user as IUserDocument;
    }

    // If no custom JWT, try NextAuth session (OAuth login)
    const session = await getServerSession(authOptions);
    if (session?.user?.email) {
      await connectDB();
      const user = await User.findOne({ email: session.user.email }).select(
        "-password"
      );
      if (user) return user as IUserDocument;
    }

    return null;
  } catch (err) {
    console.error("Auth error:", err);
    return null;
  }
}
