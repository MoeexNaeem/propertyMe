import { connectDB } from "@/lib/db";
import PlatformSettings, { IPlanLimitsConfig } from "@/lib/models/PlatformSettings";
import { getAuthenticatedAdmin } from "@/lib/adminAuth";
import {
  DEFAULT_PLAN_LIMITS,
  getPlanLimits,
  invalidatePlanLimitsCache,
} from "@/lib/planLimits";

function defaultPlanLimits(): IPlanLimitsConfig {
  return {
    starter: DEFAULT_PLAN_LIMITS.starter,
    standard: DEFAULT_PLAN_LIMITS.standard,
    pro: null,
  };
}

function serializeLimits(limits: Record<string, number>): {
  starter: number;
  standard: number;
  pro: number | null;
} {
  return {
    starter: limits.starter,
    standard: limits.standard,
    pro: Number.isFinite(limits.pro) ? limits.pro : null,
  };
}

/**
 * GET /api/admin/settings/plans
 * Super admin: read current plan listing limits.
 */
export async function GET(): Promise<Response> {
  try {
    const admin = await getAuthenticatedAdmin("super_admin");
    if (!admin) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectDB();
    const limits = await getPlanLimits();
    const doc = await PlatformSettings.findOne({ key: "default" }).lean();

    return Response.json({
      limits: serializeLimits(limits),
      defaults: {
        starter: DEFAULT_PLAN_LIMITS.starter,
        standard: DEFAULT_PLAN_LIMITS.standard,
        pro: null,
      },
      updatedAt: doc?.updatedAt ?? null,
    });
  } catch (err: unknown) {
    console.error("[plans] GET error:", err);
    return Response.json({ error: "Failed to load plan limits" }, { status: 500 });
  }
}

/**
 * PATCH /api/admin/settings/plans
 * Super admin: update plan listing limits.
 * Body: { starter?: number, standard?: number, pro?: number | null }
 * pro: null or 0 = unlimited
 */
export async function PATCH(req: Request): Promise<Response> {
  try {
    const admin = await getAuthenticatedAdmin("super_admin");
    if (!admin) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    let body: { starter?: unknown; standard?: unknown; pro?: unknown };
    try {
      body = await req.json();
    } catch {
      return Response.json({ error: "Invalid JSON" }, { status: 400 });
    }

    const patch: Partial<IPlanLimitsConfig> = {};

    if (body.starter !== undefined) {
      const n = Number(body.starter);
      if (!Number.isFinite(n) || n < 1) {
        return Response.json({ error: "Starter limit must be at least 1" }, { status: 400 });
      }
      patch.starter = Math.floor(n);
    }

    if (body.standard !== undefined) {
      const n = Number(body.standard);
      if (!Number.isFinite(n) || n < 1) {
        return Response.json({ error: "Standard limit must be at least 1" }, { status: 400 });
      }
      patch.standard = Math.floor(n);
    }

    if (body.pro !== undefined) {
      if (body.pro === null || body.pro === "") {
        patch.pro = null;
      } else {
        const n = Number(body.pro);
        if (!Number.isFinite(n) || n < 0) {
          return Response.json(
            { error: "Pro limit must be 0 (unlimited) or a positive number" },
            { status: 400 }
          );
        }
        patch.pro = n === 0 ? null : Math.floor(n);
      }
    }

    if (Object.keys(patch).length === 0) {
      return Response.json({ error: "No valid fields provided" }, { status: 400 });
    }

    await connectDB();

    const existing = await PlatformSettings.findOne({ key: "default" }).lean();
    const current = existing?.planLimits ?? defaultPlanLimits();
    const merged: IPlanLimitsConfig = {
      starter: patch.starter ?? current.starter,
      standard: patch.standard ?? current.standard,
      pro: patch.pro !== undefined ? patch.pro : current.pro,
    };

    const doc = await PlatformSettings.findOneAndUpdate(
      { key: "default" },
      { $set: { planLimits: merged } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    ).lean();

    invalidatePlanLimitsCache();
    const limits = await getPlanLimits();

    return Response.json({
      message: "Plan limits updated",
      limits: serializeLimits(limits),
      updatedAt: doc?.updatedAt ?? null,
    });
  } catch (err: unknown) {
    console.error("[plans] PATCH error:", err);
    return Response.json({ error: "Failed to update plan limits" }, { status: 500 });
  }
}
