import { connectDB } from "@/lib/db";
import User from "@/lib/models/User";
import { isAnyAdmin } from "@/lib/adminAuth";
import { Types } from "mongoose";

interface RestoreRequest {
  itemId: string;
}

/**
 * POST /api/admin/trash/restore
 * Restore a single soft-deleted item (agent or buyer)
 * Only admins can restore
 */
export async function POST(req: Request): Promise<Response> {
  try {
    const isAdmin = await isAnyAdmin();
    if (!isAdmin) {
      return Response.json(
        { error: "Unauthorized. Only admins can restore items." },
        { status: 403 }
      );
    }

    const body: RestoreRequest = await req.json();
    const { itemId } = body;

    if (!itemId) {
      return Response.json(
        { error: "Item ID is required" },
        { status: 400 }
      );
    }

    await connectDB();

    // Check if item exists and is deleted
    const item = await User.findById(itemId);

    if (!item) {
      return Response.json(
        { error: "Item not found" },
        { status: 404 }
      );
    }

    if (!item.isDeleted) {
      return Response.json(
        { error: "Item is not in trash" },
        { status: 400 }
      );
    }

    // Restore item
    const restoredItem = await User.findByIdAndUpdate(
      itemId,
      {
        $set: {
          isDeleted: false,
          deletedAt: null,
        },
      },
      { new: true }
    ).select("-password");

    return Response.json({
      message: `${item.role === "agent" ? "Agent" : "Buyer"} restored successfully`,
      success: true,
      item: restoredItem,
    });
  } catch (err: unknown) {
    console.error("Restore item error:", err);
    return Response.json(
      {
        error: "Failed to restore item",
      },
      { status: 500 }
    );
  }
}
