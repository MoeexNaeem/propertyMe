/**
 * POST /api/webhooks/stripe
 *
 * Public endpoint — security comes from Stripe's signature verification, not auth cookies.
 *
 * Handled events:
 *   checkout.session.completed         → activate paid plan after first checkout
 *   customer.subscription.created      → safety net if checkout.session.completed is missed
 *   customer.subscription.updated      → plan change, status change, cancel-at-period-end toggle
 *   customer.subscription.deleted      → revert to starter
 *   invoice.payment_succeeded          → renewal: bump currentPeriodEnd
 *   invoice.payment_failed             → mark past_due
 *
 * Idempotency: every event id is recorded in `stripeEvents` (unique index). Re-deliveries
 * are skipped with a 200 so Stripe stops retrying.
 *
 * IMPORTANT: This route MUST read the raw body (req.text()) — req.json() would corrupt
 * the bytes used for HMAC signature verification.
 */

import { connectDB } from "@/lib/db";
import User from "@/lib/models/User";
import StripeEvent from "@/lib/models/StripeEvent";
import stripe, { PLAN_PRICE_IDS } from "@/lib/stripe";
import type Stripe from "stripe";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type AppPlan = "starter" | "standard" | "pro";
type AppSubStatus = "active" | "inactive" | "past_due" | "canceled" | "trialing";

const STRIPE_TO_APP_STATUS: Record<string, AppSubStatus> = {
  active: "active",
  past_due: "past_due",
  canceled: "canceled",
  trialing: "trialing",
  unpaid: "past_due",
  incomplete: "inactive",
  incomplete_expired: "canceled",
  paused: "inactive",
};

function planFromPriceId(priceId: string | undefined | null, fallback: AppPlan): AppPlan {
  if (!priceId) return fallback;
  if (priceId === PLAN_PRICE_IDS.pro) return "pro";
  if (priceId === PLAN_PRICE_IDS.standard) return "standard";
  return fallback;
}

function periodEndFromSubscription(sub: Stripe.Subscription): Date | undefined {
  // In recent Stripe API versions current_period_end lives on the subscription item.
  const itemEnd = sub.items.data[0]?.current_period_end;
  if (typeof itemEnd === "number") return new Date(itemEnd * 1000);
  // Older payloads may still carry it on the top-level subscription.
  const subAny = sub as unknown as { current_period_end?: number };
  if (typeof subAny.current_period_end === "number") {
    return new Date(subAny.current_period_end * 1000);
  }
  return undefined;
}

async function applySubscription(
  customerId: string,
  sub: Stripe.Subscription
): Promise<void> {
  const agent = await User.findOne({ stripeCustomerId: customerId });
  if (!agent) return;

  const priceId = sub.items.data[0]?.price?.id;
  const plan = planFromPriceId(priceId, (agent.plan as AppPlan | undefined) ?? "starter");
  const subscriptionStatus = STRIPE_TO_APP_STATUS[sub.status] ?? "inactive";
  const periodEnd = periodEndFromSubscription(sub);

  await User.findByIdAndUpdate(agent._id, {
    plan,
    subscriptionStatus,
    stripeSubscriptionId: sub.id,
    cancelAtPeriodEnd: Boolean(sub.cancel_at_period_end),
    ...(periodEnd ? { currentPeriodEnd: periodEnd } : {}),
  });
}

export async function POST(req: Request): Promise<Response> {
  const sig = req.headers.get("stripe-signature");
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET?.trim();

  if (!sig) {
    return Response.json(
      { error: "Missing Stripe-Signature header" },
      { status: 400 }
    );
  }

  if (!webhookSecret) {
    console.error(
      "[stripe] Webhook rejected: STRIPE_WEBHOOK_SECRET is not set. For local dev, run `stripe listen --forward-to http://localhost:PORT/api/webhooks/stripe` and paste the printed whsec_ value into .env, then restart Next.js."
    );
    return Response.json(
      {
        error:
          "STRIPE_WEBHOOK_SECRET is not configured. Add the signing secret from `stripe listen` (local) or your Dashboard webhook (production).",
      },
      { status: 503 }
    );
  }

  let event: Stripe.Event;
  try {
    const body = await req.text();
    event = stripe.webhooks.constructEvent(body, sig, webhookSecret);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Webhook signature verification failed";
    console.error("Webhook signature error:", message);
    console.error(
      "[stripe] If signature verification failed, STRIPE_WEBHOOK_SECRET must match the *current* `stripe listen` output (a new whsec_ each run). Restart the dev server after updating .env."
    );
    return Response.json({ error: message }, { status: 400 });
  }

  try {
    await connectDB();

    // ---- Idempotency guard ----
    try {
      await StripeEvent.create({
        eventId: event.id,
        type: event.type,
        livemode: event.livemode,
      });
    } catch (insertErr: unknown) {
      const code = (insertErr as { code?: number } | null)?.code;
      if (code === 11000) {
        // Already seen — return 200 so Stripe stops retrying.
        return Response.json({ received: true, duplicate: true }, { status: 200 });
      }
      throw insertErr;
    }

    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        const agentId = session.metadata?.agentId;
        const metadataPlan = session.metadata?.plan as AppPlan | undefined;

        if (!agentId) break;

        let stripeSubscriptionId: string | undefined;
        let currentPeriodEnd: Date | undefined;
        let cancelAtPeriodEnd = false;
        let plan: AppPlan = metadataPlan ?? "standard";

        if (session.subscription) {
          const subId =
            typeof session.subscription === "string"
              ? session.subscription
              : session.subscription.id;
          stripeSubscriptionId = subId;
          const sub = await stripe.subscriptions.retrieve(subId);
          currentPeriodEnd = periodEndFromSubscription(sub);
          cancelAtPeriodEnd = Boolean(sub.cancel_at_period_end);
          plan = planFromPriceId(sub.items.data[0]?.price?.id, plan);
        }

        const stripeCustomerId =
          typeof session.customer === "string"
            ? session.customer
            : session.customer?.id;

        await User.findByIdAndUpdate(agentId, {
          plan,
          subscriptionStatus: "active",
          stripeSubscriptionId,
          cancelAtPeriodEnd,
          ...(stripeCustomerId ? { stripeCustomerId } : {}),
          ...(currentPeriodEnd ? { currentPeriodEnd } : {}),
        });
        console.log(`[stripe] checkout.session.completed → agent=${agentId} plan=${plan}`);
        break;
      }

      case "customer.subscription.created":
      case "customer.subscription.updated": {
        const sub = event.data.object as Stripe.Subscription;
        const customerId =
          typeof sub.customer === "string" ? sub.customer : sub.customer.id;
        await applySubscription(customerId, sub);
        break;
      }

      case "customer.subscription.deleted": {
        const sub = event.data.object as Stripe.Subscription;
        const customerId =
          typeof sub.customer === "string" ? sub.customer : sub.customer.id;
        await User.findOneAndUpdate(
          { stripeCustomerId: customerId },
          {
            plan: "starter",
            subscriptionStatus: "canceled",
            stripeSubscriptionId: null,
            currentPeriodEnd: null,
            cancelAtPeriodEnd: false,
          }
        );
        break;
      }

      case "invoice.payment_succeeded": {
        const invoice = event.data.object as Stripe.Invoice;
        const customerId =
          typeof invoice.customer === "string"
            ? invoice.customer
            : invoice.customer?.id;
        if (!customerId) break;

        // Pull subscription id from the parent on modern API versions; fall back to legacy field.
        const invoiceAny = invoice as unknown as {
          parent?: { subscription_details?: { subscription?: string | { id: string } } };
          subscription?: string | { id: string };
        };
        const subRef =
          invoiceAny.parent?.subscription_details?.subscription ??
          invoiceAny.subscription;

        if (subRef) {
          const subId = typeof subRef === "string" ? subRef : subRef.id;
          const sub = await stripe.subscriptions.retrieve(subId);
          await applySubscription(customerId, sub);
        } else {
          // No subscription on the invoice — at minimum mark active.
          await User.findOneAndUpdate(
            { stripeCustomerId: customerId },
            { subscriptionStatus: "active" }
          );
        }
        break;
      }

      case "invoice.payment_failed": {
        const invoice = event.data.object as Stripe.Invoice;
        const customerId =
          typeof invoice.customer === "string"
            ? invoice.customer
            : invoice.customer?.id;
        if (!customerId) break;
        await User.findOneAndUpdate(
          { stripeCustomerId: customerId },
          { subscriptionStatus: "past_due" }
        );
        break;
      }

      default:
        // Unhandled events are intentionally ignored.
        break;
    }

    return Response.json({ received: true }, { status: 200 });
  } catch (err: unknown) {
    console.error("Webhook handler error:", err);
    return Response.json({ error: "Webhook processing failed" }, { status: 500 });
  }
}
