import { connectDB } from "@/lib/db";
import User from "@/lib/models/User";
import Property from "@/lib/models/Property";
import { isAnyAdmin } from "@/lib/adminAuth";
import { identifyMediaFromUrl, deleteFromBunnyStorage, deleteVideoFromStream } from "@/lib/bunny";

/**
 * DELETE /api/admin/trash/[id]
 * Permanently delete a soft-deleted item (agent or buyer)
 * Only admins can permanently delete
 */
export async function DELETE(
  req: Request,
  { params: paramsPromise }: { params: Promise<{ id: string }> }
): Promise<Response> {
  try {
    const isAdmin = await isAnyAdmin();
    if (!isAdmin) {
      return Response.json(
        { error: "Unauthorized. Only admins can delete items permanently." },
        { status: 403 }
      );
    }

    const params = await paramsPromise;
    const { id } = params;

    if (!id) {
      return Response.json(
        { error: "Item ID is required" },
        { status: 400 }
      );
    }

    await connectDB();

    // Check if item exists and is deleted
    const item = await User.findById(id);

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

    const isAgent = item.role === "agent";

    // If agent, delete their properties and images
    if (isAgent) {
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

    // Permanently delete the item
    await User.findByIdAndDelete(id);

    return Response.json({
      message: `${isAgent ? "Agent" : "Buyer"} permanently deleted`,
      success: true,
      deletedId: id,
    });
  } catch (err: unknown) {
    console.error("Permanently delete item error:", err);
    return Response.json(
      { error: "Failed to permanently delete item" },
      { status: 500 }
    );
  }
}
