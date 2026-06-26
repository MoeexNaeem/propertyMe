import { existsSync, readFileSync } from "fs";
import { getCeaDatasetPath } from "@/lib/cea/ceaDatasetPath";
import { normalizeCeaName } from "@/lib/cea/normalizeCeaName";
import { isValidCeaRegistrationNumber } from "@/lib/validation";

export interface CeaSelfTestResult {
  ok: boolean;
  path: string;
  fileExists: boolean;
  rowCount?: number;
  checks: Array<{ name: string; ok: boolean; detail?: string }>;
}

function parseCsvLine(line: string): string[] {
  const out: string[] = [];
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

/** File-only CEA checks (no MongoDB). Used by health endpoint and `npm run test:cea`. */
export function runCeaFileSelfTest(): CeaSelfTestResult {
  const path = getCeaDatasetPath();
  const fileExists = existsSync(path);
  const checks: CeaSelfTestResult["checks"] = [];

  checks.push({
    name: "dataset_path_resolved",
    ok: Boolean(path),
    detail: path,
  });

  checks.push({
    name: "dataset_file_exists",
    ok: fileExists,
    detail: fileExists ? "found" : "missing",
  });

  if (!fileExists) {
    return { ok: false, path, fileExists, checks };
  }

  const content = readFileSync(path, "utf8");
  const lines = content.split(/\r?\n/).filter((l) => l.trim().length > 0);
  const rowCount = Math.max(0, lines.length - 1);

  checks.push({
    name: "dataset_has_rows",
    ok: rowCount > 1000,
    detail: String(rowCount),
  });

  const header = parseCsvLine(lines[0]).map((h) => h.trim());
  checks.push({
    name: "required_headers",
    ok: header.includes("salesperson_name") && header.includes("registration_no"),
    detail: header.join(", "),
  });

  const idxName = header.indexOf("salesperson_name");
  const idxReg = header.indexOf("registration_no");
  const sample = parseCsvLine(lines[1] ?? "");
  const sampleName = (sample[idxName] ?? "").trim();
  const sampleReg = (sample[idxReg] ?? "").trim();

  checks.push({
    name: "sample_reg_format",
    ok: isValidCeaRegistrationNumber(sampleReg),
    detail: sampleReg,
  });

  checks.push({
    name: "sample_name_normalization",
    ok: normalizeCeaName(sampleName).length > 0,
    detail: normalizeCeaName(sampleName),
  });

  const ok = checks.every((c) => c.ok);
  return { ok, path, fileExists, rowCount, checks };
}
