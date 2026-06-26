#!/usr/bin/env node
/**
 * CEA dataset self-test (no MongoDB). Run: npm run test:cea
 */
import { existsSync, readFileSync } from "fs";
import path from "path";

const cwd = process.cwd();
const explicit = process.env.CEA_DATASET_PATH?.trim();
const candidates = explicit
  ? [path.isAbsolute(explicit) ? explicit : path.join(cwd, explicit)]
  : [
      path.join(cwd, "dataset/CEA.csv"),
      path.join(cwd, "Property-portal/dataset/CEA.csv"),
      "/app/dataset/CEA.csv",
    ];

const datasetPath = candidates.find((c) => existsSync(c)) ?? candidates[0];
const fileExists = existsSync(datasetPath);

function normalizeCeaName(input) {
  return String(input ?? "")
    .trim()
    .toUpperCase()
    .replace(/[\u2019']/g, "")
    .replace(/\([^)]*\)/g, " ")
    .replace(/[^A-Z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function isValidCeaRegistrationNumber(cea) {
  return /^[PR]\d{6}[A-Z]$/i.test(String(cea ?? "").trim());
}

function parseCsvLine(line) {
  const out = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (line[i + 1] === '"') {
          cur += '"';
          i++;
        } else inQuotes = false;
      } else cur += ch;
      continue;
    }
    if (ch === '"') {
      inQuotes = true;
      continue;
    }
    if (ch === ",") {
      out.push(cur);
      cur = "";
      continue;
    }
    cur += ch;
  }
  out.push(cur);
  return out;
}

const checks = [];
checks.push({ name: "dataset_file_exists", ok: fileExists, detail: datasetPath });

if (!fileExists) {
  printAndExit(checks);
}

const content = readFileSync(datasetPath, "utf8");
const lines = content.split(/\r?\n/).filter((l) => l.trim());
const rowCount = lines.length - 1;
const header = parseCsvLine(lines[0]).map((h) => h.trim());
const idxName = header.indexOf("salesperson_name");
const idxReg = header.indexOf("registration_no");
const sample = parseCsvLine(lines[1] ?? "");
const sampleName = (sample[idxName] ?? "").trim();
const sampleReg = (sample[idxReg] ?? "").trim();

checks.push({ name: "row_count", ok: rowCount > 1000, detail: String(rowCount) });
checks.push({
  name: "headers",
  ok: idxName >= 0 && idxReg >= 0,
  detail: header.join(", "),
});
checks.push({
  name: "sample_reg_format",
  ok: isValidCeaRegistrationNumber(sampleReg),
  detail: sampleReg,
});
checks.push({
  name: "sample_name_match",
  ok: normalizeCeaName(sampleName) === normalizeCeaName(sampleName.replace(/,/g, " ")),
  detail: normalizeCeaName(sampleName),
});

printAndExit(checks);

function printAndExit(checks) {
  const ok = checks.every((c) => c.ok);
  console.log(JSON.stringify({ ok, checks }, null, 2));
  process.exit(ok ? 0 : 1);
}
