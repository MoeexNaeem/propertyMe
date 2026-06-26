import { getAuthUser } from "./getAuthUser";
import type { IUserDocument } from "@/lib/models/User";
import type { UserRole } from "@/lib/models/User";

// ============ TYPES ============

interface AdminUser extends Omit<IUserDocument, "password"> {
  role: Extract<UserRole, "admin">;
}

// ============ UTILITIES ============

/**
 * Get admin user from authenticated user
 * Returns null if user is not an admin
 * @returns Admin user document or null
 */
export async function getAdminUser(): Promise<AdminUser | null> {
  const user = await getAuthUser();

  if (!user || (typeof user === "object" && "role" in user && user.role !== "admin")) {
    return null;
  }

  return user as AdminUser;
}
