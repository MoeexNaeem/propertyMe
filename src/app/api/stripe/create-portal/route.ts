/**
 * POST /api/stripe/create-portal
 * Auth: agent only
 * Returns: { url: string } — Stripe Customer Portal redirect URL
 */

import { connectDB } from "@/lib/db";
import { getAuthUser } from "@/lib/getAuthUser";
import User from "@/lib/models/User";
import stripe from "@/lib/stripe";
import type { IUserDocument } from "@/lib/models/User";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(_req: Request): Promise<Response> {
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

    await connectDB();
    const agent = (await User.findById(user._id).select(
      "stripeCustomerId"
    )) as IUserDocument | null;

    if (!agent?.stripeCustomerId) {
      return Response.json(
        { error: "No active subscription found. Please subscribe to a plan first." },
        { status: 400 }
      );
    }

    const appUrl =
      process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:8080";

    const session = await stripe.billingPortal.sessions.create({
      customer: agent.stripeCustomerId,
      return_url: `${appUrl}/agent/billing`,
    });

    return Response.json({ url: session.url }, { status: 200 });
  } catch (err: unknown) {
    console.error("Stripe portal error:", err);
    return Response.json({ error: "Failed to create billing portal session" }, { status: 500 });
  }
}
