import { connectDB } from "@/lib/db";
import User from "@/lib/models/User";
import { getAuthUser } from "@/lib/getAuthUser";
import { mustHaveFeatureToAmenity } from "@/lib/filterOptions";
import SavedSearch, { ISavedSearchFilters } from "@/lib/models/SavedSearch";

const ALLOWED_FIELDS = [
  "interests",
  "maxBudget",
  "minBudget",
  "preferredDistricts",
  "preferredPropertyTypes",
  "phone",
  "minBedrooms",
  "maxBedrooms",
  "preferredMrt",
  "preferredTenure",
  "preferredCondition",
  // Full questionnaire
  "listingType",
  "searchDuration",
  "propertiesSeen",
  "firstChoiceDistrict",
  "secondChoiceDistrict",
  "otherPreferredDistricts",
  "preferredFacing",
  "parkingLots",
  "budgetRange",
  "moveInTimeline",
  "hasAgent",
  "landSizeMin",
  "landSizeMax",
  "needToSell",
  "needIPA",
  "mustHaveFeatures",
] as const;

type AllowedField = (typeof ALLOWED_FIELDS)[number];

const AUTO_PROFILE_SEARCH_NAME = "Auto: Property Requirements";

function budgetRangeToMinMax(budgetRange?: unknown): { min?: number; max?: number } {
  if (typeof budgetRange !== "string") return {};
  const map: Record<string, { min?: number; max?: number }> = {
    "< $1M": { max: 1_000_000 },
    "$1M+": { min: 1_000_000 },
    "$2M+": { min: 2_000_000 },
    "$3M+": { min: 3_000_000 },
    "$4M+": { min: 4_000_000 },
    "$5M+": { min: 5_000_000 },
    "$6M+": { min: 6_000_000 },
    "$7M+": { min: 7_000_000 },
    "$8M–$10M": { min: 8_000_000, max: 10_000_000 },
    "$10M–$12M": { min: 10_000_000, max: 12_000_000 },
    "$12M–$15M": { min: 12_000_000, max: 15_000_000 },
    "$15M–$20M": { min: 15_000_000, max: 20_000_000 },
    "$20M–$30M": { min: 20_000_000, max: 30_000_000 },
    "$30M–$50M": { min: 30_000_000, max: 50_000_000 },
    "> $50M": { min: 50_000_000 },
  };
  return map[budgetRange] ?? {};
}

function asStringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((v): v is string => typeof v === "string" && v.trim().length > 0) : [];
}

/**
 * GET /api/buyer/profile
 * Return the current buyer's profile (buyerProfile + name + email).
 */
export async function GET(): Promise<Response> {
  const user = await getAuthUser();
  if (!user || user.role !== "buyer") {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectDB();

  const doc = await User.findById(user._id)
    .select("name email buyerProfile")
    .lean();

  if (!doc) {
    return Response.json({ error: "User not found" }, { status: 404 });
  }

  return Response.json({ profile: doc });
}

/**
 * PUT /api/buyer/profile
 * Update the current buyer's buyerProfile.
 * Only whitelisted fields are accepted.
 */
export async function PUT(req: Request): Promise<Response> {
  const user = await getAuthUser();
  if (!user || user.role !== "buyer") {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }

  await connectDB();

  const update: Record<string, unknown> = {};
  for (const field of ALLOWED_FIELDS) {
    if (field in body) {
      update[`buyerProfile.${field}`] = (body as Record<AllowedField, unknown>)[field];
    }
  }

  if (Object.keys(update).length === 0) {
    return Response.json({ error: "No valid fields provided" }, { status: 400 });
  }

  const updated = await User.findByIdAndUpdate(
    user._id,
    { $set: update },
    { new: true, select: "name email buyerProfile" }
  ).lean();

  // Keep an auto-generated saved search in sync with questionnaire answers so
  // alerts can run even if buyer never manually creates a saved search.
  const bp = ((updated as { buyerProfile?: Record<string, unknown> } | null)?.buyerProfile) ?? {};

  const districts = [
    ...(typeof bp.firstChoiceDistrict === "string" ? [bp.firstChoiceDistrict] : []),
    ...asStringArray(bp.otherPreferredDistricts),
    ...(typeof bp.secondChoiceDistrict === "string" ? [bp.secondChoiceDistrict] : []),
    ...asStringArray(bp.preferredDistricts),
  ].filter((v, i, arr) => arr.indexOf(v) === i);

  const budgetFromRange = budgetRangeToMinMax(bp.budgetRange);
  const minBudget = typeof bp.minBudget === "number" ? bp.minBudget : budgetFromRange.min;
  const maxBudget = typeof bp.maxBudget === "number" ? bp.maxBudget : budgetFromRange.max;

  const features = asStringArray(bp.mustHaveFeatures);
  const mappedAmenities = features
    .map((f) => mustHaveFeatureToAmenity(f))
    .filter((a): a is string => a !== null);

  const filters: ISavedSearchFilters = {
    listingType: asStringArray(bp.listingType),
    propertyTypes: asStringArray(bp.preferredPropertyTypes),
    districts,
    priceMin: minBudget,
    priceMax: maxBudget,
    minBedrooms: typeof bp.minBedrooms === "number" ? bp.minBedrooms : undefined,
    maxBedrooms: typeof bp.maxBedrooms === "number" ? bp.maxBedrooms : undefined,
    tenure: asStringArray(bp.preferredTenure),
    facing: asStringArray(bp.preferredFacing),
    condition: asStringArray(bp.preferredCondition),
    landSizeMin: typeof bp.landSizeMin === "number" ? bp.landSizeMin : undefined,
    landSizeMax: typeof bp.landSizeMax === "number" ? bp.landSizeMax : undefined,
    amenities: mappedAmenities,
  };

  const hasAnyCriteria = Boolean(
    (filters.listingType && filters.listingType.length > 0) ||
    (filters.propertyTypes && filters.propertyTypes.length > 0) ||
    (filters.districts && filters.districts.length > 0) ||
    filters.priceMin !== undefined ||
    filters.priceMax !== undefined ||
    filters.minBedrooms !== undefined ||
    filters.maxBedrooms !== undefined ||
    (filters.tenure && filters.tenure.length > 0) ||
    (filters.facing && filters.facing.length > 0) ||
    (filters.condition && filters.condition.length > 0) ||
    filters.landSizeMin !== undefined ||
    filters.landSizeMax !== undefined ||
    (filters.amenities && filters.amenities.length > 0)
  );

  await SavedSearch.findOneAndUpdate(
    { buyerId: user._id, name: AUTO_PROFILE_SEARCH_NAME },
    {
      $set: {
        filters,
        alertEnabled: hasAnyCriteria,
      },
      $setOnInsert: {
        buyerId: user._id,
        name: AUTO_PROFILE_SEARCH_NAME,
      },
    },
    { upsert: true, new: true }
  );

  return Response.json({ profile: updated, message: "Profile updated" });
}
