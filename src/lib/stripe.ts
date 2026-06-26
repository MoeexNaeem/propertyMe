import Stripe from "stripe";

// Lazy-initialize so the module can be imported at build time without the key set.
// The actual Stripe instance is created on first use (inside route handlers at runtime).
let _stripe: Stripe | null = null;

function getStripe(): Stripe {
  if (_stripe) return _stripe;
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) {
    throw new Error(
      "STRIPE_SECRET_KEY is not set. Add it to .env.local before using Stripe routes."
    );
  }
  _stripe = new Stripe(key, { apiVersion: "2026-04-22.dahlia" });
  return _stripe;
}

// Proxy: every property access goes through the lazy getter so callers can do
// `import stripe from "@/lib/stripe"` and call `stripe.checkout.sessions.create(…)` etc.
const stripe = new Proxy({} as Stripe, {
  get(_target, prop: string | symbol) {
    return (getStripe() as unknown as Record<string | symbol, unknown>)[prop];
  },
});

export default stripe;

export const PLAN_PRICE_IDS: Record<string, string> = {
  standard: process.env.STRIPE_STANDARD_PRICE_ID ?? "",
  pro: process.env.STRIPE_PRO_PRICE_ID ?? "",
};

/** Re-export for server-side callers that need display formatting. */
export { formatPlanLimit } from "@/lib/planLimits";
