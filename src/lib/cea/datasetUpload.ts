import crypto from "crypto";
import fs from "fs/promises";
import path from "path";

import * as XLSX from "xlsx";

import { parseCsvLine } from "@/lib/cea/ceaDataset";
import {
  CEA_CANONICAL_FILENAME,
  CEA_PHONE_CANONICAL_FILENAME,
  getCeaCanonicalPath,
  getCeaPhoneCanonicalPath,
  getDatasetDirectory,
} from "@/lib/cea/datasetPaths";

export type AdminDatasetType = "cea" | "phone";

const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;

const CEA_REQUIRED_HEADERS = ["salesperson_name", "registration_no"] as const;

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

function extensionOf(filename: string): string {
  return path.extname(filename).toLowerCase();
}

export function isAllowedDatasetExtension(filename: string): boolean {
  const ext = extensionOf(filename);
  return ext === ".csv" || ext === ".xlsx" || ext === ".xls";
}

export function canonicalFilenameForType(type: AdminDatasetType): string {
  return type === "cea" ? CEA_CANONICAL_FILENAME : CEA_PHONE_CANONICAL_FILENAME;
}

export function canonicalPathForType(type: AdminDatasetType): string {
  return type === "cea" ? getCeaCanonicalPath() : getCeaPhoneCanonicalPath();
}

function findHeaderIndex(header: string[], aliases: string[]): number {
  const normalized = header.map((h) => h.trim().toLowerCase());
  for (const alias of aliases) {
    const idx = normalized.indexOf(alias.toLowerCase());
    if (idx >= 0) return idx;
  }
  return -1;
}

export function workbookBufferToCsv(buffer: Buffer): string {
  const workbook = XLSX.read(buffer, { type: "buffer" });
  const sheetName = workbook.SheetNames[0];
  if (!sheetName) {
    throw new Error("Spreadsheet is empty");
  }
  const sheet = workbook.Sheets[sheetName];
  return XLSX.utils.sheet_to_csv(sheet);
}

export async function fileToCsvBuffer(
  buffer: Buffer,
  originalFilename: string
): Promise<Buffer> {
  const ext = extensionOf(originalFilename);
  if (ext === ".csv") return buffer;
  if (ext === ".xlsx" || ext === ".xls") {
    const csv = workbookBufferToCsv(buffer);
    if (!csv.trim()) {
      throw new Error("Spreadsheet has no rows");
    }
    return Buffer.from(csv, "utf8");
  }
  throw new Error("Unsupported file type. Upload CSV or Excel (.xlsx, .xls).");
}

function validateCeaCsv(csvText: string): { rowCount: number } {
  const lines = csvText.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) {
    throw new Error("CEA file is empty or has no data rows");
  }

  const header = parseCsvLine(lines[0]).map((h) => h.trim());
  for (const required of CEA_REQUIRED_HEADERS) {
    if (!header.includes(required)) {
      throw new Error(`CEA file is missing required column: ${required}`);
    }
  }

  return { rowCount: lines.length - 1 };
}

function validatePhoneCsv(csvText: string): { rowCount: number } {
  const lines = csvText.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) {
    throw new Error("Phone register file is empty or has no data rows");
  }

  const header = parseCsvLine(lines[0]).map((h) => h.trim());
  const regIdx = findHeaderIndex(header, PHONE_HEADER_ALIASES.registration);
  const phoneIdx = findHeaderIndex(header, PHONE_HEADER_ALIASES.phone);

  if (regIdx === -1) {
    throw new Error(
      "Phone register file must include a CEA registration column (e.g. registration_no)"
    );
  }
  if (phoneIdx === -1) {
    throw new Error(
      "Phone register file must include a phone column (e.g. phone_number)"
    );
  }

  return { rowCount: lines.length - 1 };
}

export function validateDatasetCsv(
  type: AdminDatasetType,
  csvText: string
): { rowCount: number } {
  return type === "cea" ? validateCeaCsv(csvText) : validatePhoneCsv(csvText);
}

export function hashBuffer(buffer: Buffer): string {
  return crypto.createHash("sha256").update(buffer).digest("hex");
}

export interface SavedDatasetResult {
  type: AdminDatasetType;
  canonicalFilename: string;
  savedPath: string;
  rowCount: number;
  datasetHash: string;
  replacedPrevious: boolean;
}

export async function saveAdminDatasetUpload(input: {
  type: AdminDatasetType;
  buffer: Buffer;
  originalFilename: string;
}): Promise<SavedDatasetResult> {
  if (input.buffer.byteLength > MAX_UPLOAD_BYTES) {
    throw new Error("File is too large (max 25 MB)");
  }

  if (!isAllowedDatasetExtension(input.originalFilename)) {
    throw new Error("Unsupported file type. Upload CSV or Excel (.xlsx, .xls).");
  }

  const csvBuffer = await fileToCsvBuffer(input.buffer, input.originalFilename);
  const csvText = csvBuffer.toString("utf8");
  const { rowCount } = validateDatasetCsv(input.type, csvText);

  const datasetDir = getDatasetDirectory();
  await fs.mkdir(datasetDir, { recursive: true });

  const targetPath = canonicalPathForType(input.type);
  let replacedPrevious = false;
  try {
    await fs.access(targetPath);
    replacedPrevious = true;
  } catch {
    replacedPrevious = false;
  }

  await fs.writeFile(targetPath, csvBuffer);

  return {
    type: input.type,
    canonicalFilename: canonicalFilenameForType(input.type),
    savedPath: targetPath,
    rowCount,
    datasetHash: hashBuffer(csvBuffer),
    replacedPrevious,
  };
}
