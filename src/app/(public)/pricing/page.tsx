"use client";

import {
  useEffect,
  useState,
  useRef,
  useMemo,
  ReactNode,
  FC,
} from "react";
import Link from "next/link";
import {
  CheckCircle2,
  XCircle,
  Zap,
  Star,
  Crown,
  HelpCircle,
  ChevronDown,
  ChevronUp,
  ArrowRight,
  ShieldCheck,
  Headset,
  BarChart2,
  Share2,
  X,
  UserPlus,
  LogIn,
} from "lucide-react";
import { usePlanLimits } from "@/hooks/usePlanLimits";

// ============ TYPES ============

type PlanKey = "starter" | "standard" | "pro";

interface Feature {
  label: string;
  starter: boolean | string;
  standard: boolean | string;
  pro: boolean | string;
}

interface FAQ {
  q: string;
  a: string;
}

// ============ DATA ============

const BASE_FEATURES: Feature[] = [
  {
    label: "Agent profile page",
    starter: true,
    standard: true,
    pro: true,
  },
  {
    label: "CEA-verified badge",
    starter: true,
    standard: true,
    pro: true,
  },
  {
    label: "Standard listing display",
    starter: true,
    standard: true,
    pro: true,
  },
  {
    label: "Priority placement in search",
    starter: false,
    standard: true,
    pro: true,
  },
  {
    label: "Listing analytics",
    starter: false,
    standard: true,
    pro: true,
  },
  {
    label: "Cobroke tools",
    starter: false,
    standard: false,
    pro: true,
  },
  {
    label: "Lead analytics dashboard",
    starter: false,
    standard: false,
    pro: true,
  },
  {
    label: "Priority support",
    starter: false,
    standard: false,
    pro: true,
  },
];

const FAQS: FAQ[] = [
  {
    q: "Can I change my plan later?",
    a: "Yes. You can upgrade or downgrade anytime from your billing page. Upgrades take effect immediately; downgrades take effect at the end of your current billing period.",
  },
  {
    q: "What happens when I hit my listing limit?",
    a: "You'll be shown an upgrade prompt when you try to add a new listing that exceeds your plan's limit. Existing listings are never removed.",
  },
  {
    q: "Is there a free trial for paid plans?",
    a: "Paid plans don't have a free trial, but the Starter plan is free forever so you can explore the platform before committing.",
  },
  {
    q: "How are payments processed?",
    a: "All payments are handled securely by Stripe. We never store your card details. You can cancel or change your plan anytime through the Stripe billing portal.",
  },
  {
    q: "Do prices include GST?",
    a: "Prices shown are before GST. GST will be added at checkout where applicable.",
  },
];

const HIGHLIGHTS = [
  { icon: <ShieldCheck size={22} />, label: "CEA-verified profiles" },
  { icon: <BarChart2 size={22} />, label: "Real-time lead analytics" },
  { icon: <Share2 size={22} />, label: "Cobroke network access" },
  { icon: <Headset size={22} />, label: "24/7 priority support (Pro)" },
];

// ============ FAQ ITEM ============

const FaqItem: FC<{ faq: FAQ }> = ({ faq }): ReactNode => {
  const [open, setOpen] = useState(false);
  return (
    <div className="border-b border-gray-200 last:border-0">
      <button
        className="w-full flex items-center justify-between py-5 text-left gap-4 group"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
      >
        <span className="text-gray-900 font-medium group-hover:text-red-600 transition">
          {faq.q}
        </span>
        {open ? (
          <ChevronUp size={18} className="text-red-600 shrink-0" />
        ) : (
          <ChevronDown size={18} className="text-gray-400 shrink-0" />
        )}
      </button>
      {open && (
        <p className="pb-5 text-gray-500 text-sm leading-relaxed">{faq.a}</p>
      )}
    </div>
  );
};

// ============ FEATURE VALUE ============

function FeatureValue({
  value,
  isPopular,
}: {
  value: boolean | string;
  isPopular: boolean;
}): ReactNode {
  if (typeof value === "string") {
    return (
      <span
        className={`text-sm font-semibold ${isPopular ? "text-white" : "text-gray-900"}`}
      >
        {value}
      </span>
    );
  }
  return value ? (
    <CheckCircle2
      size={18}
      className={isPopular ? "text-red-400 mx-auto" : "text-green-500 mx-auto"}
    />
  ) : (
    <XCircle size={18} className="text-gray-300 mx-auto" />
  );
}

// ============ AUTH MODAL ============

interface AuthModalProps {
  plan: PlanKey | null;
  onClose: () => void;
}

const AuthModal: FC<AuthModalProps> = ({ plan, onClose }): ReactNode => {
  const overlayRef = useRef<HTMLDivElement>(null);

  // Close on Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  const signupHref =
    plan && plan !== "starter"
      ? `/signup?role=agent&plan=${plan}`
      : "/signup?role=agent";

  const loginHref =
    plan && plan !== "starter"
      ? `/login?redirect=/agent/billing&plan=${plan}`
      : "/login";

  const planLabel =
    plan === "standard" ? "Standard (S$49/mo)"
    : plan === "pro" ? "Pro (S$99/mo)"
    : "Starter (Free)";

  return (
    <div
      ref={overlayRef}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4"
      onClick={(e) => { if (e.target === overlayRef.current) onClose(); }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-8 relative animate-in fade-in zoom-in-95 duration-200">
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-700 transition"
          aria-label="Close"
        >
          <X size={20} />
        </button>

        {/* Heading */}
        <div className="mb-6 text-center">
          <span className="inline-block bg-red-50 text-red-600 text-xs font-bold tracking-widest uppercase px-3 py-1 rounded-full mb-3">
            {planLabel}
          </span>
          <h2
            id="auth-modal-title"
            className="text-2xl font-bold text-gray-900"
          >
            How do you want to continue?
          </h2>
          <p className="text-gray-500 text-sm mt-2">
            Create a new account or log in to an existing one.
          </p>
        </div>

        {/* Options */}
        <div className="flex flex-col gap-3">
          <Link href={signupHref} onClick={onClose}>
            <button className="w-full flex items-center gap-4 px-5 py-4 rounded-xl border-2 border-red-600 bg-red-600 text-white hover:bg-red-700 hover:border-red-700 transition focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2">
              <UserPlus size={20} className="shrink-0" />
              <div className="text-left">
                <p className="font-semibold text-sm">Create an account</p>
                <p className="text-xs text-red-100">New to SGLanded? Sign up as an agent</p>
              </div>
              <ArrowRight size={16} className="ml-auto shrink-0" />
            </button>
          </Link>

          <Link href={loginHref} onClick={onClose}>
            <button className="w-full flex items-center gap-4 px-5 py-4 rounded-xl border-2 border-gray-200 bg-white text-gray-900 hover:border-gray-400 hover:bg-gray-50 transition focus:outline-none focus:ring-2 focus:ring-gray-400 focus:ring-offset-2">
              <LogIn size={20} className="shrink-0 text-gray-600" />
              <div className="text-left">
                <p className="font-semibold text-sm">Log in</p>
                <p className="text-xs text-gray-400">Already have an account? Sign in</p>
              </div>
              <ArrowRight size={16} className="ml-auto shrink-0 text-gray-400" />
            </button>
          </Link>
        </div>

        <p className="text-center text-xs text-gray-400 mt-6">
          Starter plan is always free — no credit card required.
        </p>
      </div>
    </div>
  );
};

// ============ PAGE ============

export default function PricingPage(): ReactNode {
  const [agentLoggedIn, setAgentLoggedIn] = useState(false);
  const [modalPlan, setModalPlan] = useState<PlanKey | null>(null);
  const { formatLimit, formatLimitLabel, upToListingsFeature, listingsFeature } =
    usePlanLimits();

  useEffect(() => {
    fetch("/api/auth/me", { credentials: "include" })
      .then((r) => r.json())
      .then((d: { role?: string }) => {
        if (d?.role === "agent") setAgentLoggedIn(true);
      })
      .catch(() => {});
  }, []);

  const handleCta = (plan: PlanKey) => {
    if (agentLoggedIn) {
      window.location.href = "/agent/billing";
      return;
    }
    setModalPlan(plan);
  };

  const features: Feature[] = useMemo(
    () => [
      {
        label: "Active listings",
        starter: formatLimit("starter"),
        standard: formatLimit("standard"),
        pro: formatLimit("pro"),
      },
      ...BASE_FEATURES,
    ],
    [formatLimit]
  );

  const plans: {
    key: PlanKey;
    name: string;
    price: string;
    period: string;
    limit: string;
    description: string;
    isPopular?: boolean;
    badge?: string;
    icon: ReactNode;
    ctaLabel: string;
  }[] = useMemo(
    () => [
      {
        key: "starter",
        name: "Starter",
        price: "Free",
        period: "forever",
        limit: formatLimitLabel("starter"),
        description: "Perfect for agents just getting started on SGLanded.",
        icon: <Zap size={24} />,
        ctaLabel: "Get Started Free",
      },
      {
        key: "standard",
        name: "Standard",
        price: "S$49",
        period: "/month",
        limit: formatLimitLabel("standard"),
        description: "For active agents who want priority visibility and insights.",
        isPopular: true,
        badge: "Most Popular",
        icon: <Star size={24} />,
        ctaLabel: "Get Started",
      },
      {
        key: "pro",
        name: "Pro",
        price: "S$99",
        period: "/month",
        limit: formatLimitLabel("pro"),
        description: "Everything you need to run a high-volume landed property business.",
        icon: <Crown size={24} />,
        ctaLabel: "Get Started",
      },
    ],
    [formatLimitLabel]
  );

  return (
    <div className="bg-white">
      {/* Auth modal */}
      {modalPlan !== null && (
        <AuthModal plan={modalPlan} onClose={() => setModalPlan(null)} />
      )}

      {/* ── HERO ── */}
      <section className="bg-gray-900 text-white py-20 px-4 text-center">
        <div className="max-w-3xl mx-auto">
          <span className="inline-block text-xs font-bold tracking-widest uppercase text-red-400 mb-4">
            Agent Plans
          </span>
          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight mb-5">
            Simple, transparent pricing
          </h1>
          <p className="text-gray-400 text-lg sm:text-xl max-w-xl mx-auto leading-relaxed">
            List your properties and grow your landed property business.
            Start free — upgrade when you're ready.
          </p>

          {/* Feature highlights */}
          <div className="mt-12 grid grid-cols-2 sm:grid-cols-4 gap-4 max-w-2xl mx-auto">
            {HIGHLIGHTS.map((h) => (
              <div
                key={h.label}
                className="flex flex-col items-center gap-2 text-center"
              >
                <span className="text-red-400">{h.icon}</span>
                <span className="text-xs text-gray-400 leading-snug">
                  {h.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── PLAN CARDS ── */}
      <section className="py-20 px-4 bg-gray-50">
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 items-start">
            {plans.map((plan) => (
              <div
                key={plan.key}
                className={`relative flex flex-col rounded-2xl p-8 transition-all ${
                  plan.isPopular
                    ? "bg-gray-900 text-white shadow-2xl ring-2 ring-red-600 scale-[1.03]"
                    : "bg-white text-gray-900 border border-gray-200 shadow-sm hover:shadow-md"
                }`}
              >
                {plan.badge && (
                  <span className="absolute -top-4 left-1/2 -translate-x-1/2 bg-red-600 text-white text-xs font-bold px-4 py-1.5 rounded-full shadow-md whitespace-nowrap">
                    {plan.badge}
                  </span>
                )}

                {/* Icon + name */}
                <div className="flex items-center gap-3 mb-4">
                  <span
                    className={plan.isPopular ? "text-red-400" : "text-gray-600"}
                  >
                    {plan.icon}
                  </span>
                  <h2
                    className={`text-xl font-bold ${plan.isPopular ? "text-white" : "text-gray-900"}`}
                  >
                    {plan.name}
                  </h2>
                </div>

                {/* Price */}
                <div className="mb-1 flex items-end gap-1">
                  <span
                    className={`text-5xl font-extrabold leading-none ${plan.isPopular ? "text-white" : "text-gray-900"}`}
                  >
                    {plan.price}
                  </span>
                  <span
                    className={`text-sm mb-1 ${plan.isPopular ? "text-gray-400" : "text-gray-400"}`}
                  >
                    {plan.period}
                  </span>
                </div>

                <p
                  className={`text-xs font-semibold mb-3 ${plan.isPopular ? "text-red-400" : "text-red-500"}`}
                >
                  {plan.limit}
                </p>

                <p
                  className={`text-sm mb-7 leading-relaxed ${plan.isPopular ? "text-gray-400" : "text-gray-500"}`}
                >
                  {plan.description}
                </p>

                {/* Feature list */}
                <ul className="space-y-3 flex-1 mb-8">
                  {features.map((f) => {
                    const val = f[plan.key];
                    const included = val !== false;
                    return (
                      <li key={f.label} className="flex items-center gap-2 text-sm">
                        {included ? (
                          <CheckCircle2
                            size={15}
                            className={`shrink-0 ${plan.isPopular ? "text-red-400" : "text-green-500"}`}
                          />
                        ) : (
                          <XCircle size={15} className="shrink-0 text-gray-300" />
                        )}
                        <span
                          className={
                            included
                              ? plan.isPopular
                                ? "text-gray-300"
                                : "text-gray-700"
                              : "text-gray-400 line-through"
                          }
                        >
                          {typeof val === "string" ? `${val} ${f.label.toLowerCase()}` : f.label}
                        </span>
                      </li>
                    );
                  })}
                </ul>

                {/* CTA */}
                <button
                  onClick={() => handleCta(plan.key)}
                  className={`w-full flex items-center justify-center gap-2 py-3 rounded-xl font-semibold text-sm transition focus:outline-none focus:ring-2 focus:ring-offset-2 ${
                    plan.isPopular
                      ? "bg-red-600 hover:bg-red-700 text-white focus:ring-red-500 focus:ring-offset-gray-900"
                      : "bg-gray-900 hover:bg-gray-800 text-white focus:ring-gray-700"
                  }`}
                >
                  {plan.ctaLabel}
                  <ArrowRight size={15} />
                </button>
              </div>
            ))}
          </div>

          <p className="text-center text-xs text-gray-400 mt-8">
            * Placeholder prices — confirm with Angel before going live.
            Payments processed securely via Stripe. Cancel anytime.
          </p>
        </div>
      </section>

      {/* ── COMPARISON TABLE ── */}
      <section className="py-20 px-4 bg-white">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-3xl sm:text-4xl font-bold text-center text-gray-900 mb-12">
            Compare plans
          </h2>

          <div className="overflow-x-auto rounded-2xl border border-gray-200 shadow-sm">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left px-6 py-5 font-semibold text-gray-500 w-1/2 bg-gray-50">
                    Feature
                  </th>
                  {plans.map((p) => (
                    <th
                      key={p.key}
                      className={`px-6 py-5 text-center font-bold ${
                        p.isPopular
                          ? "bg-gray-900 text-white"
                          : "bg-gray-50 text-gray-900"
                      }`}
                    >
                      <span
                        className={`text-xs font-extrabold uppercase tracking-widest ${p.isPopular ? "text-red-400" : "text-gray-400"}`}
                      >
                        {p.name}
                      </span>
                      <br />
                      <span
                        className={`text-lg font-extrabold ${p.isPopular ? "text-white" : "text-gray-900"}`}
                      >
                        {p.price}
                        <span
                          className={`text-xs font-normal ml-0.5 ${p.isPopular ? "text-gray-400" : "text-gray-400"}`}
                        >
                          {p.period}
                        </span>
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {features.map((f, i) => (
                  <tr
                    key={f.label}
                    className={`border-b border-gray-100 last:border-0 ${
                      i % 2 === 0 ? "bg-white" : "bg-gray-50/50"
                    }`}
                  >
                    <td className="px-6 py-4 text-gray-700 font-medium">
                      {f.label}
                    </td>
                    {plans.map((p) => (
                      <td
                        key={p.key}
                        className={`px-6 py-4 text-center ${p.isPopular ? "bg-gray-900/5" : ""}`}
                      >
                        <FeatureValue
                          value={f[p.key]}
                          isPopular={!!p.isPopular}
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* ── FAQ ── */}
      <section className="py-20 px-4 bg-gray-50">
        <div className="max-w-3xl mx-auto">
          <div className="flex items-center gap-3 mb-10 justify-center">
            <HelpCircle size={24} className="text-red-500" />
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 text-center">
              Frequently asked questions
            </h2>
          </div>
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm px-6">
            {FAQS.map((faq) => (
              <FaqItem key={faq.q} faq={faq} />
            ))}
          </div>
        </div>
      </section>

      {/* ── BOTTOM CTA ── */}
      <section className="bg-red-600 text-white py-20 px-4 text-center">
        <div className="max-w-2xl mx-auto">
          <h2 className="text-3xl sm:text-4xl font-bold mb-4">
            Ready to grow your business?
          </h2>
          <p className="text-white/80 text-lg mb-8">
            Start free — no credit card required for Starter. Upgrade anytime.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button
              onClick={() => handleCta("starter")}
              className="px-8 py-3.5 rounded-xl bg-white text-red-600 font-bold text-sm hover:bg-gray-100 transition focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-red-600"
            >
              Get Started Free
            </button>
            <Link href="/contact">
              <button className="px-8 py-3.5 rounded-xl border-2 border-white text-white font-bold text-sm hover:bg-white/10 transition focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-red-600">
                Contact Sales
              </button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
