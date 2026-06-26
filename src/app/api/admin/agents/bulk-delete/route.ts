import { connectDB } from "@/lib/db";
import User from "@/lib/models/User";
import Property from "@/lib/models/Property";
import { isAnyAdmin } from "@/lib/adminAuth";
import { Types } from "mongoose";

interface BulkDeleteRequest {
  filters?: {
    status?: "verified" | "pending" | "rejected";
    createdBefore?: string; // ISO date string
  };
  agentIds?: string[];
}

/**
 * POST /api/admin/agents/bulk-delete
 * Bulk delete agents by filters or specific IDs
 * Supports filtering by status and creation date
 * Only admins can bulk delete
 */
export async function POST(req: Request): Promise<Response> {
  try {
    const isAdmin = await isAnyAdmin();
    if (!isAdmin) {
      return Response.json(
        { error: "Unauthorized. Only admins can bulk delete agents." },
        { status: 403 }
      );
    }

    const body: BulkDeleteRequest = await req.json();
    const { filters, agentIds } = body;

    if (!filters && (!agentIds || agentIds.length === 0)) {
      return Response.json(
        { error: "Provide either filters or agentIds" },
        { status: 400 }
      );
    }

    await connectDB();

    // Build query
    let query: any = { role: "agent" };

    if (agentIds && agentIds.length > 0) {
      // Specific agent IDs
      query._id = {
        $in: agentIds.map((id) => new Types.ObjectId(id)),
      };
    } else if (filters) {
      // Filter by status and/or date
      if (filters.status) {
        query.verificationStatus = filters.status;
      }
      if (filters.createdBefore) {
        query.createdAt = {
          $lt: new Date(filters.createdBefore),
        };
      }
    }

    // Find agents to delete
    const agentsToDelete = await User.find(query);

    if (agentsToDelete.length === 0) {
      return Response.json({
        message: "No agents found matching criteria",
        deletedCount: 0,
      });
    }

    // Soft delete agents instead of permanent delete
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
      message: "Agents moved to trash",
      success: true,
      deletedCount: result.modifiedCount,
    });
  } catch (err: unknown) {
    console.error("Bulk delete agents error:", err);
    return Response.json(
      {
        error: "Failed to bulk delete agents",
      },
      { status: 500 }
    );
  }
}
