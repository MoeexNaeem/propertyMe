import { connectDB } from "@/lib/db";
import Property from "@/lib/models/Property";
import { isAnyAdmin } from "@/lib/adminAuth";

/**
 * GET /api/admin/properties
 * Returns properties for admin review (defaults to all statuses).
 */
export async function GET(req: Request): Promise<Response> {
  try {
    const isAdmin = await isAnyAdmin();
    if (!isAdmin) {
      return Response.json(
        { error: "Unauthorized. Only admins can view properties." },
        { status: 403 }
      );
    }

    await connectDB();

    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status") || "all";

    const query: Record<string, unknown> =
      status === "all" ? {} : { status };

    const properties = await Property.find(query)
      .populate({
        path: "agentId",
        select: "name email phone",
      })
      .sort({ createdAt: -1 })
      .lean();

    return Response.json(properties);
  } catch (err: unknown) {
    console.error("Fetch admin properties error:", err);
    return Response.json(
      { error: "Failed to fetch properties" },
      { status: 500 }
    );
  }
}
