import { connectDB } from "@/lib/db";
import User from "@/lib/models/User";
import { isAnyAdmin } from "@/lib/adminAuth";
import { Types } from "mongoose";

interface BulkRestoreRequest {
  itemIds: string[];
}

/**
 * POST /api/admin/trash/bulk-restore
 * Restore multiple soft-deleted items (agents or buyers)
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

    const body: BulkRestoreRequest = await req.json();
    const { itemIds } = body;

    if (!itemIds || !Array.isArray(itemIds) || itemIds.length === 0) {
      return Response.json(
        { error: "itemIds array is required" },
        { status: 400 }
      );
    }

    await connectDB();

    // Restore all items
    const result = await User.updateMany(
      {
        _id: {
          $in: itemIds.map((id) => new Types.ObjectId(id)),
        },
        isDeleted: true,
      },
      {
        $set: {
          isDeleted: false,
          deletedAt: null,
        },
      }
    );

    return Response.json({
      message: "Items restored successfully",
      success: true,
      restoredCount: result.modifiedCount,
    });
  } catch (err: unknown) {
    console.error("Bulk restore items error:", err);
    return Response.json(
      {
        error: "Failed to restore items",
      },
      { status: 500 }
    );
  }
}
