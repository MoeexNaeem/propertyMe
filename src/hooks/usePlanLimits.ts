"use client";

import { useEffect, useState, useCallback } from "react";
import {
  FALLBACK_PLAN_LIMITS,
  formatPlanLimitLabel,
  formatPlanLimitValue,
  getPlanLimitValue,
  listingsFeatureShort,
  upToActiveListingsFeature,
  type PlanKey,
  type PublicPlanLimits,
} from "@/lib/planLimitsDisplay";

interface UsePlanLimitsResult {
  limits: PublicPlanLimits;
  loading: boolean;
  getLimit: (plan: PlanKey) => number | null;
  formatLimit: (plan: PlanKey) => string;
  formatLimitLabel: (plan: PlanKey) => string;
  upToListingsFeature: (plan: PlanKey) => string;
  listingsFeature: (plan: PlanKey) => string;
  refresh: () => void;
}

export function usePlanLimits(): UsePlanLimitsResult {
  const [limits, setLimits] = useState<PublicPlanLimits>(FALLBACK_PLAN_LIMITS);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    try {
      const res = await fetch("/api/plans/limits", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as { limits?: PublicPlanLimits };
      if (data.limits) {
        setLimits(data.limits);
      }
    } catch (err) {
      console.error("[usePlanLimits] Failed to load:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const getLimit = useCallback(
    (plan: PlanKey): number | null => getPlanLimitValue(limits, plan),
    [limits]
  );

  const formatLimit = useCallback(
    (plan: PlanKey): string => formatPlanLimitValue(getLimit(plan)),
    [getLimit]
  );

  const formatLimitLabel = useCallback(
    (plan: PlanKey): string => formatPlanLimitLabel(getLimit(plan)),
    [getLimit]
  );

  const upToListingsFeature = useCallback(
    (plan: PlanKey): string => upToActiveListingsFeature(getLimit(plan)),
    [getLimit]
  );

  const listingsFeature = useCallback(
    (plan: PlanKey): string => listingsFeatureShort(getLimit(plan)),
    [getLimit]
  );

  return {
    limits,
    loading,
    getLimit,
    formatLimit,
    formatLimitLabel,
    upToListingsFeature,
    listingsFeature,
    refresh: load,
  };
}
