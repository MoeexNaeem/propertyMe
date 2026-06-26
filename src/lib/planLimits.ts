import { connectDB } from "@/lib/db";
import PlatformSettings from "@/lib/models/PlatformSettings";

/** Fallback when DB is unavailable or not yet seeded. */
export const DEFAULT_PLAN_LIMITS: Record<string, number> = {
  starter: 100,
  standard: 500,
  pro: Infinity,
};

let cache: { limits: Record<string, number>; fetchedAt: number } | null = null;
const CACHE_TTL_MS = 30_000;

function normalizeProLimit(pro: number | null | undefined): number {
  if (pro === null || pro === undefined || pro <= 0) return Infinity;
  return pro;
}

export function invalidatePlanLimitsCache(): void {
  cache = null;
}

/** Ensure PlatformSettings exists in MongoDB with current defaults (Cloud Run startup). */
export async function ensureDefaultPlatformSettings(): Promise<void> {
  await connectDB();
  const existing = await PlatformSettings.findOne({ key: "default" }).lean();
  if (!existing) {
    await PlatformSettings.create({
      key: "default",
      planLimits: {
        starter: DEFAULT_PLAN_LIMITS.starter,
        standard: DEFAULT_PLAN_LIMITS.standard,
        pro: null,
      },
    });
    invalidatePlanLimitsCache();
    return;
  }
  if (existing.planLimits?.standard === 10) {
    await PlatformSettings.updateOne(
      { key: "default" },
      { $set: { "planLimits.standard": DEFAULT_PLAN_LIMITS.standard } }
    );
    invalidatePlanLimitsCache();
  }
}

/**
 * Returns listing limits per plan. Admin-editable via PlatformSettings;
 * falls back to DEFAULT_PLAN_LIMITS.
 */
export async function getPlanLimits(): Promise<Record<string, number>> {
  const now = Date.now();
  if (cache && now - cache.fetchedAt < CACHE_TTL_MS) {
    return cache.limits;
  }

  try {
    await connectDB();
    const settings = await PlatformSettings.findOne({ key: "default" }).lean();
    if (settings?.planLimits) {
      let standard = settings.planLimits.standard ?? DEFAULT_PLAN_LIMITS.standard;
      // One-time product migration: legacy Standard cap was 10
      if (standard === 10) {
        standard = DEFAULT_PLAN_LIMITS.standard;
        await PlatformSettings.updateOne(
          { key: "default" },
          { $set: { "planLimits.standard": standard } }
        );
        invalidatePlanLimitsCache();
      }
      const limits: Record<string, number> = {
        starter: settings.planLimits.starter ?? DEFAULT_PLAN_LIMITS.starter,
        standard,
        pro: normalizeProLimit(settings.planLimits.pro),
      };
      cache = { limits, fetchedAt: now };
      return limits;
    }
  } catch (err) {
    console.error("[planLimits] Failed to load from DB:", err);
  }

  cache = { limits: { ...DEFAULT_PLAN_LIMITS }, fetchedAt: now };
  return cache.limits;
}

export async function getPlanLimit(plan: string): Promise<number> {
  const limits = await getPlanLimits();
  return limits[plan] ?? limits.starter ?? DEFAULT_PLAN_LIMITS.starter;
}

/** Human-readable limit for UI (e.g. "100" or "Unlimited"). */
export function formatPlanLimit(limit: number): string {
  return Number.isFinite(limit) ? String(limit) : "Unlimited";
}
