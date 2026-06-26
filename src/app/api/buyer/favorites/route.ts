import { connectDB } from "@/lib/db";
import Favorite from "@/lib/models/Favorite";
import Property from "@/lib/models/Property";
import { getAuthUser } from "@/lib/getAuthUser";
import { canUseFavoritesAndSavedSearches } from "@/lib/auth/endUser";
import { getClientIP, rateLimitCheck, createRateLimitResponse } from "@/lib/rateLimiter";

interface FavoritesPostBody {
  readonly propertyId?: string;
}

function isMongoDuplicateKeyError(err: unknown): err is { code: number } {
  return typeof err === "object" && err !== null && "code" in err && (err as { code?: unknown }).code === 11000;
}

// GET - Fetch buyer's favorites with pagination
export async function GET(req: Request): Promise<Response> {
  try {
    // Rate limiting: 30 requests per minute per IP (more lenient for GET)
    const clientIP = getClientIP(req);
    const limitInfo = rateLimitCheck(clientIP, {
      maxRequests: 30,
      windowMs: 60 * 1000,
      keyPrefix: "buyer_favorites_get",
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

    await connectDB();

    // Get pagination params and validate
    const { searchParams } = new URL(req.url);
    // TYPE FIX: Handle null return from searchParams.get()
    const pageStr = searchParams.get("page");
    const limitStr = searchParams.get("limit");
    let page = (pageStr ? parseInt(pageStr) : 0) || 1;
    let limit = (limitStr ? parseInt(limitStr) : 0) || 10;

    // Prevent excessive limits
    page = Math.max(1, page);
    limit = Math.min(Math.max(1, limit), 100); // Max 100 per page

    const skip = (page - 1) * limit;

    // Fetch favorites with full property data populated
    // TYPE FIX: Use type assertion for mongoose query filter
    const favorites = await Favorite.find({ buyerId: user._id } as any)
      .populate({
        path: "propertyId",
        select: "_id propertyTitle price bedrooms bathrooms landSize district images status agentId",
        model: "Property",
      })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    // Get total count for pagination
    // TYPE FIX: Use type assertion for mongoose countDocuments filter
    const total = await Favorite.countDocuments({ buyerId: user._id } as any);

    return Response.json({
      favorites,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (err: unknown) {
    console.error("Fetch favorites error:", err);
    return Response.json(
      { error: "Failed to fetch favorites" },
      { status: 500 }
    );
  }
}

// POST - Add property to favorites
export async function POST(req: Request): Promise<Response> {
  try {
    // Rate limiting: 10 add attempts per minute per IP
    const clientIP = getClientIP(req);
    const limitInfo = rateLimitCheck(clientIP, {
      maxRequests: 10,
      windowMs: 60 * 1000,
      keyPrefix: "buyer_favorites_post",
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

    const { propertyId }: FavoritesPostBody = await req.json();

    // Validate propertyId format and presence
    if (!propertyId || typeof propertyId !== "string" || propertyId.trim().length === 0) {
      return Response.json(
        { error: "Valid property ID is required" },
        { status: 400 }
      );
    }

    await connectDB();

    // Verify property exists
    const property = await Property.findById(propertyId);
    if (!property) {
      return Response.json(
        { error: "Property not found" },
        { status: 404 }
      );
    }

    // Enforce 10-favorite hard cap
    const count = await Favorite.countDocuments({ buyerId: user._id } as any);
    if (count >= 10) {
      return Response.json(
        { error: "You can save up to 10 properties. Remove one to add more.", limitReached: true },
        { status: 400 }
      );
    }

    // Check if already favorited
    // TYPE FIX: Use type assertion for mongoose findOne with buyerId
    const existing = await Favorite.findOne({
      buyerId: user._id,
      propertyId,
    } as any);

    if (existing) {
      return Response.json(
        { error: "Property already in favorites" },
        { status: 400 }
      );
    }

    // Create favorite with denormalized data (only needed fields)
    // TYPE FIX: Use type assertion for mongoose create() with ObjectId fields
    const mainImageUrl =
      Array.isArray((property as any).images) && (property as any).images.length > 0
        ? String((property as any).images[0])
        : "";

    const favorite = await Favorite.create({
      buyerId: user._id,
      propertyId,
      propertyTitle: property.propertyTitle || "Untitled",
      propertyType: property.propertyType || "",
      price: property.price || 0,
      bedrooms: property.bedrooms || 0,
      bathrooms: property.bathrooms || 0,
      mainImage: mainImageUrl ? { url: mainImageUrl, public_id: "" } : undefined,
    } as any);

    return Response.json(
      { message: "Added to favorites", favorite },
      { status: 201 }
    );
  } catch (err: unknown) {
    // Handle unique constraint error
    if (isMongoDuplicateKeyError(err)) {
      return Response.json(
        { error: "Property already in favorites" },
        { status: 400 }
      );
    }
    console.error("Add favorite error:", err);
    return Response.json(
      { error: "Failed to add favorite" },
      { status: 500 }
    );
  }
}
