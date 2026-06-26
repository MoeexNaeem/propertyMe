import { connectDB } from "@/lib/db";
import Favorite from "@/lib/models/Favorite";
import { getAuthUser } from "@/lib/getAuthUser";
import { canUseFavoritesAndSavedSearches } from "@/lib/auth/endUser";
import { getClientIP, rateLimitCheck, createRateLimitResponse } from "@/lib/rateLimiter";

/**
 * GET /api/buyer/favorites/[id]
 * Check if a property is favorited by the current user (id = propertyId)
 */
export async function GET(req: Request, { params: paramsPromise }: { params: Promise<{ id: string }> }): Promise<Response> {
  try {
    const clientIP = getClientIP(req);
    const limitInfo = rateLimitCheck(clientIP, {
      maxRequests: 30,
      windowMs: 60 * 1000,
      keyPrefix: "buyer_favorites_check",
    });

    if (!limitInfo.allowed) {
      return createRateLimitResponse(limitInfo);
    }

    const user = await getAuthUser();
    if (!user || !canUseFavoritesAndSavedSearches(user)) {
      return Response.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const params = await paramsPromise;
    const { id } = params; // id is propertyId

    if (!id) {
      return Response.json(
        { error: "Property ID is required" },
        { status: 400 }
      );
    }

    await connectDB();

    // Check if property is favorited
    // TYPE FIX: Use type assertion for mongoose query filter with buyerId
    const favorite = await Favorite.findOne({
      buyerId: user._id,
      propertyId: id,
    } as any);

    if (favorite) {
      return Response.json(
        { isFavorited: true, favorite },
        { status: 200 }
      );
    } else {
      return Response.json(
        { isFavorited: false },
        { status: 404 }
      );
    }
  } catch (err: unknown) {
    console.error("Check favorite error:", err);
    return Response.json(
      { error: "Failed to check favorite status" },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/buyer/favorites/[id]
 * Remove a favorite property by propertyId (with ownership verification)
 */
/**
 * DELETE /api/buyer/favorites/[id]
 * Remove a favorite property by propertyId (with ownership verification)
 */
export async function DELETE(req: Request, { params: paramsPromise }: { params: Promise<{ id: string }> }): Promise<Response> {
  try {
    // Rate limiting: 10 delete attempts per minute per IP
    const clientIP = getClientIP(req);
    const limitInfo = rateLimitCheck(clientIP, {
      maxRequests: 10,
      windowMs: 60 * 1000,
      keyPrefix: "buyer_favorites_delete",
    });

    if (!limitInfo.allowed) {
      return createRateLimitResponse(limitInfo);
    }

    const user = await getAuthUser();
    if (!user || !canUseFavoritesAndSavedSearches(user)) {
      return Response.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const params = await paramsPromise;
    const { id } = params; // id is propertyId

    // Validate property ID format
    if (!id || typeof id !== "string" || id.trim().length === 0) {
      return Response.json(
        { error: "Valid property ID is required" },
        { status: 400 }
      );
    }

    await connectDB();

    // Verify ownership and delete (critical: check buyerId matches current user)
    // TYPE FIX: Use type assertion for mongoose query filter with buyerId
    const favorite = await Favorite.findOneAndDelete({
      buyerId: user._id,
      propertyId: id,
    } as any);

    if (!favorite) {
      return Response.json(
        { error: "Favorite not found" },
        { status: 404 }
      );
    }

    return Response.json(
      { message: "Removed from favorites" },
      { status: 200 }
    );
  } catch (err: unknown) {
    console.error("Delete favorite error:", err);
    return Response.json(
      { error: "Failed to remove favorite" },
      { status: 500 }
    );
  }
}