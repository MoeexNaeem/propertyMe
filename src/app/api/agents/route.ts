/**
 * GET /api/agents
 * Public endpoint - List all verified agents
 * Unlike /api/admin/agents, this endpoint is public and only returns verified agents
 */

import { connectDB } from "@/lib/db";
import User from "@/lib/models/User";
import { VerificationStatus } from "@/lib/models/User";

export async function GET(): Promise<Response> {
  try {
    await connectDB();

    // Fetch verified agents only
    const agents = await User.find({
      role: "agent",
      verificationStatus: VerificationStatus.VERIFIED,
    })
      .select("-password -resetToken -resetTokenExpiry")
      .sort({ createdAt: -1 })
      .lean();

    // Normalize agents response
    const normalizedAgents = agents.map((agent) => {
      const agentObj = agent.toJSON ? agent.toJSON() : agent;
      return agentObj;
    });

    return Response.json(normalizedAgents);
  } catch (err: unknown) {
    console.error("Fetch public agents error:", err);
    return Response.json(
      { error: "Failed to fetch agents" },
      { status: 500 }
    );
  }
}
