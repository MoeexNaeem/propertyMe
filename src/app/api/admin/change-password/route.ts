import { connectDB } from "@/lib/db";
import { getAuthenticatedAdmin } from "@/lib/adminAuth";
import User from "@/lib/models/User";
import bcrypt from "bcrypt";
import { validatePasswordStrength } from "@/lib/validation";

interface ChangePasswordBody {
  readonly currentPassword?: string;
  readonly newPassword?: string;
}

/**
 * PATCH /api/admin/change-password
 * Only super admin can change their password
 */
export async function PATCH(req: Request): Promise<Response> {
  try {
    // Get authenticated super admin
    const admin = await getAuthenticatedAdmin("super_admin");
    if (!admin) {
      return Response.json(
        { error: "Unauthorized. Only super admin can change password." },
        { status: 403 }
      );
    }

    const { currentPassword, newPassword }: ChangePasswordBody = await req.json();

    // Validate inputs
    if (!currentPassword || !newPassword) {
      return Response.json(
        { error: "Current password and new password are required" },
        { status: 400 }
      );
    }

    const passwordValidation = validatePasswordStrength(newPassword);
    if (!passwordValidation.isValid) {
      return Response.json(
        { error: passwordValidation.errors[0] || "Invalid password" },
        { status: 400 }
      );
    }

    await connectDB();

    const email = (process.env.ADMIN_EMAIL || "").toLowerCase().trim();
    if (!email) {
      return Response.json({ error: "Server configuration error" }, { status: 500 });
    }

    const superAdmin = await User.findOne({
      email,
      role: "admin",
      adminRole: "super_admin",
    });

    if (!superAdmin) {
      return Response.json(
        { error: "Super admin account not initialized" },
        { status: 500 }
      );
    }

    const currentMatch = await bcrypt.compare(currentPassword, superAdmin.password);
    if (!currentMatch) {
      return Response.json(
        { error: "Current password is incorrect" },
        { status: 401 }
      );
    }

    superAdmin.password = await bcrypt.hash(newPassword, 10);
    await superAdmin.save();

    return Response.json({
      message: "Password changed successfully",
      success: true,
    });
  } catch (err: unknown) {
    console.error("Change password error:", err);
    return Response.json(
      { error: "Failed to change password" },
      { status: 500 }
    );
  }
}
