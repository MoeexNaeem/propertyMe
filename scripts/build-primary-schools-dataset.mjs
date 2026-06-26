/**
 * Build bundled primary schools GeoJSON from MOE data.gov.sg CSV.
 * Geocodes postal codes via Nominatim (OpenStreetMap) for offline school distance lookup.
 *
 * Usage: node scripts/build-primary-schools-dataset.mjs
 */

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_PATH = path.join(
  __dirname,
  "../src/lib/locationIntel/bundled/primarySchools.json"
);

const DATASET_ID = "d_688b934f82c1059ed0a6993d2a829089";
const POLL_URL = `https://api-open.data.gov.sg/v1/public/api/datasets/${DATASET_ID}/poll-download`;

function parseCsvLine(line) {
  const out = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
      continue;
    }
    if (ch === "," && !inQuotes) {
      out.push(cur.trim());
      cur = "";
      continue;
    }
    cur += ch;
  }
  out.push(cur.trim());
  return out;
}

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function geocodePostal(postal) {
  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.searchParams.set("postalcode", postal);
  url.searchParams.set("country", "Singapore");
  url.searchParams.set("format", "json");
  url.searchParams.set("limit", "1");

  const res = await fetch(url.toString(), {
    headers: { "User-Agent": "SGLanded-PropertyPortal/1.0 (school dataset build)" },
  });
  if (!res.ok) return null;
  const rows = await res.json();
  if (!Array.isArray(rows) || rows.length === 0) return null;
  const lat = Number(rows[0].lat);
  const lng = Number(rows[0].lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  return { lat, lng };
}

async function main() {
  const pollRes = await fetch(POLL_URL);
  const pollJson = await pollRes.json();
  if (pollJson.code !== 0 || !pollJson.data?.url) {
    throw new Error(`poll-download failed: ${pollJson.errorMsg || "unknown"}`);
  }

  const csvRes = await fetch(pollJson.data.url);
  const csvText = await csvRes.text();
  const lines = csvText.split(/\r?\n/).filter(Boolean);
  const header = parseCsvLine(lines[0]);
  const idx = Object.fromEntries(header.map((h, i) => [h, i]));

  const postalCache = new Map();
  const features = [];

  for (const line of lines.slice(1)) {
    const cols = parseCsvLine(line);
    const mainLevel = cols[idx.mainlevel_code];
    if (mainLevel !== "PRIMARY") continue;

    const name = cols[idx.school_name];
    const postal = cols[idx.postal_code]?.replace(/\D/g, "");
    if (!name || !postal || postal.length !== 6) continue;

    let coords = postalCache.get(postal);
    if (!coords) {
      coords = await geocodePostal(postal);
      postalCache.set(postal, coords);
      await sleep(1100);
    }
    if (!coords) {
      console.warn(`skip (no geocode): ${name} ${postal}`);
      continue;
    }

    features.push({
      type: "Feature",
      properties: {
        school_name: name,
        postal_code: postal,
        latitude: coords.lat,
        longitude: coords.lng,
        type: "primary",
      },
      geometry: {
        type: "Point",
        coordinates: [coords.lng, coords.lat],
      },
    });
    console.log(`ok: ${name}`);
  }

  const collection = { type: "FeatureCollection", features };
  fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });
  fs.writeFileSync(OUT_PATH, JSON.stringify(collection));
  console.log(`Wrote ${features.length} primary schools to ${OUT_PATH}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
