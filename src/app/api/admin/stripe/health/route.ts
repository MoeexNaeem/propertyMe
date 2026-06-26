/**
 * GET /api/admin/stripe/health
 *
 * Admin-only diagnostic. Verifies that:
 *   - All expected env vars are present
 *   - The secret key actually authenticates against Stripe (live API call)
 *   - Both configured Price IDs exist, are active, and are recurring
 *
 * Use this from the admin dashboard before going live to confirm Stripe is wired up.
 */

import { isAnyAdmin } from "@/lib/adminAuth";
import stripe, { PLAN_PRICE_IDS } from "@/lib/stripe";
import type Stripe from "stripe";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface PriceCheck {
  configuredId: string;
  ok: boolean;
  active?: boolean;
  recurring?: boolean;
  currency?: string;
  amount?: number | null;
  interval?: string;
  error?: string;
}

interface HealthResponse {
  configured: {
    secretKey: boolean;
    publishableKey: boolean;
    webhookSecret: boolean;
    standardPriceId: boolean;
    proPriceId: boolean;
  };
  mode: "test" | "live" | "unknown";
  account: { id: string | null; ok: boolean; error?: string };
  prices: { standard: PriceCheck; pro: PriceCheck };
  ready: boolean;
}

async function checkPrice(id: string): Promise<PriceCheck> {
  if (!id) return { configuredId: "", ok: false, error: "Not configured" };
  try {
    const price: Stripe.Price = await stripe.prices.retrieve(id);
    return {
      configuredId: id,
      ok: Boolean(price.active) && Boolean(price.recurring),
      active: price.active,
      recurring: Boolean(price.recurring),
      currency: price.currency,
      amount: price.unit_amount,
      interval: price.recurring?.interval ?? undefined,
    };
  } catch (err: unknown) {
    return {
      configuredId: id,
      ok: false,
      error: err instanceof Error ? err.message : "Failed to retrieve price",
    };
  }
}

export async function GET(): Promise<Response> {
  const isAdmin = await isAnyAdmin();
  if (!isAdmin) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const secret = process.env.STRIPE_SECRET_KEY ?? "";
  const mode: HealthResponse["mode"] = secret.startsWith("sk_test_")
    ? "test"
    : secret.startsWith("sk_live_")
      ? "live"
      : "unknown";

  const configured: HealthResponse["configured"] = {
    secretKey: Boolean(process.env.STRIPE_SECRET_KEY),
    publishableKey: Boolean(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY),
    webhookSecret: Boolean(process.env.STRIPE_WEBHOOK_SECRET),
    standardPriceId: Boolean(process.env.STRIPE_STANDARD_PRICE_ID),
    proPriceId: Boolean(process.env.STRIPE_PRO_PRICE_ID),
  };

  // If the secret isn't even set, short-circuit before hitting the API.
  if (!configured.secretKey) {
    const body: HealthResponse = {
      configured,
      mode,
      account: { id: null, ok: false, error: "STRIPE_SECRET_KEY not set" },
      prices: {
        standard: { configuredId: PLAN_PRICE_IDS.standard, ok: false, error: "Skipped" },
        pro: { configuredId: PLAN_PRICE_IDS.pro, ok: false, error: "Skipped" },
      },
      ready: false,
    };
    return Response.json(body, { status: 200 });
  }

  let accountId: string | null = null;
  let accountOk = false;
  let accountErr: string | undefined;
  try {
    // `stripe.balance.retrieve()` requires a valid secret key but no ID — perfect probe.
    await stripe.balance.retrieve();
    accountOk = true;
    // Also try to resolve the account id (purely informational; failures don't fail the probe).
    try {
      const acct = await stripe.accounts.retrieve("account" as unknown as string);
      accountId = acct.id;
    } catch {
      accountId = null;
    }
  } catch (err: unknown) {
    accountErr = err instanceof Error ? err.message : "Failed to authenticate with Stripe";
  }

  const [standard, pro] = await Promise.all([
    checkPrice(PLAN_PRICE_IDS.standard),
    checkPrice(PLAN_PRICE_IDS.pro),
  ]);

  const ready =
    configured.secretKey &&
    configured.webhookSecret &&
    configured.standardPriceId &&
    configured.proPriceId &&
    accountOk &&
    standard.ok &&
    pro.ok;

  const body: HealthResponse = {
    configured,
    mode,
    account: { id: accountId, ok: accountOk, error: accountErr },
    prices: { standard, pro },
    ready,
  };
  return Response.json(body, { status: 200 });
}
