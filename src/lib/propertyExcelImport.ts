import {
  PropertyAmenity,
  PropertyCondition,
  PropertyDistrict,
  PropertyFacing,
  PropertyTenure,
  PropertyType,
  MRT_AND_LRT_STATIONS,
} from "@/lib/models/Property";
import { getPropertyTypeCategory } from "@/lib/validation";

/** Row 1 of the downloadable template must match this list exactly (order + labels). */
export const PROPERTY_IMPORT_TEMPLATE_HEADERS = [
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
  "image_urls",
  "openToCobroke",
  "description",
] as const;

/**
 * Row 2 of the downloadable template — column hints (type + accepted values).
 * Import skips this row when it matches exactly. Do not edit row 1 headers.
 */
export const PROPERTY_IMPORT_TEMPLATE_GUIDE_ROW: readonly string[] = [
  "Required. Text — listing title / headline.",
  "Required. Number (SGD) — e.g. 1500000 (commas OK).",
  "Optional. Integer ≥ 0 — e.g. 3",
  "Optional. Integer ≥ 0 — e.g. 2",
  "Optional. Number (sqft) — floor or land size.",
  "Required. Text — exact portal type, e.g. Condominium, Terraced House, 4A.",
  "Required. Text — Brand New | Renovated | Original",
  "Required. Text — Freehold | 999-year Leasehold | 99-year Leasehold | …",
  "Required. Text — North | South | East | West | North East | …",
  "Optional. Text — exact MRT name, e.g. NE13 Kovan MRT (see portal list).",
  "Required. Text — e.g. D19 Hougang / Punggol / Sengkang",
  "Optional. Text — area or estate name.",
  "Required. Text — house number or block, e.g. 123 or Blk 123.",
  "Required. Text — street name.",
  "Optional. Text — 6-digit postal code.",
  "Required for Condo/HDB. Text — unit, e.g. #12-34. Leave blank for Landed.",
  "Optional. Text — pipe-separated: Lift|Pool|Granny Room",
  "Optional. Text — pipe-separated https image URLs (max 10). Leave blank to add photos later in Edit.",
  "Optional. Boolean — true/yes/1 or false/no/0. Default: false. Open to co-broke?",
  "Optional. Text — full listing description.",
];

// Case-insensitive lookup maps — key is lowercased input, value is the canonical enum string.
const CONDITION_LOOKUP = new Map(
  Object.values(PropertyCondition).map((v) => [v.toLowerCase(), v])
);
const TENURE_LOOKUP = new Map(
  Object.values(PropertyTenure).map((v) => [v.toLowerCase(), v])
);
const FACING_LOOKUP = new Map(
  Object.values(PropertyFacing).map((v) => [v.toLowerCase(), v])
);
const PROPERTY_TYPE_LOOKUP = new Map(
  Object.values(PropertyType).map((v) => [v.toLowerCase(), v])
);
const AMENITY_LOOKUP = new Map(
  Object.values(PropertyAmenity).map((v) => [v.toLowerCase(), v])
);

// District lookup: accepts both the full label AND just the code prefix (e.g. "D23"), case-insensitive.
const DISTRICT_LOOKUP = new Map<string, string>();
for (const label of Object.values(PropertyDistrict)) {
  DISTRICT_LOOKUP.set(label.toLowerCase(), label);
  const code = label.split(" ")[0]; // e.g. "D23"
  if (code) DISTRICT_LOOKUP.set(code.toLowerCase(), label);
}

// MRT lookup: accepts the full station name OR just the name without the line-code prefix
// (e.g. "Cashew MRT" matches "DT2 Cashew MRT"), case-insensitive.
const MRT_LOOKUP = new Map<string, string>();
for (const station of MRT_AND_LRT_STATIONS as readonly string[]) {
  MRT_LOOKUP.set(station.toLowerCase(), station);
  // Strip leading line codes like "DT2 " or "EW12/DT14 "
  const withoutCode = station.replace(/^[A-Z0-9/]+ /, "");
  if (withoutCode !== station) {
    MRT_LOOKUP.set(withoutCode.toLowerCase(), station);
  }
}

/** Resolve a user-supplied string to its canonical enum value, case-insensitively. */
function resolveEnum<T extends string>(
  input: string,
  lookup: Map<string, T>
): T | undefined {
  return lookup.get(input.trim().toLowerCase()) as T | undefined;
}

export function validateImportTemplateHeaders(row: string[]): boolean {
  if (row.length !== PROPERTY_IMPORT_TEMPLATE_HEADERS.length) {
    return false;
  }
  return PROPERTY_IMPORT_TEMPLATE_HEADERS.every(
    (expected, i) => String(row[i] ?? "").trim() === expected
  );
}

/** True when row 2 is the built-in guide row from the downloadable template. */
export function isTemplateGuideRow(row: unknown[]): boolean {
  if (row.length < PROPERTY_IMPORT_TEMPLATE_GUIDE_ROW.length) {
    return false;
  }
  return PROPERTY_IMPORT_TEMPLATE_GUIDE_ROW.every(
    (expected, i) => String(row[i] ?? "").trim() === expected
  );
}

function parseBool(v: string, defaultVal: boolean): boolean {
  const s = v.trim().toLowerCase();
  if (!s) return defaultVal;
  if (["true", "1", "yes", "y"].includes(s)) return true;
  if (["false", "0", "no", "n"].includes(s)) return false;
  return defaultVal;
}

function splitPipeList(v: string): string[] {
  return v
    .split("|")
    .map((s) => s.trim())
    .filter(Boolean);
}

/** Parse image URLs; invalid tokens are ignored. Blank column → empty array. */
export function parseImportImageUrls(raw: string): { url: string }[] | null {
  const urlTokens = splitPipeList(raw);
  if (urlTokens.length > 10) {
    return null;
  }

  const images: { url: string }[] = [];
  for (const u of urlTokens) {
    try {
      const parsed = new URL(u);
      if (parsed.protocol === "http:" || parsed.protocol === "https:") {
        images.push({ url: u });
      }
    } catch {
      // Skip invalid URLs — agents often add photos later via Edit.
    }
  }
  return images;
}

export interface ValidatedImportRow {
  propertyTitle: string;
  price: number;
  bedrooms?: number;
  bathrooms?: number;
  landSize?: number;
  propertyType?: string;
  condition: string;
  tenure: string;
  facing: string;
  nearMrt?: string;
  district: string;
  location?: string;
  houseNumber: string;
  streetName: string;
  postalCode?: string;
  unitNumber?: string;
  amenities: string[];
  images: { url: string }[];
  openToCobroke: boolean;
  description?: string;
}

function getImportCell(cells: unknown[], i: number): string {
  return cells[i] === undefined || cells[i] === null
    ? ""
    : String(cells[i]).trim();
}

/** Human-readable validation errors for one data row (empty when valid). */
export function getImportRowValidationErrors(cells: unknown[]): string[] {
  const get = (i: number): string => getImportCell(cells, i);
  const errors: string[] = [];

  const propertyTitle = get(0);
  const priceRaw = get(1);
  const bedroomsRaw = get(2);
  const bathroomsRaw = get(3);
  const landSizeRaw = get(4);
  const propertyType = get(5);
  const condition = get(6);
  const tenure = get(7);
  const facing = get(8);
  const nearMrt = get(9);
  const district = get(10);
  const houseNumber = get(12);
  const streetName = get(13);
  const unitNumber = get(15);
  const amenitiesRaw = get(16);
  const imageUrlsRaw = get(17);

  if (!propertyTitle) errors.push("propertyTitle is required");
  if (!priceRaw) errors.push("price is required");
  if (!district) errors.push("district is required");
  if (!streetName) errors.push("streetName is required");
  if (!houseNumber) errors.push("houseNumber is required");

  if (priceRaw) {
    const price = Number(priceRaw.replace(/,/g, ""));
    if (Number.isNaN(price) || price < 0) {
      errors.push("price must be a non-negative number");
    }
  }

  if (!condition) {
    errors.push("condition is required");
  } else if (!resolveEnum(condition, CONDITION_LOOKUP)) {
    errors.push(
      `condition must be one of: ${[...CONDITION_LOOKUP.values()].join(", ")}`
    );
  }

  if (!tenure) {
    errors.push("tenure is required");
  } else if (!resolveEnum(tenure, TENURE_LOOKUP)) {
    errors.push(
      `tenure must be one of: ${[...TENURE_LOOKUP.values()].join(", ")}`
    );
  }

  if (!facing) {
    errors.push("facing is required");
  } else if (!resolveEnum(facing, FACING_LOOKUP)) {
    errors.push(
      `facing must be one of: ${[...FACING_LOOKUP.values()].join(", ")}`
    );
  }

  if (!propertyType) {
    errors.push("propertyType is required");
  } else if (!resolveEnum(propertyType, PROPERTY_TYPE_LOOKUP)) {
    errors.push("propertyType must match an exact portal type (see template)");
  }

  if (district && !DISTRICT_LOOKUP.has(district.trim().toLowerCase())) {
    errors.push(
      "district must be a district code (e.g. D23) or the full portal label (e.g. D23 Dairy Farm / Bukit Panjang / Choa Chu Kang)"
    );
  }

  if (nearMrt && !MRT_LOOKUP.has(nearMrt.trim().toLowerCase())) {
    errors.push(
      "nearMrt must match an MRT/LRT station name from the portal list (e.g. Cashew MRT or DT2 Cashew MRT)"
    );
  }

  if (propertyType) {
    const category = getPropertyTypeCategory(propertyType);
    if (
      (category === "condo" || category === "hdb") &&
      !unitNumber.trim()
    ) {
      errors.push("unitNumber is required for Condo/HDB property types");
    }
  }

  for (const a of splitPipeList(amenitiesRaw)) {
    if (!resolveEnum(a, AMENITY_LOOKUP)) {
      errors.push(
        `amenities contains invalid value "${a}" — use pipe-separated: ${[...AMENITY_LOOKUP.values()].join("|")}`
      );
    }
  }

  if (parseImportImageUrls(imageUrlsRaw) === null) {
    errors.push("image_urls has more than 10 URLs");
  }

  if (bedroomsRaw) {
    const b = Number(bedroomsRaw);
    if (Number.isNaN(b) || b < 0) {
      errors.push("bedrooms must be a non-negative integer");
    }
  }

  if (bathroomsRaw) {
    const b = Number(bathroomsRaw);
    if (Number.isNaN(b) || b < 0) {
      errors.push("bathrooms must be a non-negative integer");
    }
  }

  if (landSizeRaw) {
    const ls = Number(landSizeRaw.replace(/,/g, ""));
    if (Number.isNaN(ls) || ls < 0) {
      errors.push("landSize must be a non-negative number");
    }
  }

  return errors;
}

/**
 * Returns a validated row object, or null if the row should be skipped.
 */
export function parseAndValidateImportRow(
  cells: unknown[]
): ValidatedImportRow | null {
  const errors = getImportRowValidationErrors(cells);
  if (errors.length > 0) {
    return null;
  }

  const get = (i: number): string => getImportCell(cells, i);

  const propertyTitle = get(0);
  const priceRaw = get(1);
  const bedroomsRaw = get(2);
  const bathroomsRaw = get(3);
  const landSizeRaw = get(4);
  // Resolve to canonical enum values so the DB always receives the correct casing.
  const propertyType =
    resolveEnum(get(5), PROPERTY_TYPE_LOOKUP) ?? get(5);
  const condition =
    resolveEnum(get(6), CONDITION_LOOKUP) ?? get(6);
  const tenure =
    resolveEnum(get(7), TENURE_LOOKUP) ?? get(7);
  const facing =
    resolveEnum(get(8), FACING_LOOKUP) ?? get(8);
  const nearMrtRaw = get(9);
  const nearMrt = nearMrtRaw
    ? (MRT_LOOKUP.get(nearMrtRaw.trim().toLowerCase()) ?? nearMrtRaw)
    : "";
  const districtRaw = get(10);
  const district =
    DISTRICT_LOOKUP.get(districtRaw.trim().toLowerCase()) ?? districtRaw;
  const location = get(11);
  const houseNumber = get(12);
  const streetName = get(13);
  const postalCode = get(14);
  const unitNumber = get(15);
  const amenitiesRaw = get(16);
  const imageUrlsRaw = get(17);
  const openToCobrokeRaw = get(18);
  const description = get(19);

  const price = Number(priceRaw.replace(/,/g, ""));
  const amenities = splitPipeList(amenitiesRaw)
    .map((a) => resolveEnum(a, AMENITY_LOOKUP))
    .filter((a): a is PropertyAmenity => a !== undefined);
  const images = parseImportImageUrls(imageUrlsRaw) ?? [];

  let bedrooms: number | undefined;
  if (bedroomsRaw) {
    bedrooms = Number(bedroomsRaw);
  }

  let bathrooms: number | undefined;
  if (bathroomsRaw) {
    bathrooms = Number(bathroomsRaw);
  }

  let landSize: number | undefined;
  if (landSizeRaw) {
    landSize = Number(landSizeRaw.replace(/,/g, ""));
  }

  const openToCobroke = parseBool(openToCobrokeRaw, false);

  return {
    propertyTitle,
    price,
    bedrooms,
    bathrooms,
    landSize,
    propertyType,
    condition,
    tenure,
    facing,
    nearMrt: nearMrt || undefined,
    district: district,
    location: location || undefined,
    houseNumber,
    streetName,
    postalCode: postalCode || undefined,
    unitNumber: unitNumber || undefined,
    amenities,
    images,
    openToCobroke,
    description: description || undefined,
  };
}
