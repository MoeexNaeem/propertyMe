import fs from "fs/promises";
import { existsSync } from "fs";

import { parseCsvLine } from "@/lib/cea/ceaDataset";
import { getCeaPhoneCanonicalPath } from "@/lib/cea/datasetPaths";
import { hashBuffer } from "@/lib/cea/datasetUpload";
import {
  CeaPhoneCheckStatus,
  type CeaPhoneCheckResult,
  normalizeSingaporePhone,
} from "@/lib/cea/ceaPublicRegister";
import CeaPhoneDatasetMeta from "@/lib/models/CeaPhoneDatasetMeta";
import CeaPhoneRegisterEntry from "@/lib/models/CeaPhoneRegisterEntry";

const PHONE_HEADER_ALIASES: Record<"registration" | "phone", string[]> = {
  registration: [
    "registration_no",
    "registration_number",
    "cea_registration_number",
    "cea_no",
    "reg_no",
  ],
  phone: ["phone", "phone_number", "mobile", "mobile_no", "contact_number"],
};

function findHeaderIndex(header: string[], aliases: string[]): number {
  const normalized = header.map((h) => h.trim().toLowerCase());
  for (const alias of aliases) {
    const idx = normalized.indexOf(alias.toLowerCase());
    if (idx >= 0) return idx;
  }
  return -1;
}

export function ceaPhoneDatasetExists(): boolean {
  return existsSync(getCeaPhoneCanonicalPath());
}

export async function importCeaPhoneDatasetIfNeeded(options?: {
  force?: boolean;
}): Promise<{
  datasetHash: string;
  rowCount: number;
} | null> {
  const datasetPath = getCeaPhoneCanonicalPath();
  if (!existsSync(datasetPath)) return null;

  const fileBuf = await fs.readFile(datasetPath);
  const datasetHash = hashBuffer(fileBuf);

  const existingMeta = await CeaPhoneDatasetMeta.findOne({ key: "current" }).lean();
  if (!options?.force && existingMeta?.datasetHash === datasetHash) {
    const indexedCount = await CeaPhoneRegisterEntry.countDocuments({ datasetHash });
    if (indexedCount >= Math.floor(existingMeta.rowCount * 0.99)) {
      return { datasetHash, rowCount: existingMeta.rowCount };
    }
  }

  const content = fileBuf.toString("utf8");
  const lines = content.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) {
    throw new Error("CEA phone dataset CSV is empty or missing data rows");
  }

  const header = parseCsvLine(lines[0]).map((h) => h.trim());
  const idxReg = findHeaderIndex(header, PHONE_HEADER_ALIASES.registration);
  const idxPhone = findHeaderIndex(header, PHONE_HEADER_ALIASES.phone);

  if (idxReg === -1 || idxPhone === -1) {
    throw new Error("CEA phone dataset CSV headers missing required columns");
  }

  const importedAt = new Date();
  const docs: Array<{
    registrationNo: string;
    phoneNormalized: string;
    datasetHash: string;
    importedAt: Date;
  }> = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i]);
    const rawReg = (cols[idxReg] ?? "").trim().toUpperCase();
    const rawPhone = (cols[idxPhone] ?? "").trim();
    const phoneNormalized = normalizeSingaporePhone(rawPhone);
    if (!rawReg || !phoneNormalized) continue;

    docs.push({
      registrationNo: rawReg,
      phoneNormalized,
      datasetHash,
      importedAt,
    });
  }

  await CeaPhoneDatasetMeta.findOneAndUpdate(
    { key: "current" },
    {
      key: "current",
      datasetHash,
      sourcePath: datasetPath,
      importedAt,
      rowCount: docs.length,
    },
    { upsert: true, new: true }
  );

  const chunkSize = 1000;
  for (let start = 0; start < docs.length; start += chunkSize) {
    const chunk = docs.slice(start, start + chunkSize);
    const ops = chunk.map((d) => ({
      updateOne: {
        filter: {
          registrationNo: d.registrationNo,
          phoneNormalized: d.phoneNormalized,
          datasetHash: d.datasetHash,
        },
        update: { $set: d },
        upsert: true,
      },
    }));
    // eslint-disable-next-line no-await-in-loop
    await CeaPhoneRegisterEntry.bulkWrite(ops, { ordered: false });
  }

  return { datasetHash, rowCount: docs.length };
}

export async function verifyPhoneAgainstCeaPhoneDataset(input: {
  phone: string;
  ceaRegistrationNumber: string;
}): Promise<CeaPhoneCheckResult | null> {
  const checkedAt = new Date();
  const normalizedPhone = normalizeSingaporePhone(input.phone);
  const cea = String(input.ceaRegistrationNumber ?? "").trim().toUpperCase();

  if (!normalizedPhone) {
    return {
      status: CeaPhoneCheckStatus.FAILED,
      checkedAt,
      error: "Invalid Singapore phone number format",
    };
  }

  if (!ceaPhoneDatasetExists()) {
    return null;
  }

  try {
    const imported = await importCeaPhoneDatasetIfNeeded();
    if (!imported) {
      return null;
    }

    const entry = await CeaPhoneRegisterEntry.findOne({
      registrationNo: cea,
      phoneNormalized: normalizedPhone,
      datasetHash: imported.datasetHash,
    }).lean();

    if (!entry) {
      return {
        status: CeaPhoneCheckStatus.FAILED,
        checkedAt,
        error: "Phone number does not match the uploaded CEA phone register",
      };
    }

    return { status: CeaPhoneCheckStatus.VERIFIED, checkedAt };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Phone dataset lookup failed";
    return { status: CeaPhoneCheckStatus.UNAVAILABLE, checkedAt, error: message };
  }
}

export function phoneCheckToUserFields(
  result: CeaPhoneCheckResult
): Record<string, unknown> {
  return {
    ceaPhoneCheckStatus: result.status,
    ceaPhoneCheckedAt: result.checkedAt,
    ceaPhoneCheckError: result.error ?? null,
  };
}
