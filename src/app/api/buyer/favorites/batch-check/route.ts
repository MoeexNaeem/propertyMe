import { connectDB } from "@/lib/db";
import Favorite from "@/lib/models/Favorite";
import { getAuthUser } from "@/lib/getAuthUser";
import { canUseFavoritesAndSavedSearches } from "@/lib/auth/endUser";
import { getClientIP, rateLimitCheck, createRateLimitResponse } from "@/lib/rateLimiter";

interface BatchCheckBody {
  readonly propertyIds?: string[];
}

/**
 * POST /api/buyer/favorites/batch-check
 * Given a list of propertyIds, returns a map of favorite status for the current buyer.
 */
export async function POST(req: Request): Promise<Response> {
  try {
    const clientIP = getClientIP(req);
    const limitInfo = rateLimitCheck(clientIP, {
      maxRequests: 20,
      windowMs: 60 * 1000,
      keyPrefix: "buyer_favorites_batch_check",
    });

    if (!limitInfo.allowed) {
      return createRateLimitResponse(limitInfo);
    }

    const user = await getAuthUser();
    if (!user || !canUseFavoritesAndSavedSearches(user)) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { propertyIds }: BatchCheckBody = await req.json();
    if (!propertyIds || !Array.isArray(propertyIds) || propertyIds.length === 0) {
      return Response.json(
        { error: "propertyIds array is required" },
        { status: 400 }
      );
    }

    const uniqueIds = Array.from(
      new Set(propertyIds.filter((id) => typeof id === "string" && id.trim().length > 0))
    );

    if (uniqueIds.length === 0) {
      return Response.json(
        { error: "propertyIds must contain at least one valid id" },
        { status: 400 }
      );
    }

    await connectDB();

    const favorites = await Favorite.find({
      buyerId: user._id,
      propertyId: { $in: uniqueIds },
    } as any).select("propertyId").lean();

    const favoritedSet = new Set<string>(favorites.map((f) => String((f as any).propertyId)));

    const result: Record<string, boolean> = {};
    for (const id of uniqueIds) {
      result[id] = favoritedSet.has(id);
    }

    return Response.json({ favorites: result });
  } catch (err: unknown) {
    console.error("Batch check favorites error:", err);
    return Response.json(
      { error: "Failed to batch check favorites" },
      { status: 500 }
    );
  }
}

