import { connectDB } from "@/lib/db";
import User from "@/lib/models/User";
import { isAnyAdmin } from "@/lib/adminAuth";

/**
 * DELETE /api/admin/buyers/[id]
 * Soft delete a buyer account (move to trash)
 * Only admins can delete buyers
 */
export async function DELETE(
  req: Request,
  { params: paramsPromise }: { params: Promise<{ id: string }> }
): Promise<Response> {
  try {
    const isAdmin = await isAnyAdmin();
    if (!isAdmin) {
      return Response.json(
        { error: "Unauthorized. Only admins can delete buyers." },
        { status: 403 }
      );
    }

    const params = await paramsPromise;
    const { id } = params;

    if (!id) {
      return Response.json(
        { error: "Buyer ID is required" },
        { status: 400 }
      );
    }

    await connectDB();

    // Check if buyer exists
    const buyer = await User.findById(id);

    if (!buyer) {
      return Response.json(
        { error: "Buyer not found" },
        { status: 404 }
      );
    }

    if (buyer.role !== "buyer") {
      return Response.json(
        { error: "Invalid target: not a buyer" },
        { status: 400 }
      );
    }

    // Soft delete: mark as deleted instead of removing
    await User.findByIdAndUpdate(
      id,
      {
        isDeleted: true,
        deletedAt: new Date(),
      },
      { new: true }
    );

    return Response.json({
      message: "Buyer moved to trash",
      success: true,
      deletedId: id,
    });
  } catch (err: unknown) {
    console.error("Delete buyer error:", err);
    return Response.json(
      { error: "Failed to delete buyer" },
      { status: 500 }
    );
  }
}
