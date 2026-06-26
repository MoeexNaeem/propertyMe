import fs from "fs";
import path from "path";

let schoolsCache: GeoJSON.FeatureCollection | null = null;
let hawkersCache: GeoJSON.FeatureCollection | null = null;
let uraCache: GeoJSON.FeatureCollection | null = null;

function loadJSON(filename: string): GeoJSON.FeatureCollection | null {
  try {
    const filePath = path.join(
      process.cwd(),
      "src/lib/locationIntel/datasets",
      filename
    );
    if (!fs.existsSync(filePath)) return null;
    const raw = fs.readFileSync(filePath, "utf-8");
    return JSON.parse(raw) as GeoJSON.FeatureCollection;
  } catch {
    return null;
  }
}

export function getSchoolsDataset(): GeoJSON.FeatureCollection | null {
  if (!schoolsCache) schoolsCache = loadJSON("schools.json");
  return schoolsCache;
}

export function getHawkersDataset(): GeoJSON.FeatureCollection | null {
  if (!hawkersCache) hawkersCache = loadJSON("hawkers.json");
  return hawkersCache;
}

export function getURADataset(): GeoJSON.FeatureCollection | null {
  if (!uraCache) uraCache = loadJSON("ura-master-plan.json");
  return uraCache;
}
