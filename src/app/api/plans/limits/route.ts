import { getPlanLimits } from "@/lib/planLimits";

/**
 * GET /api/plans/limits
 * Public read of current plan listing limits (for pricing/billing UI).
 */
export async function GET(): Promise<Response> {
  const limits = await getPlanLimits();
  return Response.json({
    limits: {
      starter: limits.starter,
      standard: limits.standard,
      pro: Number.isFinite(limits.pro) ? limits.pro : null,
    },
  });
}
