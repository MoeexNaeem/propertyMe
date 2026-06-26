import { connectDB } from "@/lib/db";
import { getAuthUser } from "@/lib/getAuthUser";
import Property from "@/lib/models/Property";
import PropertyShareLink from "@/lib/models/PropertyShareLink";
import { getClientIP, rateLimitCheck, createRateLimitResponse } from "@/lib/rateLimiter";
import mongoose from "mongoose";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
): Promise<Response> {
  const clientIP = getClientIP(req);
  const limitInfo = rateLimitCheck(clientIP, {
    maxRequests: 10,
    windowMs: 15 * 60 * 1000,
    keyPrefix: "share_link",
  });
  if (!limitInfo.allowed) return createRateLimitResponse(limitInfo);

  const user = await getAuthUser(req);
  if (!user) return Response.json({ error: "Unauthorised" }, { status: 401 });
  if (user.role !== "agent") return Response.json({ error: "Forbidden" }, { status: 403 });

  await connectDB();
  const { id } = await params;
  const userId =
    user._id instanceof mongoose.Types.ObjectId
      ? user._id
      : new mongoose.Types.ObjectId(user._id.toString());
  const propertyId = new mongoose.Types.ObjectId(id);

  const property = await Property.findById(propertyId);
  if (!property) return Response.json({ error: "Property not found" }, { status: 404 });

  if (!property.openToCobroke) {
    return Response.json(
      { error: "Property is not open to co-broke" },
      { status: 400 }
    );
  }

  const listingAgentId = property.agentId?.toString();
  if (listingAgentId === userId.toString()) {
    return Response.json(
      {
        error:
          "Co-broke share links are for sharing another agent's listing. Use Share Property for your own listings.",
      },
      { status: 400 }
    );
  }

  let hideListingAgent = true;
  try {
    const body = (await req.json()) as { hideListingAgent?: boolean };
    if (typeof body.hideListingAgent === "boolean") {
      hideListingAgent = body.hideListingAgent;
    }
  } catch {
    // empty body — default hide on
  }

  const token = crypto.randomUUID();
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

  await PropertyShareLink.create({
    token,
    propertyId: property._id,
    createdByAgentId: user._id,
    hideListingAgent,
    expiresAt,
  });

  const shareUrl = `${process.env.NEXT_PUBLIC_APP_URL}/properties/${id}?t=${token}`;
  return Response.json({ shareUrl }, { status: 201 });
}
