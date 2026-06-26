import { connectDB } from "@/lib/db";
import User from "@/lib/models/User";
import Property from "@/lib/models/Property";
import { getAdminUser } from "@/lib/getAdminUser";
import { isAnyAdmin } from "@/lib/adminAuth";
import mongoose from "mongoose";

/**
 * GET /api/admin/agents/[id]
 * Get detailed agent information including their properties
 * Only admins can access
 */
export async function GET(req: Request, { params: paramsPromise }: { params: Promise<{ id: string }> }): Promise<Response> {
  try {
    const isAdmin = await isAnyAdmin();
    if (!isAdmin) {
      return Response.json(
        { error: "Unauthorized. Only admins can view agent details." },
        { status: 403 }
      );
    }

    const params = await paramsPromise;
    const { id } = params;

    if (!id) {
      return Response.json(
        { error: "Agent ID is required" },
        { status: 400 }
      );
    }

    await connectDB();

    // Get agent details
    const agent = await User.findById(id).select("-password");

    if (!agent) {
      return Response.json(
        { error: "Agent not found" },
        { status: 404 }
      );
    }

    if (agent.role !== "agent") {
      return Response.json(
        { error: "User is not an agent" },
        { status: 400 }
      );
    }

    // Get agent's properties
    // TYPE FIX: Convert string id to ObjectId for mongoose query
    const properties = await Property.find({ agentId: new mongoose.Types.ObjectId(id) } as any).sort({
      createdAt: -1,
    });

    return Response.json({
      agent,
      properties,
      totalProperties: properties.length,
    });
  } catch (err: unknown) {
    console.error("Get agent details error:", err);
    return Response.json(
      { error: "Failed to fetch agent details" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request, { params: paramsPromise }: { params: Promise<{ id: string }> }): Promise<Response> {
  try {
    const admin = await getAdminUser();
    if (!admin) {
      console.error("PATCH /api/admin/agents/[id]: Admin not authenticated");
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const params = await paramsPromise;
    const agentId = params.id;

    if (!agentId) {
      return Response.json(
        { error: "Agent ID is required" },
        { status: 400 }
      );
    }

    await connectDB();

    const body: { action?: "approve" | "reject" } = await req.json();
    const { action } = body;

    console.log(`PATCH /api/admin/agents/${agentId}: action=${action}`);

    if (!action || !["approve", "reject"].includes(action)) {
      return Response.json(
        { error: "Invalid action. Must be 'approve' or 'reject'" },
        { status: 400 }
      );
    }

    const update = {
      isVerified: action === "approve",
      verificationStatus: action === "approve" ? "verified" : "rejected",
    };

    console.log(`Updating agent ${agentId} with:`, update);

    const agent = await User.findByIdAndUpdate(
      agentId,
      update,
      { new: true }
    ).select("-password");

    if (!agent) {
      console.error(`Agent ${agentId} not found`);
      return Response.json(
        { error: "Agent not found" },
        { status: 404 }
      );
    }

    console.log(`Agent ${agentId} updated successfully:`, {
      isVerified: agent.isVerified,
      verificationStatus: agent.verificationStatus,
    });

    return Response.json(agent);
  } catch (err: unknown) {
    console.error("Agent update error:", err);
    return Response.json(
      { error: "Failed to update agent verification status" },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/admin/agents/[id]
 * Soft delete an agent account (move to trash)
 * Only admins can delete agents
 */
export async function DELETE(
  req: Request,
  { params: paramsPromise }: { params: Promise<{ id: string }> }
): Promise<Response> {
  try {
    const isAdmin = await isAnyAdmin();
    if (!isAdmin) {
      return Response.json(
        { error: "Unauthorized. Only admins can delete agents." },
        { status: 403 }
      );
    }

    const params = await paramsPromise;
    const { id } = params;

    if (!id) {
      return Response.json(
        { error: "Agent ID is required" },
        { status: 400 }
      );
    }

    await connectDB();

    // Check if agent exists
    const agent = await User.findById(id);

    if (!agent) {
      return Response.json(
        { error: "Agent not found" },
        { status: 404 }
      );
    }

    if (agent.role !== "agent") {
      return Response.json(
        { error: "Invalid target: not an agent" },
        { status: 400 }
      );
    }

    // Soft delete: mark as deleted instead of removing
    const deletedAgent = await User.findByIdAndUpdate(
      id,
      {
        isDeleted: true,
        deletedAt: new Date(),
      },
      { new: true }
    );

    return Response.json({
      message: "Agent moved to trash",
      success: true,
      deletedId: id,
    });
  } catch (err: unknown) {
    console.error("Delete agent error:", err);
    return Response.json(
      { error: "Failed to delete agent" },
      { status: 500 }
    );
  }
}
