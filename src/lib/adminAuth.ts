import { cookies } from "next/headers";
import { verifyToken, TokenPayload } from "./auth";

// ============ TYPES ============

export type AdminRoleType = "super_admin" | "sub_admin";

interface AuthenticatedAdmin extends TokenPayload {
  role: "admin";
  adminRole: AdminRoleType;
}

// ============ UTILITIES ============

/**
 * Get admin user from token and verify role
 * @param requiredRole - "super_admin" or "sub_admin" (optional)
 * @returns Admin token payload or null if not authenticated/not admin
 */
export async function getAuthenticatedAdmin(
  requiredRole?: AdminRoleType
): Promise<AuthenticatedAdmin | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("token")?.value;

    if (!token) {
      return null;
    }

    const decoded = verifyToken(token);
    if (!decoded) {
      return null;
    }

    // Check if token user is admin
    if (decoded.role !== "admin") {
      return null;
    }

    // Check admin role if specified
    if (
      requiredRole &&
      decoded.adminRole !== requiredRole
    ) {
      return null;
    }

    return decoded as AuthenticatedAdmin;
  } catch (err) {
    console.error("Admin auth error:", err);
    return null;
  }
}

/**
 * Check if user is super admin
 * @returns True if user is authenticated as super admin
 */
export async function isSuperAdmin(): Promise<boolean> {
  const admin = await getAuthenticatedAdmin("super_admin");
  return admin !== null;
}

/**
 * Check if user is any admin (super or sub)
 * @returns True if user is authenticated as any type of admin
 */
export async function isAnyAdmin(): Promise<boolean> {
  const admin = await getAuthenticatedAdmin();
  return admin !== null;
}
