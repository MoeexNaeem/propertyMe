import { connectDB } from "@/lib/db";
import User from "@/lib/models/User";
import { VerificationStatus } from "@/lib/models/User";
import { isAnyAdmin } from "@/lib/adminAuth";

/**
 * GET /api/admin/agents
 * List all registered agents (excluding soft-deleted ones)
 * Only admins (super admin and subadmins) can access
 */
export async function GET(): Promise<Response> {
  try {
    const isAdmin = await isAnyAdmin();
    if (!isAdmin) {
      return Response.json(
        { error: "Unauthorized. Only admins can view agents." },
        { status: 403 }
      );
    }

    await connectDB();

    // Exclude soft-deleted agents - use $ne: true to match documents where isDeleted is false or doesn't exist
    const agents = await User.find({ 
      role: "agent", 
      isDeleted: { $ne: true } 
    })
      .select("-password")
      .sort({ createdAt: -1 })
      .lean();

    // Normalize agents - ensure they have verificationStatus
    const normalizedAgents = agents.map((agent) => {
      const agentObj = agent.toJSON ? agent.toJSON() : agent;
      
      // If agent doesn't have verificationStatus, derive from isVerified
      if (!agentObj.verificationStatus && agentObj.isVerified !== undefined) {
        // TYPE FIX: Use proper VerificationStatus enum values instead of string literals
        agentObj.verificationStatus = agentObj.isVerified ? VerificationStatus.VERIFIED : VerificationStatus.PENDING;
      }
      
      return agentObj;
    });

    return Response.json(normalizedAgents);
  } catch (err: unknown) {
    console.error("Fetch agents error:", err);
    return Response.json(
      { error: "Failed to fetch agents" },
      { status: 500 }
    );
  }
}
