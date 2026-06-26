import { connectDB } from "@/lib/db";
import User from "@/lib/models/User";
import { isAnyAdmin } from "@/lib/adminAuth";

/**
 * GET /api/admin/trash
 * Get all soft-deleted agents and buyers
 * Only admins can access
 */
export async function GET(): Promise<Response> {
  try {
    const isAdmin = await isAnyAdmin();
    if (!isAdmin) {
      return Response.json(
        { error: "Unauthorized. Only admins can view trash." },
        { status: 403 }
      );
    }

    await connectDB();

    // Get soft-deleted agents and buyers
    const deletedItems = await User.find({
      isDeleted: true,
      role: { $in: ["agent", "buyer"] },
    })
      .select("-password")
      .sort({ deletedAt: -1 })
      .lean();

    // Separate agents and buyers
    const agents = deletedItems.filter((item: any) => item.role === "agent");
    const buyers = deletedItems.filter((item: any) => item.role === "buyer");

    return Response.json({
      agents,
      buyers,
      totalDeleted: deletedItems.length,
      agentCount: agents.length,
      buyerCount: buyers.length,
    });
  } catch (err: unknown) {
    console.error("Fetch trash error:", err);
    return Response.json(
      { error: "Failed to fetch trash items" },
      { status: 500 }
    );
  }
}
