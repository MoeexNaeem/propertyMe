import type { LocationIntelStatus } from "@/lib/models/Property";
import { findNearbyHawkerCentres } from "@/lib/locationIntel/hawkersLookup";
import { findNearbyMalls } from "@/lib/locationIntel/mallsLookup";
import { findNearbySchools } from "@/lib/locationIntel/schoolsLookup";
import { lookupLandedZoning } from "@/lib/locationIntel/zoningLookup";
import {
  getOneMapAccessToken,
  haversineDistanceM,
  onemapGetNearestMrtStops,
  onemapSearchAddress,
  onemapWalkingRoute,
  type NearestMrtStop,
} from "@/lib/services/onemap";

export interface PropertyLocationIntelPatch {
  readonly geo?: {
    lat: number;
    lng: number;
    source: string;
    geocodedAt: Date;
  };
  readonly postalCode?: string;
  readonly walkingMinutesToNearestMrt?: number;
  readonly walkingDistanceToNearestMrtM?: number;
  readonly nearestMrtStationId?: string;
  readonly nearestMrtStationLabel?: string;
  readonly landedZoningType?: string;
  readonly landedZoningPlanningArea?: string;
  readonly landedZoningSource?: string;
  readonly landedZoningComputedAt?: Date;
  readonly schoolsWithin1km?: Array<{ name: string; distanceM: number; type?: string }>;
  readonly schoolsWithin2km?: Array<{ name: string; distanceM: number; type?: string }>;
  readonly schoolsComputedAt?: Date;
  readonly nearbyMalls?: Array<{ name: string; distanceM: number }>;
  readonly mallsComputedAt?: Date;
  readonly nearbyHawkerCentres?: Array<{ name: string; distanceM: number }>;
  readonly hawkerCentresComputedAt?: Date;
  readonly locationIntelStatus: LocationIntelStatus;
  readonly locationIntelError?: string;
  readonly locationIntelComputedAt: Date;
}

function normalizePostal(s: string): string | undefined {
  const d = s.replace(/\D/g, "");
  if (d.length === 6) return d;
  return undefined;
}

/** Build OneMap search text: prefer 6-digit postal, else street address */
export function buildOneMapSearchVal(input: {
  postalCode?: string;
  houseNumber?: string;
  streetName?: string;
}): string | undefined {
  const p = input.postalCode ? normalizePostal(input.postalCode) : undefined;
  if (p) return p;
  const h = input.houseNumber?.trim();
  const st = input.streetName?.trim();
  if (h && st) return `${h} ${st} Singapore`;
  if (st) return `${st} Singapore`;
  return undefined;
}

async function applyPoiEnrichment(
  intelUpdate: Record<string, unknown>,
  token: string,
  lat: number,
  lng: number,
  now: Date
): Promise<void> {
  try {
    const zoning = lookupLandedZoning(lat, lng);
    intelUpdate.landedZoningType = zoning.type ?? undefined;
    intelUpdate.landedZoningPlanningArea = zoning.planningArea ?? undefined;
    intelUpdate.landedZoningSource = zoning.source;
    intelUpdate.landedZoningComputedAt = now;
  } catch {
    // best-effort enrichment
  }

  try {
    const schools = await findNearbySchools(token, lat, lng);
    intelUpdate.schoolsWithin1km = schools.within1km;
    intelUpdate.schoolsWithin2km = schools.within2km;
    intelUpdate.schoolsComputedAt = now;
  } catch {
    // best-effort enrichment
  }

  try {
    const malls = await findNearbyMalls(token, lat, lng);
    intelUpdate.nearbyMalls = malls.malls;
    intelUpdate.mallsComputedAt = now;
  } catch {
    // best-effort enrichment
  }

  try {
    const hawkers = findNearbyHawkerCentres(lat, lng);
    intelUpdate.nearbyHawkerCentres = hawkers.hawkerCentres;
    intelUpdate.hawkerCentresComputedAt = now;
  } catch {
    // best-effort enrichment
  }
}

/**
 * Computes geocode + nearest MRT walking time via OneMap (server-side only).
 * Schools and other POIs are enriched whenever geocoding succeeds, even if MRT fails.
 */
export async function enrichPropertyLocationIntel(input: {
  postalCode?: string;
  houseNumber?: string;
  streetName?: string;
}): Promise<PropertyLocationIntelPatch> {
  const now = new Date();
  const token = await getOneMapAccessToken();
  if (!token) {
    return {
      locationIntelStatus: "skipped",
      locationIntelError: "OneMap credentials not configured",
      locationIntelComputedAt: now,
    };
  }

  const searchVal = buildOneMapSearchVal(input);
  if (!searchVal) {
    return {
      locationIntelStatus: "skipped",
      locationIntelError: "Need postal code or house number + street for geocoding",
      locationIntelComputedAt: now,
    };
  }

  try {
    const search = await onemapSearchAddress(token, searchVal);
    const hit = search.results?.[0];
    if (!hit?.LATITUDE || !hit.LONGITUDE) {
      return {
        locationIntelStatus: "failed",
        locationIntelError: "OneMap search returned no coordinates",
        locationIntelComputedAt: now,
      };
    }

    const lat = Number(hit.LATITUDE);
    const lng = Number(hit.LONGITUDE);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return {
        locationIntelStatus: "failed",
        locationIntelError: "Invalid lat/lng from OneMap",
        locationIntelComputedAt: now,
      };
    }

    const postalNorm = input.postalCode
      ? normalizePostal(input.postalCode)
      : hit.POSTAL
        ? normalizePostal(String(hit.POSTAL))
        : undefined;

    const intelUpdate: Record<string, unknown> = {
      geo: {
        lat,
        lng,
        source: "onemap",
        geocodedAt: now,
      },
      ...(postalNorm ? { postalCode: postalNorm } : {}),
      locationIntelComputedAt: now,
    };

    await applyPoiEnrichment(intelUpdate, token, lat, lng, now);

    const stations = await onemapGetNearestMrtStops(token, lat, lng, 3500);
    if (stations.length === 0) {
      return {
        ...(intelUpdate as unknown as PropertyLocationIntelPatch),
        locationIntelStatus: "failed",
        locationIntelError: "No MRT/LRT stops within search radius",
      };
    }

    const sorted = [...stations].sort(
      (a, b) =>
        haversineDistanceM(lat, lng, a.lat, a.lon) -
        haversineDistanceM(lat, lng, b.lat, b.lon)
    );
    const candidates = sorted.slice(0, 4);

    let best: { station: NearestMrtStop; walk: { totalTimeSec: number; totalDistanceM: number } } | null =
      null;

    for (const station of candidates) {
      const walk = await onemapWalkingRoute(token, lat, lng, station.lat, station.lon);
      if (walk && (!best || walk.totalTimeSec < best.walk.totalTimeSec)) {
        best = { station, walk };
      }
    }

    if (!best) {
      return {
        ...(intelUpdate as unknown as PropertyLocationIntelPatch),
        locationIntelStatus: "failed",
        locationIntelError: "Could not compute walking route to nearby stations",
      };
    }

    const mins = Math.max(1, Math.round(best.walk.totalTimeSec / 60));

    return {
      ...(intelUpdate as unknown as PropertyLocationIntelPatch),
      walkingMinutesToNearestMrt: mins,
      walkingDistanceToNearestMrtM: Math.round(best.walk.totalDistanceM),
      nearestMrtStationId: best.station.id,
      nearestMrtStationLabel: best.station.name,
      locationIntelStatus: "ok",
    };
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : String(e);
    return {
      locationIntelStatus: "failed",
      locationIntelError: msg.slice(0, 500),
      locationIntelComputedAt: now,
    };
  }
}

type SchoolPOI = { name: string; distanceM: number; type?: string };

export interface ResolvedSchoolsPatch {
  schoolsWithin1km: SchoolPOI[];
  schoolsWithin2km: SchoolPOI[];
  schoolsComputedAt: Date;
  geo?: { lat: number; lng: number; source: string; geocodedAt: Date };
}

/** Geocode via OneMap search — same as enrichPropertyLocationIntel / MRT walk. */
async function resolvePropertyCoordinatesWithOneMap(
  token: string,
  property: {
    geo?: { lat: number; lng: number; source?: string };
    postalCode?: string;
    houseNumber?: string;
    streetName?: string;
    location?: string;
  }
): Promise<{ lat: number; lng: number; source: string } | null> {
  const existingLat = property.geo?.lat;
  const existingLng = property.geo?.lng;
  if (existingLat != null && existingLng != null) {
    return { lat: existingLat, lng: existingLng, source: property.geo?.source ?? "onemap" };
  }

  const searchVal =
    buildOneMapSearchVal({
      postalCode: property.postalCode,
      houseNumber: property.houseNumber,
      streetName: property.streetName,
    }) ?? property.location?.trim();
  if (!searchVal) return null;

  try {
    const search = await onemapSearchAddress(token, searchVal);
    const hit = search.results?.[0];
    const lat = Number(hit?.LATITUDE);
    const lng = Number(hit?.LONGITUDE);
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      return { lat, lng, source: "onemap" };
    }
  } catch {
    return null;
  }

  return null;
}

/**
 * Resolve nearby primary schools for a listing via OneMap (same token + geocode
 * flow as MRT walking distance). Skipped when OneMap credentials are not configured.
 */
export async function resolveSchoolsForProperty(property: {
  geo?: { lat: number; lng: number; source?: string };
  postalCode?: string;
  houseNumber?: string;
  streetName?: string;
  location?: string;
  schoolsWithin1km?: unknown[];
  schoolsWithin2km?: unknown[];
}): Promise<ResolvedSchoolsPatch | null> {
  const hasSchools =
    (property.schoolsWithin1km?.length ?? 0) > 0 ||
    (property.schoolsWithin2km?.length ?? 0) > 0;
  if (hasSchools) return null;

  const token = await getOneMapAccessToken();
  if (!token) return null;

  const coords = await resolvePropertyCoordinatesWithOneMap(token, property);
  if (!coords) return null;

  const schools = await findNearbySchools(token, coords.lat, coords.lng);
  if (schools.within1km.length === 0 && schools.within2km.length === 0) {
    return null;
  }

  const now = new Date();
  const patch: ResolvedSchoolsPatch = {
    schoolsWithin1km: schools.within1km,
    schoolsWithin2km: schools.within2km,
    schoolsComputedAt: now,
  };

  if (property.geo?.lat == null || property.geo?.lng == null) {
    patch.geo = {
      lat: coords.lat,
      lng: coords.lng,
      source: coords.source,
      geocodedAt: now,
    };
  }

  return patch;
}

/** @deprecated Use resolveSchoolsForProperty */
export async function backfillSchoolsForProperty(
  property: Parameters<typeof resolveSchoolsForProperty>[0]
): Promise<ResolvedSchoolsPatch | null> {
  return resolveSchoolsForProperty(property);
}
