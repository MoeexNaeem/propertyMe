import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import Property, {
  PropertyCondition,
  PropertyFacing,
  PropertyListingType,
  PropertyStatus,
  PropertyTenure,
  PropertyType,
} from "@/lib/models/Property";
import User, { type IUserDocument } from "@/lib/models/User";
import { getAuthUser } from "@/lib/getAuthUser";
import { enrichPropertyLocationIntel } from "@/lib/locationIntel/enrichPropertyLocationIntel";
import { getPropertyTypeCategory } from "@/lib/validation";
import { getPlanLimit } from "@/lib/planLimits";
import { matchAndAlert } from "@/lib/matchAndAlert";
import { normalizeCobrokeFields } from "@/lib/normalizeCobrokeFields";

interface PropertyImageInput {
  readonly url?: string;
  readonly public_id?: string;
}

interface PropertyRequestBody {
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
  unitNumber?: string;
  amenities?: string[];
  images?: PropertyImageInput[];
  openToCobroke?: boolean;
  cobrokeHideListingAgent?: boolean;
  listingType?: string;
  description?: string;
}

type SanitizedPropertyData = Omit<PropertyRequestBody, "price" | "images"> & {
  price?: number;
  images?: string[];
};
const VALID_CONDITIONS = new Set(Object.values(PropertyCondition));
const VALID_TENURES = new Set(Object.values(PropertyTenure));
const VALID_FACINGS = new Set(Object.values(PropertyFacing));
const VALID_PROPERTY_TYPES = new Set(Object.values(PropertyType));
const VALID_LISTING_TYPES = new Set(Object.values(PropertyListingType));

function shouldAutoApproveListings(): boolean {
  return process.env.AUTO_APPROVE_LISTINGS !== "false";
}

function blankToUndefined<T extends Record<string, unknown>>(data: T, keys: string[]): void {
  for (const key of keys) {
    const val = data[key];
    if (typeof val === "string" && val.trim() === "") {
      delete data[key];
    }
  }
}

/* -------------------------------
   Utility: sanitize property data
--------------------------------- */
function sanitizePropertyInput(body: PropertyRequestBody): SanitizedPropertyData {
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
    "listingType",
    "description",
  ];

  const sanitized: SanitizedPropertyData = {};

  for (const field of allowedFields) {
    const key = field as keyof PropertyRequestBody;
    if (body[key] !== undefined) {
      (sanitized as Record<string, unknown>)[field] = body[key];
    }
  }

  return sanitized;
}

/* -------------------------------
   POST: Create Property (Agent Protected)
--------------------------------- */
export async function POST(req: Request): Promise<Response> {
  try {
    await connectDB();

    const user = await getAuthUser();

    if (!user || user.role !== "agent") {
      return NextResponse.json(
        { success: false, error: "Unauthorized" },
        { status: 401 }
      );
    }

    // Plan limit enforcement — check agent's subscription tier
    const agentDoc = (await User.findById(user._id).select(
      "plan"
    )) as IUserDocument | null;
    const plan = agentDoc?.plan ?? "starter";
    const limit = await getPlanLimit(plan);

    if (Number.isFinite(limit)) {
      const agentObjId = new mongoose.Types.ObjectId(String(user._id));
      const existingCount = await Property.countDocuments({
        agentId: agentObjId,
        isDeleted: { $ne: true },
      } as unknown as Record<string, unknown>);
      if (existingCount >= limit) {
        return NextResponse.json(
          {
            error: `Your ${plan} plan allows a maximum of ${limit} listing${limit === 1 ? "" : "s"}. Upgrade your plan to add more.`,
            upgradeRequired: true,
          },
          { status: 403 }
        );
      }
    }

    const body: PropertyRequestBody = await req.json();
    const data = normalizeCobrokeFields(sanitizePropertyInput(body));

    /* Required fields */
    const requiredFields = [
      "propertyTitle",
      "price",
      "district",
      "streetName",
    ];

    // houseNumber is only collected (and only required) for landed properties.
    // Condo/HDB listings use a combined blkStreetName, mapped to streetName
    // on the client, and never populate houseNumber — so it must not be
    // required for those types, or every Condo/HDB submission fails.
    const propertyTypeCategory = getPropertyTypeCategory(data.propertyType ?? "");
    if (propertyTypeCategory === "landed") {
      requiredFields.push("houseNumber");
    }

    for (const field of requiredFields) {
      if (!(data as Record<string, unknown>)[field]) {
        return NextResponse.json(
          { success: false, error: `Missing required field: ${field}` },
          { status: 400 }
        );
      }
    }

    const requiredEnumFields: Array<{ key: "condition" | "tenure" | "facing"; label: string }> = [
      { key: "condition", label: "Condition" },
      { key: "tenure", label: "Tenure" },
      { key: "facing", label: "Facing" },
    ];

    for (const field of requiredEnumFields) {
      const value = data[field.key];
      if (typeof value !== "string" || value.trim() === "") {
        return NextResponse.json(
          { success: false, error: `${field.label} is required` },
          { status: 400 }
        );
      }
    }

    if (!VALID_CONDITIONS.has(data.condition as PropertyCondition)) {
      return NextResponse.json(
        { success: false, error: "Invalid condition value" },
        { status: 400 }
      );
    }
    if (!VALID_TENURES.has(data.tenure as PropertyTenure)) {
      return NextResponse.json(
        { success: false, error: "Invalid tenure value" },
        { status: 400 }
      );
    }
    if (!VALID_FACINGS.has(data.facing as PropertyFacing)) {
      return NextResponse.json(
        { success: false, error: "Invalid facing value" },
        { status: 400 }
      );
    }

    if (!data.propertyType || !VALID_PROPERTY_TYPES.has(data.propertyType as PropertyType)) {
      return NextResponse.json(
        { success: false, error: "Property type is required" },
        { status: 400 }
      );
    }

    const category = getPropertyTypeCategory(data.propertyType);
    if ((category === "condo" || category === "hdb") && !data.unitNumber?.trim()) {
      return Response.json(
        { error: "Unit number is required for Condo and HDB properties" },
        { status: 400 }
      );
    }

    blankToUndefined(data as Record<string, unknown>, [
      "nearMrt",
      "location",
      "postalCode",
      "unitNumber",
      "landSize",
    ]);

    /* Images validation */
    if (data.images) {
      if (!Array.isArray(data.images)) {
        return NextResponse.json(
          { success: false, error: "Images must be an array" },
          { status: 400 }
        );
      }

      data.images = (data.images as unknown[] )
        .map((img: unknown) => {
          if (typeof img === "string") return img.trim();
          if (img && typeof img === "object" && "url" in img) {
            return String((img as PropertyImageInput).url ?? "").trim();
          }
          return "";
        })
        .filter((url): url is string => url.length > 0);

      if (data.images.length > 10) {
        return NextResponse.json(
          { success: false, error: "Maximum 10 images allowed" },
          { status: 400 }
        );
      }
    } else {
      data.images = [];
    }

    /* Price validation */
    data.price = Number(data.price);
    if (isNaN(data.price) || data.price < 0) {
      return NextResponse.json(
        { success: false, error: "Price must be a valid positive number" },
        { status: 400 }
      );
    }

    /* Amenities validation */
    if (data.amenities) {
      if (!Array.isArray(data.amenities)) {
        return NextResponse.json(
          { success: false, error: "Amenities must be an array" },
          { status: 400 }
        );
      }
    } else {
      data.amenities = [];
    }

    // TYPE FIX: Ensure landSize is a number if provided
    if (data.landSize) {
      data.landSize = Number(data.landSize);
    }

    if (data.listingType && !VALID_LISTING_TYPES.has(data.listingType as PropertyListingType)) {
      return NextResponse.json(
        { success: false, error: "Invalid listing type. Use For Sale or For Rent." },
        { status: 400 }
      );
    }

    const initialStatus = shouldAutoApproveListings()
      ? PropertyStatus.APPROVED
      : PropertyStatus.PENDING;

    const property = await Property.create({
      ...data,
      status: initialStatus,
      agentId: user._id as mongoose.Types.ObjectId,
    } as Parameters<typeof Property.create>[0]);

    let persisted = property;
    try {
      const intel = await enrichPropertyLocationIntel({
        postalCode: typeof data.postalCode === "string" ? data.postalCode : undefined,
        houseNumber: typeof data.houseNumber === "string" ? data.houseNumber : undefined,
        streetName: typeof data.streetName === "string" ? data.streetName : undefined,
      });
      const afterIntel = await Property.findByIdAndUpdate(
        property._id,
        { $set: intel as unknown as Record<string, unknown> },
        { new: true }
      );
      if (afterIntel) persisted = afterIntel;
    } catch (intelErr) {
      console.error("Location intel (create):", intelErr);
    }

    if (initialStatus === PropertyStatus.APPROVED) {
      matchAndAlert(persisted.toObject()).catch((err) =>
        console.error("[agent/properties] matchAndAlert:", err)
      );
    }

    return NextResponse.json(
      { success: true, property: persisted },
      { status: 201 }
    );
  } catch (err: unknown) {
    console.error("Create property error:", err);

    if (err && typeof err === "object" && "name" in err && err.name === "ValidationError") {
      const message =
        "message" in err && typeof err.message === "string"
          ? err.message
          : "Validation failed";
      return NextResponse.json(
        { success: false, error: message },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}

/* -------------------------------
   GET: Public Properties (NO AUTH)
--------------------------------- */
export async function GET(req: Request): Promise<Response> {
  try {
    await connectDB();
    const user = await getAuthUser(req);

    const { searchParams: params } = new URL(req.url);

    // If an authenticated agent is requesting their own listings, allow returning
    // non-approved statuses (e.g. pending) for the agent dashboard page.
    const agentIdParam = params.get("agentId");
    const statusParam = params.get("status");
    if (agentIdParam) {
      if (user && user.role === "agent" && String(user._id) === agentIdParam) {
        const safePage = 1;
        const safeLimit = 200;
        const query: Record<string, unknown> = { agentId: agentIdParam };

        if (statusParam && statusParam !== "all") {
          query.status = statusParam;
        }

        const properties = await Property.find(query)
          .sort({ createdAt: -1 })
          .limit(safeLimit)
          .skip((safePage - 1) * safeLimit)
          .lean();

        const sanitizedProperties = properties.map((p) => {
          if (user?.role !== "agent") {
            const { openToCobroke, cobrokeHideListingAgent, ...rest } = p as any;
            return rest;
          }
          return p;
        });

        return NextResponse.json({
          success: true,
          properties: sanitizedProperties,
          page: safePage,
          limit: safeLimit,
          total: sanitizedProperties.length,
        });
      }
    }

    const districts = params.getAll("district");
    const propertyTypeSingle = params.get("propertyType");
    const houseTypes = params.getAll("houseType");
    const mrtStations = params.getAll("mrt");
    const tenures = params.getAll("tenure");
    const bedroomSelections = params.getAll("bedrooms");
    const bathroomSelections = params.getAll("bathrooms");
    const bedroomsMin = params.get("bedroomsMin");
    const bathroomsMin = params.get("bathroomsMin");
    const priceMin = params.get("priceMin");
    const priceMax = params.get("priceMax");
    const page = Number(params.get("page") ?? "1");
    const limit = Number(params.get("limit") ?? "20");

    const safePage = Number.isFinite(page) && page > 0 ? page : 1;
    const safeLimit =
      Number.isFinite(limit) && limit > 0 ? Math.min(limit, 50) : 20;
    const skip = (safePage - 1) * safeLimit;

    const query: Record<string, unknown> = { status: "approved" };

    if (districts.length === 1) {
      query.district = districts[0];
    } else if (districts.length > 1) {
      query.district = { $in: districts };
    }

    const typeFilters =
      houseTypes.length > 0
        ? houseTypes
        : propertyTypeSingle
          ? [propertyTypeSingle]
          : [];
    if (typeFilters.length === 1) {
      query.propertyType = typeFilters[0];
    } else if (typeFilters.length > 1) {
      query.propertyType = { $in: typeFilters };
    }

    if (mrtStations.length === 1) {
      query.nearMrt = mrtStations[0];
    } else if (mrtStations.length > 1) {
      query.nearMrt = { $in: mrtStations };
    }

    if (tenures.length === 1) {
      query.tenure = tenures[0];
    } else if (tenures.length > 1) {
      query.tenure = { $in: tenures };
    }

    if (bedroomSelections.length === 1) {
      const b = bedroomSelections[0];
      if (b === "Studio") {
        query.bedrooms = 0;
      } else {
        const n = Number(b);
        if (!isNaN(n)) {
          query.bedrooms = { $gte: n };
        }
      }
    } else if (bedroomsMin !== null && bedroomsMin !== "") {
      const n = Number(bedroomsMin);
      if (!isNaN(n)) {
        query.bedrooms = { $gte: n };
      }
    }

    if (bathroomSelections.length === 1) {
      const n = Number(bathroomSelections[0]);
      if (!isNaN(n)) {
        query.bathrooms = { $gte: n };
      }
    } else if (bathroomsMin !== null && bathroomsMin !== "") {
      const n = Number(bathroomsMin);
      if (!isNaN(n)) {
        query.bathrooms = { $gte: n };
      }
    }

    if (priceMin || priceMax) {
      const priceQuery: Record<string, unknown> = {};
      if (priceMin) priceQuery.$gte = Number(priceMin);
      if (priceMax) priceQuery.$lte = Number(priceMax);
      query.price = priceQuery;
    }

    const openToCobroke = params.get("openToCobroke");
    if (openToCobroke === "true" && user?.role === "agent") {
      query.openToCobroke = true;
    }

    const listingTypes = params.getAll("listingType");
    if (listingTypes.length === 1) {
      const lt = listingTypes[0];
      if (lt === "For Sale") {
        // Legacy listings may have no listingType — treat as For Sale by default.
        query.$or = [
          { listingType: "For Sale" },
          { listingType: null },
          { listingType: "" },
        ];
      } else {
        query.listingType = lt;
      }
    } else if (listingTypes.length > 1) {
      const orConditions: Record<string, unknown>[] = listingTypes.map(
        (lt) => ({ listingType: lt })
      );
      if (listingTypes.includes("For Sale")) {
        orConditions.push({ listingType: null }, { listingType: "" });
      }
      query.$or = orConditions;
    }

    const [properties, total] = await Promise.all([
      Property.find(query)
        .select("-description") // Exclude heavy description field from list
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(safeLimit)
        .lean(),
      Property.countDocuments(query),
    ]);

    const sanitizedProperties = properties.map((p) => {
      if (user?.role !== "agent") {
        const { openToCobroke, cobrokeHideListingAgent, ...rest } = p as any;
        return rest;
      }
      return p;
    });

    return NextResponse.json({
      success: true,
      properties: sanitizedProperties,
      page: safePage,
      limit: safeLimit,
      total,
    });
  } catch (err: unknown) {
    console.error("Public properties fetch error:", err);

    return NextResponse.json(
      { success: false, error: "Failed to fetch properties" },
      { status: 500 }
    );
  }
}