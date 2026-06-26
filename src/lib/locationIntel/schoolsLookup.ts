import type { ISchoolPOI } from "@/lib/models/Property";
import { getSchoolsDataset } from "@/lib/locationIntel/loadDataset";
import {
  boundingBoxExtents,
  haversineDistanceM,
  onemapRetrieveTheme,
  parseOneMapThemeLatLng,
  parseOneMapThemeName,
  resolvePrimarySchoolThemeQueryName,
} from "@/lib/services/onemap";

export interface SchoolsResult {
  within1km: ISchoolPOI[];
  within2km: ISchoolPOI[];
}

function capSchoolLists(within2km: ISchoolPOI[]): SchoolsResult {
  within2km.sort((a, b) => a.distanceM - b.distanceM);
  return {
    within1km: within2km.filter((s) => s.distanceM <= 1000).slice(0, 10),
    within2km: within2km.slice(0, 20),
  };
}

function findNearbySchoolsFromDataset(lat: number, lng: number): SchoolsResult {
  const dataset = getSchoolsDataset();
  if (!dataset) return { within1km: [], within2km: [] };

  const within2km: ISchoolPOI[] = [];

  for (const feature of dataset.features) {
    const props = (feature.properties ?? {}) as Record<string, unknown>;
    const geom = feature.geometry as
      | { type?: string; coordinates?: [number, number] }
      | undefined;
    const coordLng = geom?.coordinates?.[0];
    const coordLat = geom?.coordinates?.[1];
    const schoolLat = props.latitude ?? props.lat ?? props.LATITUDE ?? coordLat;
    const schoolLng = props.longitude ?? props.lng ?? props.LONGITUDE ?? coordLng;
    const name = props.school_name ?? props.name ?? props.NAME ?? "Unknown School";

    if (schoolLat == null || schoolLng == null) continue;

    const distM = haversineDistanceM(lat, lng, Number(schoolLat), Number(schoolLng));
    if (!Number.isFinite(distM) || distM > 2000) continue;

    within2km.push({
      name: String(name),
      distanceM: Math.round(distM),
      type:
        (props.nature_code as string | undefined) ??
        (props.school_type as string | undefined) ??
        undefined,
    });
  }

  return capSchoolLists(within2km);
}

/** Primary schools within 1 km / 2 km via OneMap Themes API (same credentials as MRT walk). */
export async function findNearbySchools(
  token: string,
  lat: number,
  lng: number
): Promise<SchoolsResult> {
  const queryName = await resolvePrimarySchoolThemeQueryName(token);
  if (!queryName) {
    return findNearbySchoolsFromDataset(lat, lng);
  }

  try {
    const extents = boundingBoxExtents(lat, lng, 2200);
    const data = await onemapRetrieveTheme(token, queryName, extents);
    const within2km: ISchoolPOI[] = [];
    const seen = new Set<string>();

    for (const item of data.SrchResults ?? []) {
      if (item.FeatCount != null) continue;

      const coords = parseOneMapThemeLatLng(item);
      if (!coords) continue;

      const name = parseOneMapThemeName(item);
      const key = name.toLowerCase();
      if (seen.has(key)) continue;

      const distM = haversineDistanceM(lat, lng, coords.lat, coords.lng);
      if (!Number.isFinite(distM) || distM > 2000) continue;

      seen.add(key);
      within2km.push({
        name,
        distanceM: Math.round(distM),
        type: "primary",
      });
    }

    if (within2km.length > 0) {
      return capSchoolLists(within2km);
    }
  } catch {
    // fall back to optional local schools.json dataset if present
  }

  return findNearbySchoolsFromDataset(lat, lng);
}
