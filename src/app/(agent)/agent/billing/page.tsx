"use client";

import { useEffect, useState, useCallback, useMemo, ReactNode, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import {
  CreditCard,
  CheckCircle2,
  AlertCircle,
  Loader,
  ArrowUpRight,
  Zap,
  Star,
  Crown,
} from "lucide-react";
import { usePlanLimits } from "@/hooks/usePlanLimits";

// ============ TYPES ============

interface AgentUser {
  plan?: "starter" | "standard" | "pro";
  subscriptionStatus?: string;
  currentPeriodEnd?: string | null;
  cancelAtPeriodEnd?: boolean;
  stripeCustomerId?: string | null;
  name?: string;
  email?: string;
}

interface PlanCardProps {
  name: string;
  price: string;
  limit: string;
  features: string[];
  isCurrent: boolean;
  isPopular?: boolean;
  icon: ReactNode;
  onSelect: () => void;
  loading: boolean;
}

// ============ CONSTANTS ============

const PLAN_ORDER: Array<"starter" | "standard" | "pro"> = [
  "starter",
  "standard",
  "pro",
];

// ============ SUB-COMPONENTS ============

function PlanCard({
  name,
  price,
  limit,
  features,
  isCurrent,
  isPopular,
  icon,
  onSelect,
  loading,
}: PlanCardProps): ReactNode {
  return (
    <div
      className={`relative flex flex-col rounded-2xl border-2 p-6 transition-all ${
        isCurrent
          ? "border-red-600 bg-red-50"
          : isPopular
            ? "border-gray-800 bg-white shadow-xl"
            : "border-gray-200 bg-white"
      }`}
    >
      {isPopular && !isCurrent && (
        <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-gray-900 text-white text-xs font-semibold px-3 py-1 rounded-full">
          Most Popular
        </span>
      )}
      {isCurrent && (
        <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-red-600 text-white text-xs font-semibold px-3 py-1 rounded-full">
          Current Plan
        </span>
      )}

      <div className="flex items-center gap-3 mb-4">
        <span className="text-gray-700">{icon}</span>
        <h3 className="text-lg font-bold text-gray-900">{name}</h3>
      </div>

      <p className="text-3xl font-extrabold text-gray-900 mb-1">{price}</p>
      <p className="text-sm text-gray-500 mb-4">{limit}</p>

      <ul className="space-y-2 flex-1 mb-6">
        {features.map((f) => (
          <li key={f} className="flex items-start gap-2 text-sm text-gray-600">
            <CheckCircle2
              size={15}
              className="text-green-500 shrink-0 mt-0.5"
            />
            <span>{f}</span>
          </li>
        ))}
      </ul>

      {isCurrent ? (
        <div className="py-2.5 rounded-lg bg-red-100 text-red-700 text-sm font-semibold text-center">
          Active Plan
        </div>
      ) : (
        <button
          onClick={onSelect}
          disabled={loading || name.toLowerCase() === "starter"}
          className="flex items-center justify-center gap-2 py-2.5 rounded-lg bg-gray-900 hover:bg-gray-800 disabled:bg-gray-300 disabled:cursor-not-allowed text-white text-sm font-semibold transition"
        >
          {loading ? (
            <Loader size={16} className="animate-spin" />
          ) : name.toLowerCase() === "starter" ? (
            "Free Tier"
          ) : (
            <>
              Upgrade <ArrowUpRight size={16} />
            </>
          )}
        </button>
      )}
    </div>
  );
}

// ============ PAGE ============

export default function AgentBillingPage(): ReactNode {
  return (
    <Suspense fallback={<div className="flex items-center justify-center min-h-64"><Loader size={28} className="animate-spin text-red-600" /></div>}>
      <AgentBillingContent />
    </Suspense>
  );
}

function AgentBillingContent(): ReactNode {
  const searchParams = useSearchParams();
  const { formatLimitLabel, upToListingsFeature, listingsFeature } = usePlanLimits();
  const [user, setUser] = useState<AgentUser | null>(null);
  const [loadingUser, setLoadingUser] = useState(true);
  const [checkoutLoading, setCheckoutLoading] = useState<string | null>(null);
  const [portalLoading, setPortalLoading] = useState(false);
  const [toast, setToast] = useState<{ type: "success" | "error"; message: string } | null>(null);

  // Show toast from URL params on mount
  useEffect(() => {
    if (searchParams.get("success") === "true") {
      setToast({ type: "success", message: "Payment successful! Activating your plan…" });
    } else if (searchParams.get("canceled") === "true") {
      setToast({ type: "error", message: "Checkout was canceled. No changes made." });
    }
  }, [searchParams]);

  // After Stripe redirects back with ?session_id=… we ping our server, which calls
  // Stripe directly and mirrors the result onto the user. This makes the UI feel
  // instant even if the webhook is still in flight.
  const verifyCheckoutSession = useCallback(
    async (sessionId: string) => {
      try {
        const res = await fetch(
          `/api/stripe/session-status?session_id=${encodeURIComponent(sessionId)}`,
          { credentials: "include", cache: "no-store" }
        );
        const data = (await res.json()) as {
          paid?: boolean;
          plan?: string | null;
          error?: string;
        };
        if (!res.ok) {
          setToast({
            type: "error",
            message:
              data?.error ??
              (res.status === 401
                ? "Session expired. Log in again, then open Billing — your Stripe payment may still have succeeded."
                : "Could not confirm checkout. Check server logs or try refreshing."),
          });
          return;
        }
        if (data?.paid && (data.plan === "standard" || data.plan === "pro")) {
          setToast({
            type: "success",
            message: "Payment successful! Your plan is now active.",
          });
        } else if (data?.paid && !data?.plan) {
          setToast({
            type: "error",
            message:
              "Payment received but plan could not be mapped. Ensure STRIPE_STANDARD_PRICE_ID / STRIPE_PRO_PRICE_ID match your Stripe prices.",
          });
        }
      } catch {
        setToast({
          type: "error",
          message: "Could not confirm checkout with the server. Try refreshing this page.",
        });
      }
    },
    []
  );

  // Auto-dismiss toast after 5s
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(t);
  }, [toast]);

  const fetchUser = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", {
        credentials: "include",
        cache: "no-store",
      });
      if (!res.ok) return;
      // GET /api/auth/me returns fields at the top level (same as AuthContext), not { user: {...} }
      const data = (await res.json()) as Partial<AgentUser> & {
        name?: string;
        email?: string;
      };
      setUser({
        plan: data.plan,
        subscriptionStatus: data.subscriptionStatus,
        currentPeriodEnd: data.currentPeriodEnd ?? null,
        cancelAtPeriodEnd: data.cancelAtPeriodEnd,
        stripeCustomerId: data.stripeCustomerId ?? null,
        name: data.name,
        email: data.email,
      });
    } catch {
      // silently fail; user stays null
    } finally {
      setLoadingUser(false);
    }
  }, []);

  useEffect(() => {
    void fetchUser();
  }, [fetchUser]);

  // If we returned from Stripe Checkout, verify + sync the session, then refresh the user.
  useEffect(() => {
    const sessionId = searchParams.get("session_id");
    if (!sessionId) return;
    void (async () => {
      await verifyCheckoutSession(sessionId);
      await fetchUser();
    })();
  }, [searchParams, verifyCheckoutSession, fetchUser]);

  const handleUpgrade = async (plan: "standard" | "pro") => {
    setCheckoutLoading(plan);
    try {
      const res = await fetch("/api/stripe/create-checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan }),
      });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        setToast({ type: "error", message: data.error ?? "Failed to start checkout." });
        return;
      }
      window.location.href = data.url;
    } catch {
      setToast({ type: "error", message: "Unexpected error. Please try again." });
    } finally {
      setCheckoutLoading(null);
    }
  };

  const handleManageBilling = async () => {
    setPortalLoading(true);
    try {
      const res = await fetch("/api/stripe/create-portal", {
        method: "POST",
      });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        setToast({ type: "error", message: data.error ?? "Failed to open billing portal." });
        return;
      }
      window.location.href = data.url;
    } catch {
      setToast({ type: "error", message: "Unexpected error. Please try again." });
    } finally {
      setPortalLoading(false);
    }
  };

  const currentPlan: "starter" | "standard" | "pro" = user?.plan ?? "starter";

  const periodEnd = user?.currentPeriodEnd
    ? new Date(user.currentPeriodEnd).toLocaleDateString("en-SG", {
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : null;

  const statusColor: Record<string, string> = {
    active: "text-green-600 bg-green-50 border-green-200",
    trialing: "text-blue-600 bg-blue-50 border-blue-200",
    past_due: "text-orange-600 bg-orange-50 border-orange-200",
    canceled: "text-red-600 bg-red-50 border-red-200",
    inactive: "text-gray-500 bg-gray-100 border-gray-200",
  };

  const statusLabel: Record<string, string> = {
    active: "Active",
    trialing: "Trialing",
    past_due: "Past Due",
    canceled: "Canceled",
    inactive: currentPlan === "starter" ? "Free" : "Inactive",
  };

  const subStatus = user?.subscriptionStatus ?? "inactive";

  const plans: {
    key: "starter" | "standard" | "pro";
    name: string;
    price: string;
    limit: string;
    features: string[];
    isPopular?: boolean;
    icon: ReactNode;
  }[] = useMemo(
    () => [
      {
        key: "starter",
        name: "Starter",
        price: "Free",
        limit: formatLimitLabel("starter"),
        icon: <Zap size={20} />,
        features: [
          upToListingsFeature("starter"),
          "Basic agent profile",
          "Standard listing display",
        ],
      },
      {
        key: "standard",
        name: "Standard",
        price: "S$49/mo",
        limit: formatLimitLabel("standard"),
        isPopular: true,
        icon: <Star size={20} />,
        features: [
          upToListingsFeature("standard"),
          "Priority placement in search",
          "Listing analytics",
          "All Starter features",
        ],
      },
      {
        key: "pro",
        name: "Pro",
        price: "S$99/mo",
        limit: formatLimitLabel("pro"),
        icon: <Crown size={20} />,
        features: [
          listingsFeature("pro"),
          "All Standard features",
          "Cobroke tools",
          "Lead analytics dashboard",
          "Priority support",
        ],
      },
    ],
    [formatLimitLabel, upToListingsFeature, listingsFeature]
  );

  // Which plans are upgrades from the current?
  const currentIndex = PLAN_ORDER.indexOf(currentPlan);

  if (loadingUser) {
    return (
      <div className="flex items-center justify-center min-h-64">
        <Loader size={28} className="animate-spin text-red-600" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      {/* Toast */}
      {toast && (
        <div
          className={`fixed top-6 right-6 z-50 flex items-start gap-3 px-5 py-4 rounded-xl border shadow-lg text-sm font-medium max-w-sm ${
            toast.type === "success"
              ? "bg-green-50 border-green-200 text-green-800"
              : "bg-red-50 border-red-200 text-red-800"
          }`}
          role="alert"
        >
          {toast.type === "success" ? (
            <CheckCircle2 size={18} className="shrink-0 mt-0.5 text-green-600" />
          ) : (
            <AlertCircle size={18} className="shrink-0 mt-0.5 text-red-600" />
          )}
          {toast.message}
        </div>
      )}

      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Billing &amp; Plan</h1>
        <p className="text-gray-500 mt-1">
          Manage your subscription and listing limits.
        </p>
      </div>

      {/* Current plan summary */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6 mb-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <p className="text-sm text-gray-500">Current Plan</p>
          <p className="text-2xl font-bold text-gray-900 capitalize">
            {currentPlan}
          </p>
          {periodEnd && (
            <p className="text-sm text-gray-500">
              {user?.cancelAtPeriodEnd ? "Ends on " : "Renews on "}
              {periodEnd}
            </p>
          )}
          {user?.cancelAtPeriodEnd && (
            <p className="text-xs text-orange-600 font-medium">
              Cancellation scheduled — you will revert to Starter after this date.
            </p>
          )}
        </div>

        <div className="flex items-center gap-4">
          <span
            className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold border ${
              statusColor[subStatus] ?? statusColor.inactive
            }`}
          >
            {statusLabel[subStatus] ?? subStatus}
          </span>

          {user?.stripeCustomerId && (
            <button
              onClick={() => void handleManageBilling()}
              disabled={portalLoading}
              className="flex items-center gap-2 px-4 py-2 rounded-lg border border-gray-300 hover:bg-gray-50 text-sm font-medium text-gray-700 transition disabled:opacity-50"
            >
              {portalLoading ? (
                <Loader size={14} className="animate-spin" />
              ) : (
                <CreditCard size={14} />
              )}
              Manage Billing
            </button>
          )}
        </div>
      </div>

      {/* Plan cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        {plans.map((p) => {
          const planIndex = PLAN_ORDER.indexOf(p.key);
          const isUpgrade = planIndex > currentIndex;
          const isCurrent = p.key === currentPlan;

          return (
            <PlanCard
              key={p.key}
              name={p.name}
              price={p.price}
              limit={p.limit}
              features={p.features}
              isCurrent={isCurrent}
              isPopular={p.isPopular}
              icon={p.icon}
              loading={checkoutLoading === p.key}
              onSelect={() => {
                if (isUpgrade && (p.key === "standard" || p.key === "pro")) {
                  void handleUpgrade(p.key);
                }
              }}
            />
          );
        })}
      </div>

      <p className="text-center text-xs text-gray-400 mt-6">
        Payments are processed securely by Stripe. Cancel anytime from Manage
        Billing.
      </p>
    </div>
  );
}
