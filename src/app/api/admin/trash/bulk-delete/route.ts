import { connectDB } from "@/lib/db";
import User from "@/lib/models/User";
import Property from "@/lib/models/Property";
import { isAnyAdmin } from "@/lib/adminAuth";
import { identifyMediaFromUrl, deleteFromBunnyStorage, deleteVideoFromStream } from "@/lib/bunny";
import { Types } from "mongoose";

interface BulkDeleteRequest {
  itemIds: string[];
}

/**
 * POST /api/admin/trash/bulk-delete
 * Permanently delete multiple soft-deleted items (agents or buyers)
 * Only admins can permanently delete
 */
export async function POST(req: Request): Promise<Response> {
  try {
    const isAdmin = await isAnyAdmin();
    if (!isAdmin) {
      return Response.json(
        { error: "Unauthorized. Only admins can delete items permanently." },
        { status: 403 }
      );
    }

    const body: BulkDeleteRequest = await req.json();
    const { itemIds } = body;

    if (!itemIds || !Array.isArray(itemIds) || itemIds.length === 0) {
      return Response.json(
        { error: "itemIds array is required" },
        { status: 400 }
      );
    }

    await connectDB();

    const objectIds = itemIds.map((id) => new Types.ObjectId(id));

    // Get items to be deleted
    const itemsToDelete = await User.find({
      _id: { $in: objectIds },
      isDeleted: true,
    });

    if (itemsToDelete.length === 0) {
      return Response.json({
        message: "No items found in trash",
        success: true,
        deletedCount: 0,
      });
    }

    // Process deletion for agents (clean up their properties and images)
    for (const item of itemsToDelete) {
      if (item.role === "agent") {
        const agentProperties = await Property.find({ agentId: item._id as any });

        for (const property of agentProperties) {
          // Delete media (images + videos) from Bunny Storage / Bunny Stream
          if (property.images && property.images.length > 0) {
            for (const image of property.images) {
              const url = typeof image === "string" ? image : (image as { url?: string })?.url;
              if (!url) continue;

              const media = identifyMediaFromUrl(url);
              try {
                if (media?.type === "storage") {
                  await deleteFromBunnyStorage(media.storagePath);
                } else if (media?.type === "stream") {
                  await deleteVideoFromStream(media.videoId);
                }
              } catch (err: unknown) {
                console.error("Error deleting media from Bunny:", err);
              }
            }
          }
        }

        // Delete agent's properties
        await Property.deleteMany({ agentId: item._id as any });
      }
    }

    // Permanently delete all items
    const result = await User.deleteMany({
      _id: { $in: objectIds },
      isDeleted: true,
    });

    return Response.json({
      message: "Items permanently deleted",
      success: true,
      deletedCount: result.deletedCount,
    });
  } catch (err: unknown) {
    console.error("Bulk permanently delete items error:", err);
    return Response.json(
      { error: "Failed to permanently delete items" },
      { status: 500 }
    );
  }
}
