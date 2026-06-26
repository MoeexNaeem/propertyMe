import { findNearbySchools } from "@/lib/locationIntel/schoolsLookup";
import { getSchoolsDataset } from "@/lib/locationIntel/loadDataset";
import {
  getOneMapAccessToken,
  resolvePrimarySchoolThemeQueryName,
} from "@/lib/services/onemap";

/**
 * GET /api/health/onemap-schools?lat=1.351&lng=103.845
 * Ops probe — verifies OneMap auth + primary-school theme lookup on Cloud Run.
 */
export async function GET(req: Request): Promise<Response> {
  const url = new URL(req.url);
  const lat = Number(url.searchParams.get("lat") ?? "1.35135585967389");
  const lng = Number(url.searchParams.get("lng") ?? "103.844803679026");

  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return Response.json(
      { status: "error", error: "Invalid lat/lng query params" },
      { status: 400 }
    );
  }

  const token = await getOneMapAccessToken();
  if (!token) {
    return Response.json(
      {
        status: "error",
        onemapAuth: false,
        error: "OneMap credentials not configured",
      },
      { status: 503 }
    );
  }

  const queryName = await resolvePrimarySchoolThemeQueryName(token);
  const schools = await findNearbySchools(token, lat, lng);

  const hasSchools =
    schools.within1km.length > 0 || schools.within2km.length > 0;
  const dataset = getSchoolsDataset();
  const ok = hasSchools;

  return Response.json(
    {
      status: ok ? "ok" : "error",
      onemapAuth: true,
      themeQueryName: queryName,
      datasetFallbackAvailable: (dataset?.features?.length ?? 0) > 0,
      datasetSchoolCount: dataset?.features?.length ?? 0,
      testCoordinates: { lat, lng },
      within1km: schools.within1km,
      within2km: schools.within2km.filter((s) => s.distanceM > 1000),
      within2kmAll: schools.within2km,
    },
    { status: ok ? 200 : 503 }
  );
}
