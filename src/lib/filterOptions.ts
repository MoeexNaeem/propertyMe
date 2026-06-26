/**
 * Client-safe filter option constants (no mongoose / server imports).
 * Keep in sync with Property.ts enums.
 */

export const ALL_PROPERTY_TYPES: string[] = [
  "Condominium", "Apartment", "Walk-up", "Cluster House", "Executive Condominium",
  "Terraced House", "Detached House", "Semi-Detached House", "Corner Terrace",
  "Bungalow House", "Good Class Bungalow", "Shophouse", "Land Only", "Town House",
  "Conservation House", "1-Room / Studio", "2A", "2I (Improved)", "2S (Standard)",
  "2-Room Flexi", "3A", "3NG (New Generation)", "3A (Modified)", "3NG (Modified)",
  "3I (Improved)", "3I (Modified)", "3S (Simplified)", "3STD (Standard)",
  "3PA (3 Room Premium Apartment)", "4A", "4NG (New Generation)", "4PA (4 Room Premium Apartment)",
  "4I (Improved)", "4S (Simplified)", "4STD (Standard)", "5A", "5I",
  "5PA (5 Room Premium Apartment)", "5S", "Jumbo", "EA (Exec Apartment)",
  "EM (Exec Maisonette)", "MG (Multi-Generation)", "Terrace",
];

export const ALL_TENURES: string[] = [
  "Freehold",
  "9999-year Leasehold",
  "999-year Leasehold",
  "110-year Leasehold",
  "103-year Leasehold",
  "99-year Leasehold",
];

export const ALL_DISTRICTS: string[] = [
  "D01 Boat Quay / Raffles Place / Marina", "D02 Chinatown / Tanjong Pagar",
  "D03 Alexandra / Commonwealth", "D04 Harbourfront / Telok Blangah",
  "D05 Buona Vista / West Coast / Clementi New Town", "D06 City Hall / Clarke Quay",
  "D07 Beach Road / Bugis / Rochor", "D08 Farrer Park / Serangoon Rd",
  "D09 Orchard / River Valley", "D10 Tanglin / Holland / Bukit Timah",
  "D11 Newton / Novena", "D12 Balestier / Toa Payoh", "D13 Macpherson / Potong Pasir",
  "D14 Eunos / Geylang / Paya Lebar", "D15 East Coast / Marine Parade",
  "D16 Bedok / Upper East Coast", "D17 Changi Airport / Changi Village",
  "D18 Pasir Ris / Tampines", "D19 Hougang / Punggol / Sengkang",
  "D20 Ang Mo Kio / Bishan / Thomson", "D21 Clementi Park / Upper Bukit Timah",
  "D22 Boon Lay / Jurong / Tuas", "D23 Dairy Farm / Bukit Panjang / Choa Chu Kang",
  "D24 Lim Chu Kang / Tengah", "D25 Admiralty / Woodlands", "D26 Mandai / Upper Thomson",
  "D27 Sembawang / Yishun", "D28 Seletar / Yio Chu Kang",
];

export const ALL_CONDITIONS: string[] = ["Brand New", "Renovated", "Original"];

export const ALL_FACINGS: string[] = [
  "North", "North East", "North West", "South", "South East", "South West", "East", "West",
];

export const ALL_AMENITIES: string[] = ["Lift", "Pool", "Granny Room"];

export const LISTING_TYPES = ["For Sale", "For Rent"] as const;

export const BEDROOM_OPTIONS = ["Studio", "1", "2", "3", "4", "5", "6", "7", "8+"] as const;

export const PARKING_LOT_OPTIONS = ["1", "2", "3", "4", "5", "6+"] as const;

export const SEARCH_DURATIONS = [
  "Just started", "< 1 month", "1–3 months", "3–6 months", "6–12 months", "1 year+",
] as const;

export const PROPERTIES_SEEN = ["0", "1–5", "6–10", "11–20", "21–50", "50+"] as const;

export const BUDGET_RANGES = [
  "< $1M", "$1M+", "$2M+", "$3M+", "$4M+", "$5M+", "$6M+", "$7M+",
  "$8M–$10M", "$10M–$12M", "$12M–$15M", "$15M–$20M", "$20M–$30M", "$30M–$50M", "> $50M",
] as const;

export const MOVE_IN_TIMELINES = [
  "Next <3 mths", "3 mths+", "6 mths+", "12 mths+", "> 12 mths",
] as const;

export const MUST_HAVE_FEATURES = [
  "Within 1km to MRT", "Lift", "Pool", "Granny room", "Near Schools", "Basement",
] as const;

export const SAVED_SEARCH_MUST_HAVE = [
  "Within 1km to MRT",
  "Lift",
  "Pool",
  "Granny Room",
  "Near Schools",
  "Basement",
] as const;

/** Expand combined UI labels to database propertyType values for filtering/matching. */
export function expandSavedSearchPropertyTypes(types: readonly string[]): string[] {
  const expanded: string[] = [];
  for (const t of types) {
    if (t === "Detached / Bungalow") {
      expanded.push("Detached / Bungalow", "Detached House", "Bungalow House");
    } else {
      expanded.push(t);
    }
  }
  return [...new Set(expanded)];
}

/**
 * Saved-search property types grouped by category (matches homepage search layout).
 */
export const SAVED_SEARCH_PROPERTY_TYPE_GROUPS: ReadonlyArray<{
  heading: string;
  types: readonly string[];
}> = [
  {
    heading: "Condo",
    types: ["Condominium", "Apartment", "Walk-up", "Executive Condominium"],
  },
  {
    heading: "Landed",
    types: [
      "Terraced House",
      "Corner Terrace",
      "Semi-Detached House",
      "Detached / Bungalow",
      "Good Class Bungalow",
      "Cluster House",
      "Shophouse",
      "Town House",
      "Conservation House",
      "Land Only",
    ],
  },
  {
    heading: "HDB",
    types: [
      "1-Room / Studio",
      "2A",
      "2I (Improved)",
      "2S (Standard)",
      "2-Room Flexi",
      "3A",
      "3NG (New Generation)",
      "3A (Modified)",
      "3NG (Modified)",
      "3I (Improved)",
      "3I (Modified)",
      "3S (Simplified)",
      "3STD (Standard)",
      "3PA (3 Room Premium Apartment)",
      "4A",
      "4NG (New Generation)",
      "4PA (4 Room Premium Apartment)",
      "4I (Improved)",
      "4S (Simplified)",
      "4STD (Standard)",
      "5A",
      "5I",
      "5PA (5 Room Premium Apartment)",
      "5S",
      "Jumbo",
      "EA (Exec Apartment)",
      "EM (Exec Maisonette)",
      "MG (Multi-Generation)",
    ],
  },
];

/** Buyer questionnaire Q2 — property types grouped by category. */
export const PROPERTY_TYPE_GROUPS: ReadonlyArray<{
  heading: string;
  types: readonly string[];
}> = [
  {
    heading: "Condo",
    types: ["Condominium", "Apartment", "Walk-up", "Executive Condominium"],
  },
  {
    heading: "Landed",
    types: [
      "Terraced House",
      "Corner Terrace",
      "Semi-Detached House",
      "Detached / Bungalow",
      "Good Class Bungalow",
      "Cluster House",
      "Shophouse",
      "Town House",
      "Conservation House",
      "Land Only",
    ],
  },
  {
    heading: "HDB",
    types: [
      "1-Room / Studio",
      "2A",
      "2I (Improved)",
      "2S (Standard)",
      "2-Room Flexi",
      "3A",
      "3NG (New Generation)",
      "3A (Modified)",
      "3NG (Modified)",
      "3I (Improved)",
      "3I (Modified)",
      "3S (Simplified)",
      "3STD (Standard)",
      "3PA (3 Room Premium Apartment)",
      "4A",
      "4NG (New Generation)",
      "4PA (4 Room Premium Apartment)",
      "4I (Improved)",
      "4S (Simplified)",
      "4STD (Standard)",
      "5A",
      "5I",
      "5PA (5 Room Premium Apartment)",
      "5S",
      "Jumbo",
      "EA (Exec Apartment)",
      "EM (Exec Maisonette)",
      "MG (Multi-Generation)",
    ],
  },
];

/** Buyer questionnaire Q15 — land size presets (sqft). */
export const LAND_SIZE_PRESETS: ReadonlyArray<{
  label: string;
  min?: number;
  max?: number;
}> = [
  { label: "Below 500 sqft", max: 500 },
  { label: "500+ sqft", min: 500 },
  { label: "1,000+ sqft", min: 1000 },
  { label: "2,000+ sqft", min: 2000 },
  { label: "3,000+ sqft", min: 3000 },
  { label: "4,000+ sqft", min: 4000 },
  { label: "5,000+ sqft", min: 5000 },
  { label: "6,000+ sqft", min: 6000 },
  { label: "7,000+ sqft", min: 7000 },
  { label: "Above 7,000 sqft", min: 7001 },
];

/** Map questionnaire feature labels to PropertyAmenity values. */
export function mustHaveFeatureToAmenity(feature: string): string | null {
  const map: Record<string, string> = {
    Lift: "Lift",
    Pool: "Pool",
    "Granny room": "Granny Room",
    "Granny Room": "Granny Room",
  };
  return map[feature] ?? null;
}
