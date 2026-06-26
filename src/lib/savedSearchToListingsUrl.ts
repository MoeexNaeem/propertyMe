/** Build /listings URL query string from saved search filters. */

import { expandSavedSearchPropertyTypes } from "@/lib/filterOptions";

export interface ListingsSearchFilters {
  listingType?: string[];
  propertyTypes?: string[];
  districts?: string[];
  priceMin?: number;
  priceMax?: number;
  minBedrooms?: number;
  maxBedrooms?: number;
  tenure?: string[];
  facing?: string[];
  condition?: string[];
  mrt?: string[];
  landSizeMin?: number;
  landSizeMax?: number;
  amenities?: string[];
}

export function savedSearchFiltersToListingsUrl(filters: ListingsSearchFilters): string {
  const params = new URLSearchParams();

  filters.listingType?.forEach((t) => params.append("listingType", t));
  expandSavedSearchPropertyTypes(filters.propertyTypes ?? []).forEach((t) =>
    params.append("houseType", t)
  );
  filters.districts?.forEach((d) => params.append("district", d));
  filters.tenure?.forEach((t) => params.append("tenure", t));
  filters.mrt?.forEach((m) => params.append("mrt", m));
  filters.condition?.forEach((c) => params.append("condition", c));
  filters.facing?.forEach((f) => params.append("facing", f));
  filters.amenities?.forEach((a) => params.append("amenities", a));

  if (filters.priceMin !== undefined && filters.priceMin > 0) {
    params.set("priceMin", String(filters.priceMin));
  }
  if (filters.priceMax !== undefined && filters.priceMax > 0) {
    params.set("priceMax", String(filters.priceMax));
  }
  if (filters.minBedrooms !== undefined) {
    const br = filters.minBedrooms === 0 ? "Studio" : String(filters.minBedrooms);
    params.append("bedrooms", br);
  }
  if (filters.landSizeMin !== undefined && filters.landSizeMin > 0) {
    params.set("landSizeMin", String(filters.landSizeMin));
  }
  if (filters.landSizeMax !== undefined && filters.landSizeMax > 0) {
    params.set("landSizeMax", String(filters.landSizeMax));
  }

  const qs = params.toString();
  return qs ? `/listings?${qs}` : "/listings";
}
