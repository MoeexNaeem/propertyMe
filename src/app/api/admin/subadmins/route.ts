import { connectDB } from "@/lib/db";
import User from "@/lib/models/User";
import { getAuthenticatedAdmin } from "@/lib/adminAuth";
import bcrypt from "bcrypt";
import { validatePasswordStrength } from "@/lib/validation";

interface CreateSubadminBody {
  readonly name?: string;
  readonly email?: string;
  readonly password?: string;
}

/**
 * GET /api/admin/subadmins
 * List all subadmin accounts
 * Only super admin can access
 */
export async function GET(req: Request): Promise<Response> {
  try {
    const admin = await getAuthenticatedAdmin("super_admin");
    if (!admin) {
      return Response.json(
        { error: "Unauthorized. Only super admin can view subadmins." },
        { status: 403 }
      );
    }

    await connectDB();

    const subadmins = await User.find({
      role: "admin",
      adminRole: "sub_admin",
    })
      .select("-password")
      .sort({ createdAt: -1 })
      .lean();

    return Response.json(subadmins);
  } catch (err: unknown) {
    console.error("Fetch subadmins error:", err);
    return Response.json(
      { error: "Failed to fetch subadmins" },
      { status: 500 }
    );
  }
}

/**
 * POST /api/admin/subadmins
 * Create a new subadmin account
 * Only super admin can create subadmins
 */
export async function POST(req: Request): Promise<Response> {
  try {
    const admin = await getAuthenticatedAdmin("super_admin");
    if (!admin) {
      return Response.json(
        { error: "Unauthorized. Only super admin can create subadmins." },
        { status: 403 }
      );
    }

    const { name, email, password }: CreateSubadminBody = await req.json();

    // Validate inputs
    if (!name || !email || !password) {
      return Response.json(
        { error: "Name, email, and password are required" },
        { status: 400 }
      );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return Response.json(
        { error: "Invalid email format" },
        { status: 400 }
      );
    }

    const passwordValidation = validatePasswordStrength(password);
    if (!passwordValidation.isValid) {
      return Response.json(
        { error: passwordValidation.errors[0] || "Invalid password" },
        { status: 400 }
      );
    }

    await connectDB();

    // Check if email already exists
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      return Response.json(
        { error: "Email already registered" },
        { status: 409 }
      );
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create subadmin
    const subadmin = new User({
      role: "admin",
      adminRole: "sub_admin",
      adminStatus: "active",
      name,
      email: email.toLowerCase(),
      password: hashedPassword,
    });

    await subadmin.save();

    // Return user without password
    // TYPE FIX: Use destructuring to exclude password from response
    const subadminData = subadmin.toObject();
    const { password: _, ...subadminWithoutPassword } = subadminData;

    return Response.json(
      {
        message: "Subadmin created successfully",
        success: true,
        subadmin: subadminWithoutPassword,
      },
      { status: 201 }
    );
  } catch (err: unknown) {
    console.error("Create subadmin error:", err);
    return Response.json(
      { error: "Failed to create subadmin" },
      { status: 500 }
    );
  }
}
