import type { IHawkerPOI } from "@/lib/models/Property";
import { haversineDistanceM } from "@/lib/services/onemap";
import { getHawkersDataset } from "@/lib/locationIntel/loadDataset";

export interface HawkersResult {
  hawkerCentres: IHawkerPOI[];
}

export function findNearbyHawkerCentres(
  lat: number,
  lng: number,
  radiusM: number = 1500
): HawkersResult {
  const dataset = getHawkersDataset();
  if (!dataset) return { hawkerCentres: [] };

  const results: IHawkerPOI[] = [];

  for (const feature of dataset.features) {
    const props = (feature.properties ?? {}) as Record<string, unknown>;
    const hLat = props.latitude_hc ?? props.lat ?? props.LATITUDE;
    const hLng = props.longitude_hc ?? props.lng ?? props.LONGITUDE;
    const name = props.name ?? props.NAME ?? props.description_myenv ?? "Hawker Centre";

    if (hLat == null || hLng == null) continue;

    const distM = haversineDistanceM(lat, lng, Number(hLat), Number(hLng));
    if (!Number.isFinite(distM)) continue;
    if (distM <= radiusM) {
      results.push({ name: String(name), distanceM: Math.round(distM) });
    }
  }

  results.sort((a, b) => a.distanceM - b.distanceM);
  return { hawkerCentres: results.slice(0, 10) };
}
