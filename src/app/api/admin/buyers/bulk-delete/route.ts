import { connectDB } from "@/lib/db";
import User from "@/lib/models/User";
import { isAnyAdmin } from "@/lib/adminAuth";
import { Types } from "mongoose";

interface BulkDeleteRequest {
  filters?: {
    createdBefore?: string; // ISO date string
    noProfileCompleted?: boolean; // Delete buyers without profile completion
  };
  buyerIds?: string[];
}

/**
 * POST /api/admin/buyers/bulk-delete
 * Bulk delete buyers by filters or specific IDs
 * Supports filtering by creation date and profile completion
 * Only admins can bulk delete
 */
export async function POST(req: Request): Promise<Response> {
  try {
    const isAdmin = await isAnyAdmin();
    if (!isAdmin) {
      return Response.json(
        { error: "Unauthorized. Only admins can bulk delete buyers." },
        { status: 403 }
      );
    }

    const body: BulkDeleteRequest = await req.json();
    const { filters, buyerIds } = body;

    if (!filters && (!buyerIds || buyerIds.length === 0)) {
      return Response.json(
        { error: "Provide either filters or buyerIds" },
        { status: 400 }
      );
    }

    await connectDB();

    // Build query
    let query: any = { role: "buyer" };

    if (buyerIds && buyerIds.length > 0) {
      // Specific buyer IDs
      query._id = {
        $in: buyerIds.map((id) => new Types.ObjectId(id)),
      };
    } else if (filters) {
      // Filter by date and/or profile completion
      if (filters.createdBefore) {
        query.createdAt = {
          $lt: new Date(filters.createdBefore),
        };
      }
      if (filters.noProfileCompleted) {
        // Delete buyers without buyer profile or with empty profile
        query.$or = [
          { buyerProfile: { $exists: false } },
          { buyerProfile: {} },
          {
            "buyerProfile.interests": { $exists: false },
            "buyerProfile.minBudget": { $exists: false },
          },
        ];
      }
    }

    // Find buyers to delete
    const buyersToDelete = await User.find(query);

    if (buyersToDelete.length === 0) {
      return Response.json({
        message: "No buyers found matching criteria",
        deletedCount: 0,
      });
    }

    // Soft delete buyers instead of permanent delete
    const result = await User.updateMany(
      query,
      {
        $set: {
          isDeleted: true,
          deletedAt: new Date(),
        },
      }
    );

    return Response.json({
      message: "Buyers moved to trash",
      success: true,
      deletedCount: result.modifiedCount,
    });
  } catch (err: unknown) {
    console.error("Bulk delete buyers error:", err);
    return Response.json(
      {
        error: "Failed to bulk delete buyers",
      },
      { status: 500 }
    );
  }
}
