// src/app/api/buyer/favorites/check/route.js - NEW FILE

import { connectDB } from "@/lib/db";
import Favorite from "@/lib/models/Favorite";
import { getAuthUser } from "@/lib/getAuthUser";

interface FavoriteCheckBody {
  readonly propertyId?: string;
}

export async function POST(req: Request): Promise<Response> {
  try {
    const user = await getAuthUser();
    if (!user || user.role !== "buyer") {
      return Response.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { propertyId }: FavoriteCheckBody = await req.json();
    if (!propertyId) {
      return Response.json(
        { error: "Property ID is required" },
        { status: 400 }
      );
    }

    await connectDB();

    // TYPE FIX: Use type assertion for mongoose query filter with buyerId
    const favorite = await Favorite.findOne({
      buyerId: user._id,
      propertyId,
    } as any);

    return Response.json({
      isFavorited: !!favorite,
    });
  } catch (err: unknown) {
    console.error("Check favorite error:", err);
    return Response.json(
      { error: "Failed to check favorite status" },
      { status: 500 }
    );
  }
}
