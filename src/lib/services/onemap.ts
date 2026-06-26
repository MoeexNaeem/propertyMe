/**
 * OneMap REST helpers.
 * Auth: Cloud Run secrets Onemap_API_email / Onemap_API_password, or ONEMAP_API_* locally.
 * Optional ONEMAP_ACCESS_TOKEN (JWT ~3 days) for local testing.
 * @see https://www.onemap.gov.sg/apidocs/
 */

import NodeCache from "node-cache";

const ONEMAP_BASE = "https://www.onemap.gov.sg";
const tokenCache = new NodeCache({ stdTTL: 23 * 60 * 60 }); // 23 hours
const TOKEN_CACHE_KEY = "onemap_token";

/** Cloud Run secret names; ONEMAP_* kept for local .env */
function onemapEnv(key: "email" | "password"): string | undefined {
  if (key === "email") {
    return (
      process.env.Onemap_API_email?.trim() ||
      process.env.ONEMAP_API_EMAIL?.trim() ||
      undefined
    );
  }
  return (
    process.env.Onemap_API_password?.trim() ||
    process.env.ONEMAP_API_PASSWORD?.trim() ||
    undefined
  );
}

export async function getOneMapAccessToken(): Promise<string | null> {
  const cached = tokenCache.get<string>(TOKEN_CACHE_KEY);
  if (cached) return cached;

  const staticToken = process.env.ONEMAP_ACCESS_TOKEN?.trim();
  if (staticToken) {
    tokenCache.set(TOKEN_CACHE_KEY, staticToken);
    return staticToken;
  }

  const email = onemapEnv("email");
  const password = onemapEnv("password");
  if (!email || !password) return null;

  try {
    const res = await fetch("https://www.onemap.gov.sg/api/auth/post/getToken", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      cache: "no-store",
      body: JSON.stringify({ email, password }),
    });
    if (!res.ok) return null;

    const data = (await res.json()) as { access_token?: string };
    const token = data?.access_token?.trim();
    if (!token) return null;

    tokenCache.set(TOKEN_CACHE_KEY, token);
    return token;
  } catch {
    return null;
  }
}

function authHeaders(token: string): HeadersInit {
  return { Authorization: token };
}

/** Themes API requires Bearer token per OneMap docs error messages. */
function themeAuthHeaders(token: string): HeadersInit {
  const value = token.startsWith("Bearer ") ? token : `Bearer ${token}`;
  return { Authorization: value };
}

export interface OneMapSearchHit {
  readonly LATITUDE: string;
  readonly LONGITUDE: string;
  readonly ADDRESS?: string;
  readonly POSTAL?: string;
}

export interface OneMapSearchResponse {
  readonly found?: number;
  readonly results?: OneMapSearchHit[];
}

export async function onemapSearchAddress(
  token: string,
  searchVal: string
): Promise<OneMapSearchResponse> {
  const params = new URLSearchParams({
    searchVal: searchVal.trim(),
    returnGeom: "Y",
    getAddrDetails: "Y",
    pageNum: "1",
  });
  const url = `${ONEMAP_BASE}/api/common/elastic/search?${params.toString()}`;
  const res = await fetch(url, { headers: authHeaders(token), cache: "no-store" });
  if (!res.ok) {
    throw new Error(`OneMap search HTTP ${res.status}`);
  }
  return (await res.json()) as OneMapSearchResponse;
}

export interface NearestMrtStop {
  readonly id: string;
  readonly name: string;
  readonly lat: number;
  readonly lon: number;
  readonly road?: string;
}

export async function onemapGetNearestMrtStops(
  token: string,
  latitude: number,
  longitude: number,
  radiusInMeters: number = 3000
): Promise<NearestMrtStop[]> {
  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    radius_in_meters: String(radiusInMeters),
  });
  const url = `${ONEMAP_BASE}/api/public/nearbysvc/getNearestMrtStops?${params.toString()}`;
  const res = await fetch(url, { headers: authHeaders(token), cache: "no-store" });
  if (!res.ok) {
    throw new Error(`OneMap nearest MRT HTTP ${res.status}`);
  }
  const data = (await res.json()) as Array<{
    id: string;
    name: string;
    lat: number;
    lon: number;
    road?: string;
  }>;
  if (!Array.isArray(data)) {
    return [];
  }
  return data.map((r) => ({
    id: String(r.id),
    name: String(r.name),
    lat: Number(r.lat),
    lon: Number(r.lon),
    road: r.road,
  }));
}

export interface WalkRouteSummary {
  readonly totalTimeSec: number;
  readonly totalDistanceM: number;
}

/** Walking route; returns null if no path (404) or bad response */
export async function onemapWalkingRoute(
  token: string,
  startLat: number,
  startLng: number,
  endLat: number,
  endLng: number
): Promise<WalkRouteSummary | null> {
  const start = `${startLat},${startLng}`;
  const end = `${endLat},${endLng}`;
  const params = new URLSearchParams({ start, end, routeType: "walk" });
  const url = `${ONEMAP_BASE}/api/public/routingsvc/route?${params.toString()}`;
  const res = await fetch(url, { headers: authHeaders(token), cache: "no-store" });
  if (res.status === 404) {
    return null;
  }
  if (!res.ok) {
    throw new Error(`OneMap routing HTTP ${res.status}`);
  }
  const data = (await res.json()) as {
    status?: number;
    status_message?: string;
    route_summary?: {
      total_time?: number;
      total_distance?: number;
    };
  };
  const summary = data.route_summary;
  if (
    data.status !== 0 ||
    summary == null ||
    typeof summary.total_time !== "number" ||
    typeof summary.total_distance !== "number"
  ) {
    return null;
  }
  return {
    totalTimeSec: summary.total_time,
    totalDistanceM: summary.total_distance,
  };
}

export function haversineDistanceM(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

const ONEMAP_THEMES_URL = `${ONEMAP_BASE}/api/public/themesvc/retrieveTheme`;
const ONEMAP_ALL_THEMES_URL = `${ONEMAP_BASE}/api/public/themesvc/getAllThemesInfo`;
const themesListCache = new NodeCache({ stdTTL: 24 * 60 * 60 });
const PRIMARY_SCHOOL_THEME_CACHE_KEY = "onemap_primary_school_theme";

/** Bounding box string for OneMap retrieveTheme extents (lat1,lng1,lat2,lng2). */
export function boundingBoxExtents(
  lat: number,
  lng: number,
  radiusM: number
): string {
  const latDelta = radiusM / 111_320;
  const lngDelta = radiusM / (111_320 * Math.cos((lat * Math.PI) / 180));
  const lat1 = lat - latDelta;
  const lat2 = lat + latDelta;
  const lng1 = lng - lngDelta;
  const lng2 = lng + lngDelta;
  return `${lat1},${lng1},${lat2},${lng2}`;
}

export interface OneMapThemeRecord {
  readonly FeatCount?: number;
  readonly NAME?: string;
  readonly name?: string;
  readonly DESCRIPTION?: string;
  readonly description?: string;
  readonly Lat?: string | number;
  readonly Lng?: string | number;
  readonly LATITUDE?: string | number;
  readonly LONGITUDE?: string | number;
  readonly latitude?: string | number;
  readonly longitude?: string | number;
}

export interface OneMapThemeResponse {
  readonly SrchResults?: OneMapThemeRecord[];
}

export async function onemapRetrieveTheme(
  token: string,
  queryName: string,
  extents?: string
): Promise<OneMapThemeResponse> {
  const url = new URL(ONEMAP_THEMES_URL);
  url.searchParams.set("queryName", queryName);
  if (extents) url.searchParams.set("extents", extents);

  const res = await fetch(url.toString(), {
    headers: themeAuthHeaders(token),
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`OneMap retrieveTheme HTTP ${res.status}`);
  }
  return (await res.json()) as OneMapThemeResponse;
}

async function onemapGetThemeInfo(
  token: string,
  queryName: string
): Promise<OneMapThemeInfoRow | null> {
  const url = new URL(`${ONEMAP_BASE}/api/public/themesvc/getThemeInfo`);
  url.searchParams.set("queryName", queryName);
  const res = await fetch(url.toString(), {
    headers: themeAuthHeaders(token),
    cache: "no-store",
  });
  if (!res.ok) return null;
  const data = (await res.json()) as { Theme_Names?: OneMapThemeInfoRow[] };
  return data.Theme_Names?.[0] ?? null;
}

function themeRecordHasPoi(row: OneMapThemeRecord): boolean {
  if (row.FeatCount != null) return false;
  if (row.NAME || row.name) return true;
  return parseOneMapThemeLatLng(row) != null;
}

function themeResponseHasPois(data: OneMapThemeResponse): boolean {
  return (data.SrchResults ?? []).some(themeRecordHasPoi);
}

interface OneMapThemeInfoRow {
  readonly THEMENAME?: string;
  readonly QUERYNAME?: string;
}

/** Resolve OneMap theme queryName for MOE primary schools (cached 24h). */
export async function resolvePrimarySchoolThemeQueryName(
  token: string
): Promise<string | null> {
  const cached = themesListCache.get<string>(PRIMARY_SCHOOL_THEME_CACHE_KEY);
  if (cached) return cached;

  const fallbacks = [
    "primaryschools",
    "primaryschool",
    "PRIMARY_SCHOOLS",
    "moeschools",
    "schooldirectory",
    "schools",
  ];

  try {
    const url = new URL(ONEMAP_ALL_THEMES_URL);
    url.searchParams.set("moreInfo", "Y");
    const res = await fetch(url.toString(), {
      headers: themeAuthHeaders(token),
      cache: "no-store",
    });
    if (res.ok) {
      const data = (await res.json()) as { Theme_Names?: OneMapThemeInfoRow[] };
      const rows = data.Theme_Names ?? [];
      const match =
        rows.find((row) => {
          const name = `${row.THEMENAME ?? ""} ${row.QUERYNAME ?? ""}`.toLowerCase();
          return name.includes("primary") && name.includes("school");
        }) ??
        rows.find((row) => {
          const name = `${row.THEMENAME ?? ""} ${row.QUERYNAME ?? ""}`.toLowerCase();
          return name.includes("primaryschool");
        });
      if (match?.QUERYNAME) {
        themesListCache.set(PRIMARY_SCHOOL_THEME_CACHE_KEY, match.QUERYNAME);
        return match.QUERYNAME;
      }
    }
  } catch {
    // fall through to static names
  }

  for (const queryName of fallbacks) {
    try {
      const info = await onemapGetThemeInfo(token, queryName);
      if (!info?.QUERYNAME) continue;

      const data = await onemapRetrieveTheme(
        token,
        info.QUERYNAME,
        boundingBoxExtents(1.3521, 103.8198, 2500)
      );
      if (themeResponseHasPois(data)) {
        themesListCache.set(PRIMARY_SCHOOL_THEME_CACHE_KEY, info.QUERYNAME);
        return info.QUERYNAME;
      }
    } catch {
      continue;
    }
  }

  return null;
}

export function parseOneMapThemeLatLng(
  item: OneMapThemeRecord
): { lat: number; lng: number } | null {
  const latLngRaw = (item as { LatLng?: string }).LatLng;
  if (typeof latLngRaw === "string" && latLngRaw && !latLngRaw.startsWith("[[")) {
    const [latPart, lngPart] = latLngRaw.split(",");
    const latFromPair = parseFloat(String(latPart ?? "").trim());
    const lngFromPair = parseFloat(String(lngPart ?? "").trim());
    if (Number.isFinite(latFromPair) && Number.isFinite(lngFromPair)) {
      return { lat: latFromPair, lng: lngFromPair };
    }
  }

  const lat = parseFloat(
    String(item.LATITUDE ?? item.Lat ?? item.latitude ?? "")
  );
  const lng = parseFloat(
    String(item.LONGITUDE ?? item.Lng ?? item.longitude ?? "")
  );
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  return { lat, lng };
}

export function parseOneMapThemeName(item: OneMapThemeRecord): string {
  return String(
    item.NAME ?? item.name ?? item.DESCRIPTION ?? item.description ?? "Unknown School"
  ).trim();
}
