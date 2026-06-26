export type PlanKey = "starter" | "standard" | "pro";

export interface PublicPlanLimits {
  starter: number;
  standard: number;
  /** null = unlimited */
  pro: number | null;
}

/** Fallback when API unavailable (matches server DEFAULT_PLAN_LIMITS). */
export const FALLBACK_PLAN_LIMITS: PublicPlanLimits = {
  starter: 100,
  standard: 500,
  pro: null,
};

export function getPlanLimitValue(
  limits: PublicPlanLimits,
  plan: PlanKey
): number | null {
  return plan === "pro" ? limits.pro : limits[plan];
}

/** e.g. "100" or "Unlimited" */
export function formatPlanLimitValue(limit: number | null | undefined): string {
  if (limit === null || limit === undefined || !Number.isFinite(limit)) {
    return "Unlimited";
  }
  return String(limit);
}

/** e.g. "100 listings" or "Unlimited listings" */
export function formatPlanLimitLabel(limit: number | null | undefined): string {
  const value = formatPlanLimitValue(limit);
  return value === "Unlimited" ? "Unlimited listings" : `${value} listings`;
}

/** Feature bullet: "Up to 500 active listings" */
export function upToActiveListingsFeature(limit: number | null | undefined): string {
  const value = formatPlanLimitValue(limit);
  return value === "Unlimited"
    ? "Unlimited active listings"
    : `Up to ${value} active listings`;
}

/** Short feature: "Unlimited listings" or "500 listings" */
export function listingsFeatureShort(limit: number | null | undefined): string {
  const value = formatPlanLimitValue(limit);
  return value === "Unlimited" ? "Unlimited listings" : `${value} listings`;
}
