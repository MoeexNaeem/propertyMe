import { connectDB } from "@/lib/db";
import User from "@/lib/models/User";
import { isAnyAdmin } from "@/lib/adminAuth";

/**
 * GET /api/admin/buyers
 * List all registered buyers (excluding soft-deleted ones)
 * Only admins (super admin and subadmins) can access
 */
export async function GET(): Promise<Response> {
  try {
    const isAdmin = await isAnyAdmin();
    if (!isAdmin) {
      return Response.json(
        { error: "Unauthorized. Only admins can view buyers." },
        { status: 403 }
      );
    }

    await connectDB();

    // Exclude soft-deleted buyers - use $ne: true to match documents where isDeleted is false or doesn't exist
    const buyers = await User.find({ 
      role: "buyer", 
      isDeleted: { $ne: true } 
    })
      .select("name email phone createdAt buyerProfile")
      .sort({ createdAt: -1 })
      .lean();

    return Response.json(buyers);
  } catch (err: unknown) {
    console.error("Fetch buyers error:", err);
    return Response.json(
      { error: "Failed to fetch buyers" },
      { status: 500 }
    );
  }
}


