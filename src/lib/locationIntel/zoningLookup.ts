import * as turf from "@turf/turf";
import { getURADataset } from "@/lib/locationIntel/loadDataset";

export interface ZoningResult {
  type: string | null;
  planningArea: string | null;
  source: string;
}

export function lookupLandedZoning(lat: number, lng: number): ZoningResult {
  const dataset = getURADataset();

  if (!dataset) {
    return { type: null, planningArea: null, source: "dataset_missing" };
  }

  const point = turf.point([lng, lat]);

  for (const feature of dataset.features) {
    if (!feature.geometry) continue;
    try {
      if (turf.booleanPointInPolygon(point, feature as any)) {
        const props = feature.properties ?? {};
        return {
          type: (props.LU_DESC as string | undefined) ?? (props.lu_desc as string | undefined) ?? null,
          planningArea:
            (props.PLN_AREA_N as string | undefined) ?? (props.pln_area_n as string | undefined) ?? null,
          source: "ura_master_plan_2019",
        };
      }
    } catch {
      continue;
    }
  }

  return { type: null, planningArea: null, source: "no_match" };
}
