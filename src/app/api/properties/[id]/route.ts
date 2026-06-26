import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { getAuthUser } from "@/lib/getAuthUser";
import { resolveSchoolsForProperty } from "@/lib/locationIntel/enrichPropertyLocationIntel";
import Property from "@/lib/models/Property";
import PropertyShareLink from "@/lib/models/PropertyShareLink";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }): Promise<Response> {
  try {
    await connectDB();
    const user = await getAuthUser(req);

    const shareToken = new URL(req.url).searchParams.get("t");
    const shareLink = shareToken
      ? await PropertyShareLink.findOne({
          token: shareToken,
          expiresAt: { $gt: new Date() },
          revokedAt: { $exists: false },
        })
      : null;
    const hideAgent = shareLink?.hideListingAgent ?? false;

    const { id } = await params;
    const property = await Property.findById(id)
      .populate({
        path: "agentId",
        select: "name email phone avatar role",
      })
      .lean();

    if (!property) {
      return NextResponse.json(
        { success: false, error: "Property not found" },
        { status: 404 }
      );
    }

    Property.findByIdAndUpdate(id, { $inc: { viewCount: 1 } }).catch(() => {});

    const schoolBackfill = await resolveSchoolsForProperty(property as {
      geo?: { lat: number; lng: number };
      postalCode?: string;
      houseNumber?: string;
      streetName?: string;
      location?: string;
      schoolsWithin1km?: unknown[];
      schoolsWithin2km?: unknown[];
    });
    if (schoolBackfill) {
      Property.findByIdAndUpdate(id, { $set: schoolBackfill }).catch(() => {});
    }

    const populatedAgent = (property as any).agentId;
    const responseProperty = {
      ...(property as any),
      ...(schoolBackfill ?? {}),
      listingAgentHidden: hideAgent,
      ...(hideAgent ? {} : { agentId: populatedAgent }),
    };

    if (user?.role !== "agent") {
      delete responseProperty.openToCobroke;
      delete responseProperty.cobrokeHideListingAgent;
    }

    return NextResponse.json({
      success: true,
      property: responseProperty,
    });
  } catch (error: unknown) {
    console.error("Property details error:", error);

    return NextResponse.json(
      { success: false, error: "Failed to fetch property" },
      { status: 500 }
    );
  }
}