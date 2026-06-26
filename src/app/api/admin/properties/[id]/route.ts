import { connectDB } from "@/lib/db";
import Property, { PropertyStatus } from "@/lib/models/Property";
import { isAnyAdmin } from "@/lib/adminAuth";
import { identifyMediaFromUrl, deleteFromBunnyStorage, deleteVideoFromStream } from "@/lib/bunny";
import { matchAndAlert } from "@/lib/matchAndAlert";
import { enrichPropertyLocationIntel } from "@/lib/locationIntel/enrichPropertyLocationIntel";

interface DeletePropertyBody {
  readonly reason?: string;
}

interface PatchPropertyBody {
  readonly action: "approve" | "reject" | "pending" | "retry-intel";
}

/**
 * PATCH /api/admin/properties/[id]
 * Update property verification status
 * Only admins can update listing status
 */
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }): Promise<Response> {
  try {
    const isAdmin = await isAnyAdmin();
    if (!isAdmin) {
      return Response.json(
        { error: "Unauthorized. Only admins can approve/reject properties." },
        { status: 403 }
      );
    }

    const { id } = await params;
    const { action }: PatchPropertyBody = await req.json();

    if (!id) {
      return Response.json(
        { error: "Property ID is required" },
        { status: 400 }
      );
    }

    if (!action || !["approve", "reject", "pending", "retry-intel"].includes(action)) {
      return Response.json(
        { error: "Valid action is required (approve, reject, pending, or retry-intel)" },
        { status: 400 }
      );
    }

    await connectDB();

    // Check if property exists
    const property = await Property.findById(id);

    if (!property) {
      return Response.json(
        { error: "Property not found" },
        { status: 404 }
      );
    }

    if (action === "retry-intel") {
      const intel = await enrichPropertyLocationIntel({
        postalCode: property.postalCode,
        houseNumber: property.houseNumber,
        streetName: property.streetName,
      });
      const refreshed = await Property.findByIdAndUpdate(
        id,
        { $set: intel as unknown as Record<string, unknown> },
        { new: true }
      ).lean();

      return Response.json({
        message: "Location intel retried successfully",
        success: true,
        intel,
        property: refreshed,
      });
    }

    // Update property status
    const newStatus =
      action === "approve"
        ? PropertyStatus.APPROVED
        : action === "reject"
          ? PropertyStatus.REJECTED
          : PropertyStatus.PENDING;
    property.status = newStatus;
    await property.save();

    // Fire-and-forget: alert buyers whose saved searches match the newly approved property
    if (action === "approve") {
      matchAndAlert(property.toObject()).catch((err) =>
        console.error("[Admin] matchAndAlert error:", err)
      );
    }

    return Response.json({
      message:
        action === "approve"
          ? "Property approved successfully"
          : action === "reject"
            ? "Property rejected successfully"
            : "Property reverted to pending successfully",
      success: true,
      status: newStatus,
    });
  } catch (err: unknown) {
    console.error("Update property status error:", err);
    return Response.json(
      { error: "Failed to update property status" },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/admin/properties/[id]
 * Delete a property listing
 * Only admins can delete properties
 * Reason: spam, illegal listing, invalid CEA registration, etc.
 */
export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }): Promise<Response> {
  try {
    const isAdmin = await isAnyAdmin();
    if (!isAdmin) {
      return Response.json(
        { error: "Unauthorized. Only admins can delete properties." },
        { status: 403 }
      );
    }

    const { id } = await params;
    const { reason } = ((await req.json()) as DeletePropertyBody) || {};

    if (!id) {
      return Response.json(
        { error: "Property ID is required" },
        { status: 400 }
      );
    }

    await connectDB();

    // Check if property exists
    const property = await Property.findById(id);

    if (!property) {
      return Response.json(
        { error: "Property not found" },
        { status: 404 }
      );
    }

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

    // Delete property
    await Property.findByIdAndDelete(id);

    return Response.json({
      message: "Property deleted successfully",
      success: true,
      reason: reason || "No reason provided",
    });
  } catch (err: unknown) {
    console.error("Delete property error:", err);
    return Response.json(
      { error: "Failed to delete property" },
      { status: 500 }
    );
  }
}
