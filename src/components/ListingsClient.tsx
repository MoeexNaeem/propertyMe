"use client";

import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { useMemo, useState, useEffect, FC, ReactNode } from "react";
import ListingFilters from "@/components/ListingFilters";
import PropertyCard from "@/components/PropertyCard";
import { useAuth } from "@/contexts/AuthContext";
import { Sparkles } from "lucide-react";

// Type definitions
interface IProperty {
  _id: string;
  status: string;
  district: string;
  price: number;
  nearMrt: string;
  tenure: string;
  propertyType: string;
  landSize: number | undefined | null;
  bedrooms: number;
  facing: string;
  condition: string;
  location: string;
  houseNumber: string;
  streetName?: string;
  amenities: string[];
  propertyTitle?: string;
  images?: string[];
  bathrooms?: number;
  walkingMinutesToNearestMrt?: number;
  nearestMrtStationLabel?: string;
  openToCobroke?: boolean;
  listingType?: string;
  [key: string]: unknown;
}

interface ApiResponse {
  properties: IProperty[];
  page?: number;
  limit?: number;
  total?: number;
}

interface BatchFavoritesResponse {
  favorites?: Record<string, boolean>;
}

// Land size range filtering helper
const matchesLandSizeRange = (property: IProperty, landSizeMin: string | null, landSizeMax: string | null): boolean => {
  if (!landSizeMin && !landSizeMax) return true;
  
  // If a filter is applied but property has no valid landSize, exclude it
  if (property.landSize === undefined || property.landSize === null || property.landSize === 0) return false;
  
  const landSizeNum = Number(property.landSize);
  if (isNaN(landSizeNum) || landSizeNum <= 0) return false;
  
  if (landSizeMin) {
    const minVal = Number(landSizeMin);
    if (!isNaN(minVal) && landSizeNum < minVal) return false;
  }
  
  if (landSizeMax) {
    const maxVal = Number(landSizeMax);
    if (!isNaN(maxVal) && landSizeNum > maxVal) return false;
  }
  
  return true;
};

/**
 * Maps active listing search params to the public properties API. Filtering for
 * district, MRT, tenure, houseType, price, and single bedroom/bathroom runs
 * in MongoDB; this omits search-only params (e.g. street) handled client-side.
 */
function buildListingsApiQueryParams(sp: URLSearchParams): URLSearchParams {
  const out = new URLSearchParams();
  for (const d of sp.getAll("district")) {
    out.append("district", d);
  }
  for (const m of sp.getAll("mrt")) {
    out.append("mrt", m);
  }
  for (const t of sp.getAll("tenure")) {
    out.append("tenure", t);
  }
  for (const h of sp.getAll("houseType")) {
    out.append("houseType", h);
  }
  for (const lt of sp.getAll("listingType")) {
    out.append("listingType", lt);
  }
  const pmin = sp.get("priceMin");
  const pmax = sp.get("priceMax");
  if (pmin) {
    out.set("priceMin", pmin);
  }
  if (pmax) {
    out.set("priceMax", pmax);
  }
  const br = sp.getAll("bedrooms");
  if (br.length === 1) {
    out.append("bedrooms", br[0]);
  }
  const bath = sp.getAll("bathrooms");
  if (bath.length === 1) {
    out.append("bathrooms", bath[0]);
  }
  // Pass listingType filter to the API (For Sale / For Rent)
  const listingType = sp.get("listingType");
  if (listingType) {
    out.set("listingType", listingType);
  }
  out.set("page", sp.get("page") || "1");
  out.set("limit", sp.get("limit") || "50");
  return out;
}

// Fetch properties from database API (server-side filters via query string)
async function getProperties(search: URLSearchParams, isAgent: boolean): Promise<IProperty[]> {
  try {
    const cleanParams = new URLSearchParams(search.toString());
    if (!isAgent) {
      cleanParams.delete("openToCobroke");
    }
    const apiQuery = buildListingsApiQueryParams(cleanParams);
    const queryString = apiQuery.toString();
    const res = await fetch(
      `/api/agent/properties${queryString ? `?${queryString}` : ""}`,
    );

    if (!res.ok) {
      throw new Error("Failed to fetch properties");
    }

    const data: ApiResponse = await res.json();
    // Only return properties with status 'approved'
    return (data.properties || []).filter((p: IProperty) => p.status === "approved");
  } catch (error) {
    console.error("Error fetching properties:", error);
    return [];
  }
}

const matchesBedrooms = (property: IProperty, bedrooms: string[]): boolean => {
  if (bedrooms.length === 0) return true;
  
  const bedroomNum = Number(property.bedrooms) || 0;
  return bedrooms.some((bed: string) => {
    const bedroomCount = bed === "Studio" ? 0 : Number(bed);
    return !isNaN(bedroomCount) && bedroomNum >= bedroomCount;
  });
};

const matchesFacing = (property: IProperty, facings: string[]): boolean => {
  if (facings.length === 0) return true;
  return facings.some(
    (f: string) => property.facing && property.facing.toLowerCase().trim() === f.toLowerCase().trim()
  );
};

const matchesCondition = (property: IProperty, conditions: string[]): boolean => {
  if (conditions.length === 0) return true;
  return conditions.some(
    (c: string) => property.condition && property.condition.toLowerCase().trim() === c.toLowerCase().trim()
  );
};

/**
 * Unified search across location (area), street name, and district fields
 * Supports:
 * - Partial matching (substring search)
 * - Case-insensitive comparison
 * - Individual keyword matching
 * - Multi-field search (searches across area, street, and district)
 */
const matchesStreet = (property: IProperty, street: string | null): boolean => {
  if (!street || street.trim() === "") return true;
  
  const searchQueryLower = street.toLowerCase().trim();
  
  // Get all fields to search: location, street name, and district
  const propertyLocation = (property.location || "").toLowerCase();
  const propertyStreetName = (property.streetName || "").toLowerCase();
  const propertyDistrict = (property.district || "").toLowerCase();
  
  // Split search query into individual keywords
  const keywords = searchQueryLower.split(/\s+/).filter(k => k.length > 0);
  
  // All keywords must match in any field (AND logic, not OR)
  return keywords.every((keyword) => {
    // Check if keyword is found in location (area)
    if (propertyLocation.includes(keyword)) {
      return true;
    }
    
    // Check if keyword is found in street name
    if (propertyStreetName.includes(keyword)) {
      return true;
    }
    
    // Check if keyword is found in district
    if (propertyDistrict.includes(keyword)) {
      return true;
    }
    
    // Check if keyword matches as a complete word in combined fields
    const combinedText = `${propertyLocation} ${propertyStreetName} ${propertyDistrict}`;
    const wordRegex = new RegExp(`\\b${keyword}\\b`, 'i');
    if (wordRegex.test(combinedText)) {
      return true;
    }
    
    return false;
  });
};

const matchesHouseNumber = (property: IProperty, houseNumber: string | null): boolean => {
  if (!houseNumber || houseNumber.trim() === "" || !property.houseNumber) return true;
  
  const houseNumLower = houseNumber.toLowerCase().trim();
  const propHouseNumLower = property.houseNumber.toLowerCase().trim();
  return propHouseNumLower.includes(houseNumLower);
};

const matchesAmenities = (property: IProperty, amenities: string[]): boolean => {
  if (amenities.length === 0) return true;
  
  const amenitiesList = Array.isArray(property.amenities) ? property.amenities : [];
  return amenities.some((amenity: string) =>
    amenitiesList.some(
      (pa: string) => pa && pa.toLowerCase().trim() === amenity.toLowerCase().trim()
    )
  );
};

const matchesBathrooms = (property: IProperty, bathrooms: string[]): boolean => {
  if (bathrooms.length === 0) return true;
  
  const bathroomNum = Number(property.bathrooms) || 0;
  return bathrooms.some((bath: string) => {
    const bathroomCount = Number(bath);
    return !isNaN(bathroomCount) && bathroomNum >= bathroomCount;
  });
};

const matchesListingType = (property: IProperty, listingTypes: string[]): boolean => {
  if (listingTypes.length === 0) return true;
  const propListing = property.listingType ?? "For Sale";
  return listingTypes.includes(propListing);
};

const STORAGE_REQUIREMENTS_KEY = "sglanded_listings_requirements_enabled";
const URL_FROM_REQUIREMENTS = "fromRequirements";

interface BuyerProfileData {
  listingType?: string[];
  firstChoiceDistrict?: string;
  secondChoiceDistrict?: string;
  /** Legacy multi-district (API + DB) — was missing from toggle detection before */
  preferredDistricts?: string[];
  preferredPropertyTypes?: string[];
  preferredTenure?: string[];
  preferredCondition?: string[];
  preferredFacing?: string[];
  preferredMrt?: string[];
  minBedrooms?: number;
  maxBedrooms?: number;
  budgetRange?: string;
  minBudget?: number;
  maxBudget?: number;
  landSizeMin?: number;
  landSizeMax?: number;
  mustHaveFeatures?: string[];
  interests?: string[];
  searchDuration?: string;
  propertiesSeen?: string;
  parkingLots?: string;
  moveInTimeline?: string;
  hasAgent?: string;
  needToSell?: string;
  needIPA?: string;
  phone?: string;
}

/** True if this value counts as “buyer answered something” (nested arrays OK). */
function profileValueIsSet(v: unknown): boolean {
  if (v === undefined || v === null) return false;
  if (typeof v === "string") return v.trim().length > 0;
  if (typeof v === "number") return !Number.isNaN(v);
  if (typeof v === "boolean") return true;
  if (Array.isArray(v)) return v.some((item) => profileValueIsSet(item));
  if (typeof v === "object") return false;
  return false;
}

/**
 * Whether the buyer has any saved questionnaire / legacy profile data.
 * Uses the full object from Mongo (not a hand-picked subset) so we never hide
 * the match toggle when answers exist under field names we forgot to list.
 */
function buyerHasSavedPreferences(bp: BuyerProfileData | null): boolean {
  if (!bp || typeof bp !== "object") return false;
  const raw = bp as Record<string, unknown>;
  for (const [key, v] of Object.entries(raw)) {
    if (key === "_id" || key === "__v") continue;
    if (profileValueIsSet(v)) return true;
  }
  return false;
}

function hasRelevantListingFilters(sp: URLSearchParams): boolean {
  const keys = [
    "listingType",
    "district",
    "houseType",
    "tenure",
    "bedrooms",
    "priceMin",
    "priceMax",
    "condition",
    "facing",
    "amenities",
    "landSizeMin",
    "landSizeMax",
    "mrt",
    "bathrooms",
    "street",
    "houseNumber",
    "openToCobroke",
  ];
  return keys.some((k) => sp.getAll(k).length > 0);
}

const BUDGET_TO_RANGE: Record<string, { min?: number; max?: number }> = {
  "< $1M":      { max: 1_000_000 },
  "$1M+":       { min: 1_000_000 },
  "$2M+":       { min: 2_000_000 },
  "$3M+":       { min: 3_000_000 },
  "$4M+":       { min: 4_000_000 },
  "$5M+":       { min: 5_000_000 },
  "$6M+":       { min: 6_000_000 },
  "$7M+":       { min: 7_000_000 },
  "$8M–$10M":   { min: 8_000_000, max: 10_000_000 },
  "$10M–$12M":  { min: 10_000_000, max: 12_000_000 },
  "$12M–$15M":  { min: 12_000_000, max: 15_000_000 },
  "$15M–$20M":  { min: 15_000_000, max: 20_000_000 },
  "$20M–$30M":  { min: 20_000_000, max: 30_000_000 },
  "$30M–$50M":  { min: 30_000_000, max: 50_000_000 },
  "> $50M":     { min: 50_000_000 },
};

// Skeleton card shown while properties are loading
const PropertyCardSkeleton: FC = () => (
  <div className="bg-white border border-gray-200 rounded-sm overflow-hidden flex flex-col h-full animate-pulse">
    <div className="aspect-[16/10] bg-gray-200" />
    <div className="p-5 flex flex-col flex-grow gap-3">
      <div className="h-7 bg-gray-200 rounded w-1/2" />
      <div className="h-5 bg-gray-200 rounded w-3/4" />
      <div className="h-4 bg-gray-200 rounded w-1/3" />
      <div className="mt-auto pt-4 border-t border-gray-100 flex gap-4">
        <div className="h-4 bg-gray-200 rounded w-12" />
        <div className="h-4 bg-gray-200 rounded w-12" />
        <div className="h-4 bg-gray-200 rounded w-16" />
      </div>
    </div>
  </div>
);

const ListingsClient: FC = (): ReactNode => {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { user, isBuyer, isAgent, loading: authLoading } = useAuth();
  const [properties, setProperties] = useState<IProperty[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [favoriteMap, setFavoriteMap] = useState<Record<string, boolean>>({});
  const [buyerProfile, setBuyerProfile] = useState<BuyerProfileData | null>(null);
  const [buyerProfileLoaded, setBuyerProfileLoaded] = useState(false);
  const [autoAppliedSmartSearch, setAutoAppliedSmartSearch] = useState(false);
  const [requirementsOptOut, setRequirementsOptOut] = useState<boolean | null>(null);

  useEffect((): void => {
    if (typeof window === "undefined") return;
    setRequirementsOptOut(localStorage.getItem(STORAGE_REQUIREMENTS_KEY) === "false");
  }, []);

  const effectiveSearchParams = useMemo((): URLSearchParams => {
    const cleanParams = new URLSearchParams(searchParams.toString());
    cleanParams.delete(URL_FROM_REQUIREMENTS);
    if (!isAgent) {
      cleanParams.delete("openToCobroke");
    }
    return cleanParams;
  }, [searchParams, isAgent]);

  // Fetch properties on mount
  useEffect((): void => {
    const fetchData = async (): Promise<void> => {
      setLoading(true);
      const data = await getProperties(effectiveSearchParams, isAgent);
      setProperties(data);
      setLoading(false);
    };

    fetchData();
  }, [effectiveSearchParams, isAgent]);

  useEffect((): void => {
    const fetchFavorites = async (): Promise<void> => {
      if (!user || (!isBuyer && !isAgent) || properties.length === 0) {
        setFavoriteMap({});
        return;
      }

      try {
        const propertyIds = properties.map((p) => p._id).filter(Boolean);
        const res = await fetch("/api/buyer/favorites/batch-check", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ propertyIds }),
        });

        if (!res.ok) {
          setFavoriteMap({});
          return;
        }

        const data = (await res.json()) as BatchFavoritesResponse;
        setFavoriteMap(data.favorites ?? {});
      } catch (err) {
        console.error("Batch favorites check error:", err);
        setFavoriteMap({});
      }
    };

    fetchFavorites();
  }, [user, isBuyer, isAgent, properties]);

  // Fetch buyer profile (always for buyers — drives visible toggle / CTA)
  useEffect(() => {
    if (!user || !isBuyer) {
      setBuyerProfileLoaded(false);
      setBuyerProfile(null);
      return;
    }
    const ac = new AbortController();
    setBuyerProfileLoaded(false);
    fetch("/api/buyer/profile", { credentials: "include", signal: ac.signal })
      .then(async (r) => {
        if (!r.ok) throw new Error("profile request failed");
        return r.json() as Promise<{ profile?: { buyerProfile?: BuyerProfileData } }>;
      })
      .then((d) => {
        const bp: BuyerProfileData = (d.profile?.buyerProfile ?? {}) as BuyerProfileData;
        setBuyerProfile(bp);
      })
      .catch((err: unknown) => {
        const name = err instanceof Error ? err.name : "";
        if (name === "AbortError") return;
        setBuyerProfile({});
      })
      .finally(() => {
        if (ac.signal.aborted) return;
        setBuyerProfileLoaded(true);
      });
    return () => ac.abort();
  }, [user, isBuyer]);

  // Auto-apply smart search once when buyer visits listings without filters (unless disabled in localStorage)
  useEffect((): void => {
    if (!buyerProfile || !buyerHasSavedPreferences(buyerProfile) || autoAppliedSmartSearch) return;
    if (typeof window !== "undefined" && localStorage.getItem(STORAGE_REQUIREMENTS_KEY) === "false") {
      return;
    }
    if (hasRelevantListingFilters(searchParams)) return;
    applySmartSearch();
    setAutoAppliedSmartSearch(true);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [buyerProfile, autoAppliedSmartSearch, searchParams]);

  function applySmartSearch(): void {
    if (!buyerProfile || !buyerHasSavedPreferences(buyerProfile)) return;
    const params = new URLSearchParams();
    const districtSet = new Set<string>();
    if (buyerProfile.firstChoiceDistrict?.trim()) {
      districtSet.add(buyerProfile.firstChoiceDistrict.trim());
    }
    if (buyerProfile.secondChoiceDistrict?.trim()) {
      districtSet.add(buyerProfile.secondChoiceDistrict.trim());
    }
    for (const d of buyerProfile.preferredDistricts ?? []) {
      if (typeof d === "string" && d.trim()) districtSet.add(d.trim());
    }
    districtSet.forEach((d) => params.append("district", d));
    (buyerProfile.preferredMrt ?? []).forEach((m) => {
      if (typeof m === "string" && m.trim()) params.append("mrt", m.trim());
    });
    (buyerProfile.preferredPropertyTypes ?? []).forEach((t) => params.append("houseType", t));
    (buyerProfile.preferredTenure ?? []).forEach((t) => params.append("tenure", t));
    (buyerProfile.preferredCondition ?? []).forEach((c) => params.append("condition", c));
    (buyerProfile.preferredFacing ?? []).forEach((f) => params.append("facing", f));
    if (buyerProfile.minBedrooms !== undefined) {
      const label = buyerProfile.minBedrooms === 0 ? "Studio" : String(buyerProfile.minBedrooms);
      params.append("bedrooms", label);
    }
    if (buyerProfile.budgetRange) {
      const range = BUDGET_TO_RANGE[buyerProfile.budgetRange];
      if (range?.min) params.set("priceMin", String(range.min));
      if (range?.max) params.set("priceMax", String(range.max));
    } else {
      if (buyerProfile.minBudget !== undefined) params.set("priceMin", String(buyerProfile.minBudget));
      if (buyerProfile.maxBudget !== undefined) params.set("priceMax", String(buyerProfile.maxBudget));
    }
    if (buyerProfile.landSizeMin !== undefined) params.set("landSizeMin", String(buyerProfile.landSizeMin));
    if (buyerProfile.landSizeMax !== undefined) params.set("landSizeMax", String(buyerProfile.landSizeMax));
    (buyerProfile.mustHaveFeatures ?? [])
      .filter((f) => ["Lift","Pool","Granny Room"].includes(f))
      .forEach((f) => params.append("amenities", f));
    params.set(URL_FROM_REQUIREMENTS, "1");
    if (typeof window !== "undefined") {
      localStorage.setItem(STORAGE_REQUIREMENTS_KEY, "true");
    }
    setRequirementsOptOut(false);
    router.push(`/listings?${params.toString()}`);
  }

  function disableRequirementsMode(): void {
    if (typeof window !== "undefined") {
      localStorage.setItem(STORAGE_REQUIREMENTS_KEY, "false");
    }
    setRequirementsOptOut(true);
    setAutoAppliedSmartSearch(true);
    router.replace("/listings");
  }

  function enableRequirementsMode(): void {
    if (typeof window !== "undefined") {
      localStorage.setItem(STORAGE_REQUIREMENTS_KEY, "true");
    }
    setRequirementsOptOut(false);
    setAutoAppliedSmartSearch(false);
    if (buyerProfile) {
      applySmartSearch();
    }
  }

  const preferencesModeActive = isBuyer && searchParams.get(URL_FROM_REQUIREMENTS) === "1";
  const hasBuyerPrefs = buyerHasSavedPreferences(buyerProfile);
  const manualFiltersWithoutRequirementsFlag =
    hasBuyerPrefs &&
    hasRelevantListingFilters(searchParams) &&
    searchParams.get(URL_FROM_REQUIREMENTS) !== "1";

  // Handle favorite status changes from PropertyCard components
  const handleFavoriteChange = (): void => {
    // No-op: favorite status is managed at PropertyCard level
    // This callback is provided for PropertyCard's onFavoriteChange prop
  };

  // Server applies district, MRT, tenure, houseType, price, and single
  // bedroom/bathroom. Client handles everything else, plus OR-style multi bedroom/bath.
  const filteredProperties = useMemo((): IProperty[] => {
    const hasMultiBedrooms = effectiveSearchParams.getAll("bedrooms").length > 1;
    const hasMultiBathrooms = effectiveSearchParams.getAll("bathrooms").length > 1;

    return properties.filter((p: IProperty): boolean => {
      if (!p || typeof p !== "object") {
        return false;
      }
      if (
        !matchesLandSizeRange(
          p,
          effectiveSearchParams.get("landSizeMin"),
          effectiveSearchParams.get("landSizeMax")
        )
      ) {
        return false;
      }
      if (hasMultiBedrooms && !matchesBedrooms(p, effectiveSearchParams.getAll("bedrooms"))) {
        return false;
      }
      if (
        hasMultiBathrooms &&
        !matchesBathrooms(p, effectiveSearchParams.getAll("bathrooms"))
      ) {
        return false;
      }
      if (!matchesFacing(p, effectiveSearchParams.getAll("facing"))) {
        return false;
      }
      if (!matchesCondition(p, effectiveSearchParams.getAll("condition"))) {
        return false;
      }
      if (!matchesStreet(p, effectiveSearchParams.get("street"))) {
        return false;
      }
      if (!matchesHouseNumber(p, effectiveSearchParams.get("houseNumber"))) {
        return false;
      }
      if (!matchesAmenities(p, effectiveSearchParams.getAll("amenities"))) {
        return false;
      }
      if (!matchesListingType(p, effectiveSearchParams.getAll("listingType"))) {
        return false;
      }
      if (
        effectiveSearchParams.get("openToCobroke") === "true" &&
        !(p as { openToCobroke?: boolean }).openToCobroke
      ) {
        return false;
      }
      return true;
    });
  }, [effectiveSearchParams, properties]);

  return (
    <div className="bg-gray-50 min-h-screen py-6 sm:py-10">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 space-y-6 sm:space-y-8">

        {/* Buyer: Property Requirements strip (loading slot so the bar is never “missing”) */}
        {!authLoading && isBuyer && !buyerProfileLoaded && (
          <div className="flex items-center gap-3 rounded-2xl border border-dashed border-gray-300 bg-white px-4 py-3 shadow-sm">
            <Sparkles className="text-gray-400 shrink-0 animate-pulse" size={20} aria-hidden />
            <p className="text-sm text-gray-600">Loading your Property Requirements…</p>
          </div>
        )}

        {!authLoading && isBuyer && buyerProfileLoaded && (
          <div
            className={`flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 rounded-2xl border px-4 py-3 shadow-sm ${
              hasBuyerPrefs && preferencesModeActive
                ? "border-red-200 bg-red-50/90"
                : "border-gray-200 bg-white"
            }`}
          >
            <div className="flex items-start gap-3 min-w-0">
              <Sparkles
                className={hasBuyerPrefs && preferencesModeActive ? "text-red-600" : "text-gray-500"}
                size={20}
                aria-hidden
              />
              <div className="min-w-0">
                {!hasBuyerPrefs ? (
                  <>
                    <p className="text-sm font-semibold text-gray-900">Property Requirements</p>
                    <p className="text-xs text-gray-600 mt-0.5">
                      Complete your questionnaire to enable personalized listings and the match toggle below.
                    </p>
                  </>
                ) : preferencesModeActive ? (
                  <>
                    <p className="text-sm font-semibold text-gray-900">
                      Showing listings based on your Property Requirements
                    </p>
                    <p className="text-xs text-gray-600 mt-0.5">
                      Filters match your saved answers. Turn the switch off to browse all properties.
                    </p>
                  </>
                ) : manualFiltersWithoutRequirementsFlag ? (
                  <>
                    <p className="text-sm font-semibold text-gray-900">Manual filters active</p>
                    <p className="text-xs text-gray-600 mt-0.5">
                      Turn matching on to replace the sidebar filters with your saved Property Requirements.
                    </p>
                  </>
                ) : (
                  <>
                    <p className="text-sm font-semibold text-gray-900">Property Requirements matching</p>
                    <p className="text-xs text-gray-600 mt-0.5">
                      Turn the switch on to filter listings using your saved questionnaire (no need to re-enter each visit).
                    </p>
                  </>
                )}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0 lg:justify-end">
              {hasBuyerPrefs ? (
                <>
                  <span className="text-xs font-medium text-gray-600 whitespace-nowrap">Match my requirements</span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={preferencesModeActive}
                    aria-label={preferencesModeActive ? "Turn off property requirements matching" : "Turn on property requirements matching"}
                    onClick={() => (preferencesModeActive ? disableRequirementsMode() : enableRequirementsMode())}
                    className={`relative h-8 w-14 shrink-0 rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-red-400 focus:ring-offset-2 ${
                      preferencesModeActive ? "bg-red-600" : "bg-gray-300"
                    }`}
                  >
                    <span
                      className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-transform ${
                        preferencesModeActive ? "right-1" : "left-1"
                      }`}
                    />
                  </button>
                  <Link
                    href="/buyer/profile"
                    className="text-xs font-semibold text-red-700 hover:text-red-900 underline underline-offset-2 whitespace-nowrap"
                  >
                    Edit requirements
                  </Link>
                </>
              ) : (
                <Link
                  href="/buyer/profile"
                  className="inline-flex items-center rounded-full bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-700 transition"
                >
                  Set Property Requirements
                </Link>
              )}
            </div>
          </div>
        )}

        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 sm:gap-6">
          <div>
            <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-gray-900">
              Properties in Singapore
            </h1>
            <p className="text-sm text-gray-600 mt-1">
              {loading ? "Loading..." : `${filteredProperties.length} ${filteredProperties.length === 1 ? "property" : "properties"} found`}
            </p>
          </div>

          {/* Active Filter Badges */}
          {Object.values(searchParams).some((v) => v) && (
            <div className="flex flex-wrap gap-2">
              {searchParams.get("houseType") && (
                <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
                  {searchParams.get("houseType")} ✕
                </span>
              )}
              {searchParams.get("district") && (
                <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                  {searchParams.get("district")} ✕
                </span>
              )}
              {searchParams.get("price") && (
                <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                  {searchParams.get("price")} ✕
                </span>
              )}
              {searchParams.get("bedrooms") && (
                <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-purple-100 text-purple-800">
                  {searchParams.get("bedrooms")}+ bed ✕
                </span>
              )}
              {searchParams.get("amenities") && (
                <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                  {searchParams.getAll("amenities").length} amenity/amenities ✕
                </span>
              )}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[300px_1fr] gap-6 lg:gap-8">
          <div className="hidden lg:block">
            <ListingFilters isAgent={isAgent} />
          </div>

          <section>
            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-6">
                {Array.from({ length: 6 }).map((_, i) => (
                  <PropertyCardSkeleton key={i} />
                ))}
              </div>
            ) : filteredProperties.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-6">
                {filteredProperties.map((p: IProperty) => (
                  <PropertyCard
                    key={p._id}
                    property={p}
                    isFavoritedByUser={favoriteMap[p._id] ?? false}
                    onFavoriteChange={handleFavoriteChange}
                  />
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  No properties found
                </h3>
                <p className="text-gray-600">
                  Try adjusting your filters
                </p>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};

export default ListingsClient;
