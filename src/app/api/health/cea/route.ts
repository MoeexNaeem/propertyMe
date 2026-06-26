import { runCeaFileSelfTest } from "@/lib/cea/selfTest";
import { warmupCeaDataset } from "@/lib/cea/warmupCeaDataset";

/**
 * GET /api/health/cea
 * Cloud Run / ops probe — confirms CSV path, headers, and optional Mongo import.
 */
export async function GET(req: Request): Promise<Response> {
  const url = new URL(req.url);
  const deep = url.searchParams.get("deep") === "1";

  const fileTest = runCeaFileSelfTest();
  const payload: Record<string, unknown> = {
    status: fileTest.ok ? "ok" : "error",
    file: fileTest,
  };

  if (deep) {
    const warmup = await warmupCeaDataset();
    payload.warmup = warmup;
    if (!warmup.ok) payload.status = "error";
  }

  const status = payload.status === "ok" ? 200 : 503;
  return Response.json(payload, { status });
}
