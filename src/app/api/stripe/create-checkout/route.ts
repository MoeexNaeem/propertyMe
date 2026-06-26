/**
 * POST /api/stripe/create-checkout
 * Auth: agent only
 * Body: { plan: "standard" | "pro" }
 * Returns: { url: string } — Stripe Checkout redirect URL
 */

import { connectDB } from "@/lib/db";
import { getAuthUser } from "@/lib/getAuthUser";
import User from "@/lib/models/User";
import stripe, { PLAN_PRICE_IDS } from "@/lib/stripe";
import type { IUserDocument } from "@/lib/models/User";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request): Promise<Response> {
  try {
    if (!process.env.STRIPE_SECRET_KEY) {
      return Response.json(
        { error: "Stripe is not configured. Add STRIPE_SECRET_KEY to .env.local." },
        { status: 503 }
      );
    }

    const user = await getAuthUser();

    if (!user || user.role !== "agent") {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = (await req.json()) as { plan?: string };
    const { plan } = body;

    if (!plan || !["standard", "pro"].includes(plan)) {
      return Response.json(
        { error: "Invalid plan. Must be 'standard' or 'pro'." },
        { status: 400 }
      );
    }

    const priceId = PLAN_PRICE_IDS[plan];
    if (!priceId) {
      return Response.json(
        { error: `Price ID for plan '${plan}' is not configured.` },
        { status: 500 }
      );
    }

    await connectDB();
    const agent = (await User.findById(user._id).select(
      "stripeCustomerId email name"
    )) as IUserDocument | null;

    if (!agent) {
      return Response.json({ error: "Agent not found" }, { status: 404 });
    }

    let customerId = agent.stripeCustomerId;
    if (!customerId) {
      const customer = await stripe.customers.create({
        email: agent.email,
        name: agent.name,
        metadata: { agentId: String(agent._id) },
      });
      customerId = customer.id;
      await User.findByIdAndUpdate(agent._id, {
        stripeCustomerId: customerId,
      });
    }

    const appUrl =
      process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:8080";

    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      customer: customerId,
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: `${appUrl}/agent/billing?success=true&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${appUrl}/agent/billing?canceled=true`,
      allow_promotion_codes: true,
      billing_address_collection: "auto",
      metadata: { agentId: String(agent._id), plan },
      subscription_data: {
        metadata: { agentId: String(agent._id), plan },
      },
    });

    return Response.json({ url: session.url }, { status: 200 });
  } catch (err: unknown) {
    console.error("Stripe checkout error:", err);
    return Response.json({ error: "Failed to create checkout session" }, { status: 500 });
  }
}
