/**
 * Build src/lib/locationIntel/datasets/schools.json from MOE primary-school geodata.
 * Source: PriOneRegViz geodata (derived from data.gov.sg + OneMap).
 * Run: node scripts/build-schools-dataset.mjs
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(
  __dirname,
  "../src/lib/locationIntel/datasets/schools.json"
);
const SOURCE_URL =
  "https://raw.githubusercontent.com/origamiwolf/PriOneRegViz/master/geodata.geojson";

async function main() {
  const raw = await fetch(SOURCE_URL).then((r) => {
    if (!r.ok) throw new Error(`Fetch failed: ${r.status}`);
    return r.text();
  });

  let jsonText = raw.trim();
  if (jsonText.startsWith("var schools = ")) {
    jsonText = jsonText.slice("var schools = ".length);
  }
  if (jsonText.endsWith(";")) jsonText = jsonText.slice(0, -1);

  const src = JSON.parse(jsonText);
  const features = [];

  for (const feat of src.features ?? []) {
    const props = feat.properties ?? {};
    const name = props.School ?? props.school_name ?? props.name;
    const coords = feat.geometry?.coordinates;
    if (!name || !Array.isArray(coords) || coords.length < 2) continue;

    const lng = Number(coords[0]);
    const lat = Number(coords[1]);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;

    features.push({
      type: "Feature",
      geometry: { type: "Point", coordinates: [lng, lat] },
      properties: {
        school_name: String(name).trim(),
        name: String(name).trim(),
        latitude: lat,
        longitude: lng,
        school_type: "PRIMARY",
      },
    });
  }

  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(
    OUT,
    JSON.stringify({ type: "FeatureCollection", features })
  );
  console.log(`Wrote ${features.length} schools to ${OUT}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
