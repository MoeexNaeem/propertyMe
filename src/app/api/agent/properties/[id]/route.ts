import { connectDB } from "@/lib/db";
import Property, {
  PropertyCondition,
  PropertyFacing,
  PropertyTenure,
} from "@/lib/models/Property";
import { getAuthUser } from "@/lib/getAuthUser";
import { enrichPropertyLocationIntel } from "@/lib/locationIntel/enrichPropertyLocationIntel";
import { getPropertyTypeCategory } from "@/lib/validation";
import { normalizeCobrokeFields } from "@/lib/normalizeCobrokeFields";
import mongoose from "mongoose";

interface PropertyUpdateBody {
  propertyTitle?: string;
  price?: number | string;
  bedrooms?: number;
  bathrooms?: number;
  landSize?: number | string;
  propertyType?: string;
  condition?: string;
  tenure?: string;
  facing?: string;
  nearMrt?: string;
  district?: string;
  location?: string;
  houseNumber?: string;
  streetName?: string;
  postalCode?: string;
  amenities?: string[];
  images?: unknown[];
  openToCobroke?: boolean;
  cobrokeHideListingAgent?: boolean;
  description?: string;
  [key: string]: unknown;
}

type SanitizedPropertyData = Partial<PropertyUpdateBody>;
const VALID_CONDITIONS = new Set(Object.values(PropertyCondition));
const VALID_TENURES = new Set(Object.values(PropertyTenure));
const VALID_FACINGS = new Set(Object.values(PropertyFacing));

function sanitizePropertyInput(body: PropertyUpdateBody): SanitizedPropertyData {
  const allowedFields = [
    "propertyTitle",
    "price",
    "bedrooms",
    "bathrooms",
    "landSize",
    "propertyType",
    "condition",
    "tenure",
    "facing",
    "nearMrt",
    "district",
    "location",
    "houseNumber",
    "streetName",
    "postalCode",
    "unitNumber",
    "amenities",
    "images",
    "openToCobroke",
    "cobrokeHideListingAgent",
    "description",
  ];

  const sanitized: SanitizedPropertyData = {};

  for (const field of allowedFields) {
    const key = field as keyof PropertyUpdateBody;
    if (body[key] !== undefined) {
      (sanitized as Record<string, unknown>)[field] = body[key];
    }
  }

  return sanitized;
}

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }): Promise<Response> {
  try {
    await connectDB();

    const user = await getAuthUser();

    if (!user || user.role !== "agent") {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return Response.json({ error: "Invalid property ID" }, { status: 400 });
    }

    // TYPE FIX: Convert id string to ObjectId and use type assertion for query
    const property = await Property.findOne({
      _id: new mongoose.Types.ObjectId(id),
      agentId: user._id,
    } as any);

    if (!property) {
      return Response.json({ error: "Property not found" }, { status: 404 });
    }

    return Response.json(property);
  } catch (err: unknown) {
    console.error("Fetch property error:", err);
    return Response.json(
      { error: "Failed to fetch property" },
      { status: 500 },
    );
  }
}

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }): Promise<Response> {
  try {
    await connectDB();

    const user = await getAuthUser();

    if (!user || user.role !== "agent") {
      return Response.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return Response.json(
        { error: "Invalid property ID" },
        { status: 400 }
      );
    }

    const body: PropertyUpdateBody = await req.json();
    const sanitizedData = normalizeCobrokeFields(sanitizePropertyInput(body));

    const conditionValue = sanitizedData.condition;
    if (typeof conditionValue === "string") {
      if (!conditionValue.trim()) {
        return Response.json(
          { error: "Condition is required" },
          { status: 400 }
        );
      }
      if (!VALID_CONDITIONS.has(conditionValue as PropertyCondition)) {
        return Response.json(
          { error: "Invalid condition value" },
          { status: 400 }
        );
      }
    }

    const tenureValue = sanitizedData.tenure;
    if (typeof tenureValue === "string") {
      if (!tenureValue.trim()) {
        return Response.json(
          { error: "Tenure is required" },
          { status: 400 }
        );
      }
      if (!VALID_TENURES.has(tenureValue as PropertyTenure)) {
        return Response.json(
          { error: "Invalid tenure value" },
          { status: 400 }
        );
      }
    }

    const facingValue = sanitizedData.facing;
    if (typeof facingValue === "string") {
      if (!facingValue.trim()) {
        return Response.json(
          { error: "Facing is required" },
          { status: 400 }
        );
      }
      if (!VALID_FACINGS.has(facingValue as PropertyFacing)) {
        return Response.json(
          { error: "Invalid facing value" },
          { status: 400 }
        );
      }
    }

    const propertyType =
      typeof sanitizedData.propertyType === "string"
        ? sanitizedData.propertyType
        : "";
    const unitNumber =
      typeof sanitizedData.unitNumber === "string" ? sanitizedData.unitNumber : "";
    const category = getPropertyTypeCategory(propertyType);
    if ((category === "condo" || category === "hdb") && !unitNumber.trim()) {
      return Response.json(
        { error: "Unit number is required for Condo and HDB properties" },
        { status: 400 }
      );
    }

    // TYPE FIX: Ensure agentId is properly cast to ObjectId for mongoose query
    const userId = user._id instanceof mongoose.Types.ObjectId 
      ? user._id 
      : new mongoose.Types.ObjectId(user._id.toString());
    
    const property = await Property.findOneAndUpdate(
      { _id: new mongoose.Types.ObjectId(id), agentId: userId } as any,
      sanitizedData,
      { new: true }
    );

    if (!property) {
      return Response.json(
        { error: "Property not found" },
        { status: 404 }
      );
    }

    let persisted = property;
    try {
      const intel = await enrichPropertyLocationIntel({
        postalCode: property.postalCode,
        houseNumber: property.houseNumber,
        streetName: property.streetName,
      });
      const afterIntel = await Property.findOneAndUpdate(
        { _id: property._id, agentId: userId } as any,
        { $set: intel as unknown as Record<string, unknown> },
        { new: true }
      );
      if (afterIntel) persisted = afterIntel;
    } catch (intelErr) {
      console.error("Location intel (update):", intelErr);
    }

    return Response.json(persisted);
  } catch (err: unknown) {
    console.error("Update property error:", err);
    return Response.json(
      { error: "Failed to update property" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }): Promise<Response> {
  try {
    await connectDB();

    const user = await getAuthUser();

    if (!user || user.role !== "agent") {
      return Response.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { id } = await params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return Response.json(
        { error: "Invalid property ID" },
        { status: 400 }
      );
    }

    // TYPE FIX: Ensure both IDs are properly converted to ObjectId for mongoose delete
    const userId = user._id instanceof mongoose.Types.ObjectId 
      ? user._id 
      : new mongoose.Types.ObjectId(user._id.toString());
    
    const result = await Property.deleteOne({
      _id: new mongoose.Types.ObjectId(id),
      agentId: userId,
    } as any);

    if (result.deletedCount === 0) {
      return Response.json(
        { error: "Property not found" },
        { status: 404 }
      );
    }

    return Response.json({ message: "Property deleted" });
  } catch (err: unknown) {
    console.error("Delete property error:", err);
    return Response.json(
      { error: "Failed to delete property" },
      { status: 500 }
    );
  }
}
