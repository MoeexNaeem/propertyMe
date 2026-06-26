import bcrypt from "bcrypt";
import { connectDB } from "@/lib/db";
import User from "@/lib/models/User";

export function getSuperAdminEmail(): string {
  return (process.env.ADMIN_EMAIL ?? "").toLowerCase().trim();
}

/**
 * Verify super admin password: DB hash first, then env fallback.
 * On env match, upserts the User document so change-password works.
 */
export async function verifySuperAdminLogin(
  email: string,
  password: string
): Promise<{ ok: true } | { ok: false; reason: "not_super_admin" | "invalid" | "not_configured" }> {
  const superEmail = getSuperAdminEmail();
  if (!superEmail || email !== superEmail) {
    return { ok: false, reason: "not_super_admin" };
  }

  const envPassword = process.env.ADMIN_PASSWORD;
  if (!envPassword) {
    return { ok: false, reason: "not_configured" };
  }

  await connectDB();

  // Search by email only (no role filter) to avoid upsert conflicts
  const existing = await User.findOne({ email: superEmail });

  if (existing?.password) {
    const match = await bcrypt.compare(password, existing.password);
    if (!match) return { ok: false, reason: "invalid" };
  } else if (password !== envPassword) {
    return { ok: false, reason: "invalid" };
  }

  const passwordHash = await bcrypt.hash(password, 10);

  if (existing) {
    // Update existing document in-place — no risk of duplicate key
    await User.updateOne(
      { _id: existing._id },
      {
        $set: {
          name: "Super Admin",
          email: superEmail,
          password: passwordHash,
          role: "admin",
          adminRole: "super_admin",
          adminStatus: "active",
          isDeleted: false,
          deletedAt: null,
        },
      }
    );
  } else {
    // No document at all — safe to insert
    await User.create({
      name: "Super Admin",
      email: superEmail,
      password: passwordHash,
      role: "admin",
      adminRole: "super_admin",
      adminStatus: "active",
      isDeleted: false,
      deletedAt: null,
    });
  }

  return { ok: true };
}

/** Seed / upsert default sub-admin for production (idempotent). */
export async function ensureDefaultSubAdmin(): Promise<void> {
  const email = (process.env.SEED_SUBADMIN_EMAIL || "subadmin@sglanded.test").toLowerCase();
  const plain = process.env.SEED_SUBADMIN_PASSWORD || "SubAdmin123";
  const passwordHash = await bcrypt.hash(plain, 10);

  await connectDB();

  const existing = await User.findOne({ email });

  if (existing) {
    await User.updateOne(
      { _id: existing._id },
      {
        $set: {
          name: "Sub Admin",
          email,
          password: passwordHash,
          role: "admin",
          adminRole: "sub_admin",
          adminStatus: "active",
          isDeleted: false,
          deletedAt: null,
        },
      }
    );
  } else {
    await User.create({
      name: "Sub Admin",
      email,
      password: passwordHash,
      role: "admin",
      adminRole: "sub_admin",
      adminStatus: "active",
      isDeleted: false,
      deletedAt: null,
    });
  }
}

/** Upsert super admin + sub-admin DB records on server start (Cloud Run). */
export async function seedAdminsOnStartup(): Promise<void> {
  const superEmail = getSuperAdminEmail();
  const envPassword = process.env.ADMIN_PASSWORD;

  if (superEmail && envPassword) {
    try {
      await verifySuperAdminLogin(superEmail, envPassword);
    } catch (err) {
      console.error("[admin] Startup seed error (super admin):", err);
    }
  }

  try {
    await ensureDefaultSubAdmin();
  } catch (err) {
    console.error("[admin] Startup seed error (sub admin):", err);
  }
}