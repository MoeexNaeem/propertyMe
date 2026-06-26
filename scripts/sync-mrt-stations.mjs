#!/usr/bin/env node
/**
 * Regenerate src/lib/mrtStations.ts from dataset/MRT Stations.xlsx
 * Run: npm run sync:mrt
 */
import { readFileSync, writeFileSync } from "fs";
import path from "path";
import { fileURLToPath } from "url";
import XLSX from "xlsx";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..");
const xlsxPath = path.join(root, "dataset/MRT Stations.xlsx");
const outPath = path.join(root, "src/lib/mrtStations.ts");

const wb = XLSX.readFile(xlsxPath);
const sheet = wb.Sheets[wb.SheetNames[0]];
const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: "" });

const stations = rows
  .slice(1)
  .map((row) => String(row[0] ?? "").trim())
  .filter(Boolean);

if (stations.length < 100) {
  console.error("Too few stations in Excel:", stations.length);
  process.exit(1);
}

const seen = new Set();
const unique = [];
for (const s of stations) {
  if (!seen.has(s)) {
    seen.add(s);
    unique.push(s);
  }
}

const lines = unique.map((s) => `  "${s.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}",`);

const content = `/** Canonical MRT/LRT station list — generated from dataset/MRT Stations.xlsx (npm run sync:mrt). */
export const ALL_MRT_STATIONS = [
${lines.join("\n")}
] as const;

export type MrtStation = (typeof ALL_MRT_STATIONS)[number];

/** Filter stations by line code or name (e.g. "kovan" matches "NE13 Kovan MRT"). */
export function filterMrtStations(query: string, stations: readonly string[] = ALL_MRT_STATIONS): string[] {
  const q = query.trim().toLowerCase();
  if (!q) return [...stations];
  return stations.filter((station) => {
    const lower = station.toLowerCase();
    if (lower.includes(q)) return true;
    const namePart = lower.replace(/^[\\w/]+\\s+/, "");
    return namePart.includes(q);
  });
}
`;

writeFileSync(outPath, content, "utf8");
console.log(`Wrote ${unique.length} stations to ${outPath}`);
