import { connectDB } from "@/lib/db";
import { recheckStaleAgentVerifications } from "@/lib/cea/ceaAgentVerification";
import { isAnyAdmin } from "@/lib/adminAuth";

interface RecheckBody {
  agentIds?: string[];
}

/**
 * POST /api/admin/agents/recheck-cea
 * Re-run CEA name/number + phone verification for agents that may be stale.
 */
export async function POST(req: Request): Promise<Response> {
  try {
    const isAdmin = await isAnyAdmin();
    if (!isAdmin) {
      return Response.json({ error: "Unauthorized" }, { status: 403 });
    }

    let body: RecheckBody = {};
    try {
      body = (await req.json()) as RecheckBody;
    } catch {
      // empty body is fine — recheck all stale agents
    }

    await connectDB();

    const { updated, results } = await recheckStaleAgentVerifications({
      agentIds: body.agentIds,
    });

    return Response.json({
      message: `CEA verification refreshed for ${updated} agent(s)`,
      updated,
      results,
    });
  } catch (err: unknown) {
    console.error("Recheck CEA error:", err);
    return Response.json({ error: "Failed to recheck CEA status" }, { status: 500 });
  }
}
