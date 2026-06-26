/**
 * GET /api/stripe/session-status?session_id=cs_...
 *
 * Auth: agent only. Looks up the Checkout Session directly from Stripe so the
 * /agent/billing success page can display an authoritative result even if the
 * webhook hasn't landed yet. As a side-effect we mirror the resulting plan +
 * status onto the User document so the UI matches reality the moment the user
 * returns from Stripe.
 *
 * Returns:
 *   { ok: true, paid: boolean, plan: "standard" | "pro" | null,
 *     subscriptionStatus: string, currentPeriodEnd: string | null,
 *     cancelAtPeriodEnd: boolean }
 */

import { connectDB } from "@/lib/db";
import { getAuthUser } from "@/lib/getAuthUser";
import User from "@/lib/models/User";
import stripe, { PLAN_PRICE_IDS } from "@/lib/stripe";
import type Stripe from "stripe";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type AppPlan = "standard" | "pro";

function planFromPriceId(priceId: string | undefined): AppPlan | null {
  if (!priceId) return null;
  if (priceId === PLAN_PRICE_IDS.pro) return "pro";
  if (priceId === PLAN_PRICE_IDS.standard) return "standard";
  return null;
}

function periodEndFromSubscription(sub: Stripe.Subscription): Date | undefined {
  const itemEnd = sub.items.data[0]?.current_period_end;
  if (typeof itemEnd === "number") return new Date(itemEnd * 1000);
  const subAny = sub as unknown as { current_period_end?: number };
  if (typeof subAny.current_period_end === "number") {
    return new Date(subAny.current_period_end * 1000);
  }
  return undefined;
}

export async function GET(req: Request): Promise<Response> {
  try {
    const user = await getAuthUser();
    if (!user || user.role !== "agent") {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const sessionId = searchParams.get("session_id");
    if (!sessionId) {
      return Response.json(
        { error: "Missing session_id query parameter" },
        { status: 400 }
      );
    }

    const session = await stripe.checkout.sessions.retrieve(sessionId, {
      expand: ["subscription"],
    });

    // Make sure this session actually belongs to the calling agent.
    const sessionAgentId = session.metadata?.agentId;
    if (sessionAgentId && sessionAgentId !== String(user._id)) {
      return Response.json({ error: "Session does not belong to this agent" }, { status: 403 });
    }

    // Subscription checkouts can report `no_payment_required` (e.g. trial / $0); treat like paid for sync.
    const paid =
      session.payment_status === "paid" ||
      session.payment_status === "no_payment_required";

    let plan: AppPlan | null = null;
    let subscriptionStatus = "inactive";
    let currentPeriodEnd: Date | undefined;
    let cancelAtPeriodEnd = false;
    let stripeSubscriptionId: string | undefined;

    if (session.subscription) {
      const sub =
        typeof session.subscription === "string"
          ? await stripe.subscriptions.retrieve(session.subscription)
          : (session.subscription as Stripe.Subscription);

      stripeSubscriptionId = sub.id;
      plan =
        planFromPriceId(sub.items.data[0]?.price?.id) ??
        ((session.metadata?.plan as AppPlan | undefined) ?? null);
      subscriptionStatus = sub.status;
      currentPeriodEnd = periodEndFromSubscription(sub);
      cancelAtPeriodEnd = Boolean(sub.cancel_at_period_end);
    }

    const stripeCustomerIdFromSession =
      typeof session.customer === "string"
        ? session.customer
        : session.customer?.id;

    // If paid and we have a plan, mirror state onto the user document so /agent/billing
    // shows the right thing immediately (idempotent — webhook converging later is fine).
    if (paid && plan) {
      await connectDB();
      await User.findByIdAndUpdate(user._id, {
        plan,
        subscriptionStatus: "active",
        ...(stripeCustomerIdFromSession
          ? { stripeCustomerId: stripeCustomerIdFromSession }
          : {}),
        ...(stripeSubscriptionId ? { stripeSubscriptionId } : {}),
        ...(currentPeriodEnd ? { currentPeriodEnd } : {}),
        cancelAtPeriodEnd,
      });
    }

    return Response.json(
      {
        ok: true,
        paid,
        plan,
        subscriptionStatus,
        currentPeriodEnd: currentPeriodEnd ? currentPeriodEnd.toISOString() : null,
        cancelAtPeriodEnd,
      },
      { status: 200 }
    );
  } catch (err: unknown) {
    console.error("[stripe] session-status error:", err);
    const message = err instanceof Error ? err.message : "Failed to look up session";
    return Response.json({ error: message }, { status: 500 });
  }
}
