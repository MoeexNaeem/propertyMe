"use client";

import { FC, ReactNode, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Zap, Star, Crown } from "lucide-react";
import { usePlanLimits } from "@/hooks/usePlanLimits";
import type { PlanKey } from "@/lib/planLimitsDisplay";

// ============ TYPES ============

interface Plan {
  key: PlanKey;
  name: string;
  price: string;
  period: string;
  limit: string;
  features: string[];
  isPopular?: boolean;
  badge?: string;
  icon: ReactNode;
  ctaLabel: string;
  ctaHref: string;
}

// ============ COMPONENT ============

const PricingSection: FC = () => {
  const [agentLoggedIn, setAgentLoggedIn] = useState(false);
  const { formatLimitLabel, upToListingsFeature, listingsFeature } = usePlanLimits();

  useEffect(() => {
    fetch("/api/auth/me", { credentials: "include" })
      .then((r) => r.json())
      .then((d: { role?: string }) => {
        if (d?.role === "agent") setAgentLoggedIn(true);
      })
      .catch(() => {});
  }, []);

  const plans: Plan[] = useMemo(
    () => [
      {
        key: "starter",
        name: "Starter",
        price: "Free",
        period: "forever",
        limit: formatLimitLabel("starter"),
        icon: <Zap size={22} />,
        features: [
          upToListingsFeature("starter"),
          "Basic agent profile",
          "Standard listing display",
          "CEA-verified badge",
        ],
        ctaLabel: "Get Started Free",
        ctaHref: "/signup?role=agent",
      },
      {
        key: "standard",
        name: "Standard",
        price: "S$49",
        period: "/month",
        limit: formatLimitLabel("standard"),
        isPopular: true,
        badge: "Most Popular",
        icon: <Star size={22} />,
        features: [
          upToListingsFeature("standard"),
          "Priority placement in search",
          "Listing analytics",
          "All Starter features",
        ],
        ctaLabel: "Get Started",
        ctaHref: "/signup?role=agent&plan=standard",
      },
      {
        key: "pro",
        name: "Pro",
        price: "S$99",
        period: "/month",
        limit: formatLimitLabel("pro"),
        icon: <Crown size={22} />,
        features: [
          listingsFeature("pro"),
          "All Standard features",
          "Cobroke tools",
          "Lead analytics dashboard",
          "Priority support",
        ],
        ctaLabel: "Get Started",
        ctaHref: "/signup?role=agent&plan=pro",
      },
    ],
    [formatLimitLabel, upToListingsFeature, listingsFeature]
  );

  return (
    <section
      className="py-20 px-4 bg-gray-50"
      aria-labelledby="pricing-heading"
    >
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-12">
          <h2
            id="pricing-heading"
            className="text-4xl sm:text-5xl font-bold tracking-tight text-gray-900 mb-4"
          >
            Simple, Transparent Pricing
          </h2>
          <p className="text-gray-500 text-lg max-w-xl mx-auto">
            List your properties and grow your business. Choose the plan that
            fits your volume.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-8">
          {plans.map((plan) => {
            const href = agentLoggedIn ? "/agent/billing" : plan.ctaHref;

            return (
              <div
                key={plan.key}
                className={`relative flex flex-col rounded-2xl p-8 transition-all ${
                  plan.isPopular
                    ? "bg-gray-900 text-white shadow-2xl scale-[1.03]"
                    : "bg-white text-gray-900 border border-gray-200 shadow-sm hover:shadow-md"
                }`}
              >
                {plan.badge && (
                  <span className="absolute -top-4 left-1/2 -translate-x-1/2 bg-red-600 text-white text-xs font-bold px-4 py-1.5 rounded-full shadow-md">
                    {plan.badge}
                  </span>
                )}

                <div className="flex items-center gap-3 mb-5">
                  <span
                    className={
                      plan.isPopular ? "text-red-400" : "text-gray-600"
                    }
                  >
                    {plan.icon}
                  </span>
                  <h3
                    className={`text-xl font-bold ${plan.isPopular ? "text-white" : "text-gray-900"}`}
                  >
                    {plan.name}
                  </h3>
                </div>

                <div className="mb-2">
                  <span
                    className={`text-5xl font-extrabold ${plan.isPopular ? "text-white" : "text-gray-900"}`}
                  >
                    {plan.price}
                  </span>
                  <span
                    className={`text-base ml-1 ${plan.isPopular ? "text-gray-400" : "text-gray-400"}`}
                  >
                    {plan.period}
                  </span>
                </div>

                <p
                  className={`text-sm font-medium mb-6 ${plan.isPopular ? "text-gray-300" : "text-gray-500"}`}
                >
                  {plan.limit}
                </p>

                <ul className="space-y-3 flex-1 mb-8">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2 text-sm">
                      <CheckCircle2
                        size={16}
                        className={`shrink-0 mt-0.5 ${plan.isPopular ? "text-red-400" : "text-green-500"}`}
                      />
                      <span
                        className={
                          plan.isPopular ? "text-gray-300" : "text-gray-600"
                        }
                      >
                        {f}
                      </span>
                    </li>
                  ))}
                </ul>

                <Link href={href}>
                  <button
                    className={`w-full py-3 rounded-xl font-semibold text-sm transition focus:outline-none focus:ring-2 focus:ring-offset-2 ${
                      plan.isPopular
                        ? "bg-red-600 hover:bg-red-700 text-white focus:ring-red-500 focus:ring-offset-gray-900"
                        : "bg-gray-900 hover:bg-gray-800 text-white focus:ring-gray-700"
                    }`}
                  >
                    {plan.ctaLabel}
                  </button>
                </Link>
              </div>
            );
          })}
        </div>

        <p className="text-center text-xs text-gray-400 mt-8">
          Paid plans processed securely via Stripe. Cancel anytime from your
          billing dashboard.
        </p>
      </div>
    </section>
  );
};

export default PricingSection;
