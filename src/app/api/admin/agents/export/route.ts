import { connectDB } from "@/lib/db";
import User from "@/lib/models/User";
import Property from "@/lib/models/Property";
import { isAnyAdmin } from "@/lib/adminAuth";
import { agentsToCSV, generateFilename, AgentExportData } from "@/lib/csv-export";

/**
 * GET /api/admin/agents/export
 * Export all agents to CSV format
 * Only admins can export
 */
export async function GET(req: Request): Promise<Response> {
  try {
    const isAdmin = await isAnyAdmin();
    if (!isAdmin) {
      return Response.json(
        { error: "Unauthorized. Only admins can export agents." },
        { status: 403 }
      );
    }

    await connectDB();

    // Fetch all agents
    const agents = await User.find({ role: "agent" })
      .select("_id name email phone verificationStatus ceaRegistrationNumber ceaDatasetCheckStatus designation createdAt updatedAt")
      .sort({ createdAt: -1 });

    // Count properties per agent (single aggregation; avoids N+1)
    const counts = await Property.aggregate([
      { $group: { _id: "$agentId", count: { $sum: 1 } } },
    ]);

    const countMap = new Map<string, number>(
      counts.map((c: { _id: unknown; count: number }) => [String(c._id), c.count])
    );

    const agentExportData: AgentExportData[] = agents.map((agent) => {
      const propertiesCount = countMap.get(agent._id.toString()) ?? 0;

      return {
        id: agent._id.toString(),
        name: agent.name,
        email: agent.email,
        phone: agent.phone || "",
        status: agent.verificationStatus || "pending",
        ceaRegistrationNumber: agent.ceaRegistrationNumber || "",
        ceaDatasetCheckStatus: (agent as any).ceaDatasetCheckStatus || "",
        designation: agent.designation || "",
        createdAt: agent.createdAt?.toISOString() || "",
        updatedAt: agent.updatedAt?.toISOString() || "",
        propertiesCount,
      };
    });

    // Generate CSV
    const csvContent = agentsToCSV(agentExportData);

    // Return as downloadable file
    const filename = generateFilename("agents");

    return new Response(csvContent, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch (err: unknown) {
    console.error("Export agents error:", err);
    return Response.json(
      {
        error: "Failed to export agents",
      },
      { status: 500 }
    );
  }
}
