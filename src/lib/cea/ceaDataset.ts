import crypto from "crypto";
import fs from "fs/promises";

import { getCeaDatasetPath } from "@/lib/cea/ceaDatasetPath";
import { normalizeCeaName } from "@/lib/cea/normalizeCeaName";
import CeaDatasetMeta from "@/lib/models/CeaDatasetMeta";
import CeaRegisterEntry, { ICeaRegisterEntryDocument } from "@/lib/models/CeaRegisterEntry";
import { CeaDatasetCheckStatus } from "@/lib/models/User";

export interface CeaDatasetCheckResult {
  status: CeaDatasetCheckStatus;
  checkedAt: Date;
  matchedName?: string | null;
  registrationStartDate?: Date | null;
  registrationEndDate?: Date | null;
  error?: string | null;
}

function normalizeName(input: string): string {
  return normalizeCeaName(input);
}

export function parseCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        const next = line[i + 1];
        if (next === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        cur += ch;
      }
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

async function computeHash(fileBuf: Buffer): Promise<string> {
  return crypto.createHash("sha256").update(fileBuf).digest("hex");
}

export async function importCeaDatasetIfNeeded(options?: {
  force?: boolean;
}): Promise<{ datasetHash: string; rowCount: number }> {
  const datasetPath = getCeaDatasetPath();
  const fileBuf = await fs.readFile(datasetPath);
  const datasetHash = await computeHash(fileBuf);

  const existingMeta = await CeaDatasetMeta.findOne({ key: "current" }).lean();
  if (!options?.force && existingMeta?.datasetHash === datasetHash) {
    const indexedCount = await CeaRegisterEntry.countDocuments({ datasetHash });
    if (indexedCount >= Math.floor(existingMeta.rowCount * 0.99)) {
      return { datasetHash, rowCount: existingMeta.rowCount };
    }
    console.warn(
      `[cea] Dataset hash unchanged but only ${indexedCount}/${existingMeta.rowCount} entries indexed — re-importing`,
    );
  }

  const content = fileBuf.toString("utf8");
  const lines = content.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) {
    throw new Error("CEA dataset CSV is empty or missing data rows");
  }

  const header = parseCsvLine(lines[0]).map((h) => h.trim());
  const idxName = header.indexOf("salesperson_name");
  const idxReg = header.indexOf("registration_no");
  const idxStart = header.indexOf("registration_start_date");
  const idxEnd = header.indexOf("registration_end_date");
  const idxEaName = header.indexOf("estate_agent_name");
  const idxEaLic = header.indexOf("estate_agent_license_no");

  if (idxName === -1 || idxReg === -1) {
    throw new Error("CEA dataset CSV headers missing required columns");
  }

  const importedAt = new Date();
  const docs: Array<{
    registrationNo: string;
    salespersonName: string;
    salespersonNameNormalized: string;
    registrationStartDate?: Date | null;
    registrationEndDate?: Date | null;
    estateAgentName?: string | null;
    estateAgentLicenseNo?: string | null;
    datasetHash: string;
    importedAt: Date;
  }> = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i]);
    const rawName = (cols[idxName] ?? "").trim();
    const rawReg = (cols[idxReg] ?? "").trim();
    if (!rawName || !rawReg) continue;

    const startStr = idxStart >= 0 ? (cols[idxStart] ?? "").trim() : "";
    const endStr = idxEnd >= 0 ? (cols[idxEnd] ?? "").trim() : "";

    docs.push({
      registrationNo: rawReg.toUpperCase(),
      salespersonName: rawName,
      salespersonNameNormalized: normalizeName(rawName),
      registrationStartDate: startStr ? new Date(startStr) : null,
      registrationEndDate: endStr ? new Date(endStr) : null,
      estateAgentName: idxEaName >= 0 ? (cols[idxEaName] ?? "").trim() || null : null,
      estateAgentLicenseNo: idxEaLic >= 0 ? (cols[idxEaLic] ?? "").trim() || null : null,
      datasetHash,
      importedAt,
    });
  }

  // Replace meta + upsert entries for this datasetHash.
  // We do NOT delete previous versions (keeps historical data); queries always use current hash.
  await CeaDatasetMeta.findOneAndUpdate(
    { key: "current" },
    { key: "current", datasetHash, sourcePath: datasetPath, importedAt, rowCount: docs.length },
    { upsert: true, new: true }
  );

  // Bulk upsert in chunks to avoid huge payloads.
  const chunkSize = 1000;
  for (let start = 0; start < docs.length; start += chunkSize) {
    const chunk = docs.slice(start, start + chunkSize);
    const ops = chunk.map((d) => ({
      updateOne: {
        filter: { registrationNo: d.registrationNo, datasetHash: d.datasetHash },
        update: { $set: d },
        upsert: true,
      },
    }));
    // eslint-disable-next-line no-await-in-loop
    await CeaRegisterEntry.bulkWrite(ops, { ordered: false });
  }

  return { datasetHash, rowCount: docs.length };
}

export function ceaCheckToUserFields(result: CeaDatasetCheckResult): Record<string, unknown> {
  return {
    ceaDatasetCheckStatus: result.status,
    ceaDatasetCheckedAt: result.checkedAt,
    ceaDatasetMatchedName: result.matchedName ?? null,
    ceaDatasetRegistrationStartDate: result.registrationStartDate ?? null,
    ceaDatasetRegistrationEndDate: result.registrationEndDate ?? null,
    ceaDatasetError: result.error ?? null,
  };
}

export async function verifyAgentAgainstCeaDataset(input: {
  fullName: string;
  ceaRegistrationNumber: string;
}): Promise<CeaDatasetCheckResult> {
  const checkedAt = new Date();

  try {
    const cea = String(input.ceaRegistrationNumber ?? "").trim().toUpperCase();
    const nameNorm = normalizeName(input.fullName ?? "");
    if (!cea || !nameNorm) {
      return {
        status: CeaDatasetCheckStatus.ERROR,
        checkedAt,
        error: "Missing name or CEA registration number",
      };
    }

    const { datasetHash } = await importCeaDatasetIfNeeded();

    const entry = (await CeaRegisterEntry.findOne({
      registrationNo: cea,
      datasetHash,
    }).lean()) as ICeaRegisterEntryDocument | null;

    if (!entry) {
      return { status: CeaDatasetCheckStatus.NOT_FOUND, checkedAt };
    }

    const now = new Date();
    if (entry.registrationEndDate && entry.registrationEndDate < now) {
      return {
        status: CeaDatasetCheckStatus.EXPIRED,
        checkedAt,
        matchedName: entry.salespersonName,
        registrationStartDate: entry.registrationStartDate ?? null,
        registrationEndDate: entry.registrationEndDate ?? null,
      };
    }

    if (entry.salespersonNameNormalized !== nameNorm) {
      return {
        status: CeaDatasetCheckStatus.NAME_MISMATCH,
        checkedAt,
        matchedName: entry.salespersonName,
        registrationStartDate: entry.registrationStartDate ?? null,
        registrationEndDate: entry.registrationEndDate ?? null,
      };
    }

    return {
      status: CeaDatasetCheckStatus.MATCHED,
      checkedAt,
      matchedName: entry.salespersonName,
      registrationStartDate: entry.registrationStartDate ?? null,
      registrationEndDate: entry.registrationEndDate ?? null,
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return { status: CeaDatasetCheckStatus.ERROR, checkedAt, error: message };
  }
}

