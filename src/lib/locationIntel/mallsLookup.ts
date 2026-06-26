import type { IMallPOI } from "@/lib/models/Property";
import { haversineDistanceM } from "@/lib/services/onemap";

const ONEMAP_THEMES_URL = "https://www.onemap.gov.sg/api/public/themesvc/retrieveTheme";

export interface MallsResult {
  malls: IMallPOI[];
}

interface OneMapThemeResult {
  NAME?: string;
  name?: string;
  LATITUDE?: string | number;
  LONGITUDE?: string | number;
  latitude?: string | number;
  longitude?: string | number;
}

export async function findNearbyMalls(
  token: string,
  lat: number,
  lng: number,
  radiusM: number = 2000
): Promise<MallsResult> {
  try {
    const url = new URL(ONEMAP_THEMES_URL);
    url.searchParams.set("queryName", "SHOPPING_MALL");
    url.searchParams.set("token", token);

    const res = await fetch(url.toString(), {
      headers: {
        Authorization: token.startsWith("Bearer ") ? token : `Bearer ${token}`,
      },
      cache: "no-store",
    });
    if (!res.ok) return { malls: [] };

    const data = (await res.json()) as { SrchResults?: OneMapThemeResult[] };
    const results: IMallPOI[] = [];

    for (const item of data?.SrchResults ?? []) {
      const itemLat = parseFloat(String(item.LATITUDE ?? item.latitude ?? ""));
      const itemLng = parseFloat(String(item.LONGITUDE ?? item.longitude ?? ""));
      const name = item.NAME ?? item.name ?? "Unknown Mall";

      if (!Number.isFinite(itemLat) || !Number.isFinite(itemLng)) continue;

      const distM = haversineDistanceM(lat, lng, itemLat, itemLng);
      if (distM <= radiusM) {
        results.push({ name: String(name), distanceM: Math.round(distM) });
      }
    }

    results.sort((a, b) => a.distanceM - b.distanceM);
    return { malls: results.slice(0, 10) };
  } catch {
    return { malls: [] };
  }
}
