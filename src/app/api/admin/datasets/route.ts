import { stat } from "fs/promises";
import { existsSync } from "fs";

import { connectDB } from "@/lib/db";
import { getAuthenticatedAdmin } from "@/lib/adminAuth";
import { recheckStaleAgentVerifications } from "@/lib/cea/ceaAgentVerification";
import { importCeaDatasetIfNeeded } from "@/lib/cea/ceaDataset";
import {
  ceaPhoneDatasetExists,
  importCeaPhoneDatasetIfNeeded,
} from "@/lib/cea/ceaPhoneDataset";
import {
  type AdminDatasetType,
  canonicalFilenameForType,
  canonicalPathForType,
  saveAdminDatasetUpload,
} from "@/lib/cea/datasetUpload";
import CeaDatasetMeta from "@/lib/models/CeaDatasetMeta";
import CeaPhoneDatasetMeta from "@/lib/models/CeaPhoneDatasetMeta";

interface DatasetStatus {
  canonicalFilename: string;
  exists: boolean;
  rowCount: number | null;
  datasetHash: string | null;
  importedAt: string | null;
  fileModifiedAt: string | null;
}

async function readDatasetStatus(type: AdminDatasetType): Promise<DatasetStatus> {
  const canonicalFilename = canonicalFilenameForType(type);
  const filePath = canonicalPathForType(type);
  const exists = existsSync(filePath);

  let fileModifiedAt: string | null = null;
  if (exists) {
    const fileStat = await stat(filePath);
    fileModifiedAt = fileStat.mtime.toISOString();
  }

  await connectDB();
  const meta =
    type === "cea"
      ? await CeaDatasetMeta.findOne({ key: "current" }).lean()
      : await CeaPhoneDatasetMeta.findOne({ key: "current" }).lean();

  return {
    canonicalFilename,
    exists,
    rowCount: meta?.rowCount ?? null,
    datasetHash: meta?.datasetHash ?? null,
    importedAt: meta?.importedAt ? new Date(meta.importedAt).toISOString() : null,
    fileModifiedAt,
  };
}

/**
 * GET /api/admin/datasets
 * Super admin: read CEA + phone register dataset status.
 */
export async function GET(): Promise<Response> {
  try {
    const admin = await getAuthenticatedAdmin("super_admin");
    if (!admin) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const [cea, phone] = await Promise.all([
      readDatasetStatus("cea"),
      readDatasetStatus("phone"),
    ]);

    return Response.json({ cea, phone });
  } catch (err: unknown) {
    console.error("Admin datasets GET error:", err);
    return Response.json({ error: "Failed to load dataset status" }, { status: 500 });
  }
}

/**
 * POST /api/admin/datasets
 * Super admin: upload CSV/Excel; saved as canonical CEA.csv or CEA-Phone.csv.
 * Form fields: type=cea|phone, file=<upload>
 */
export async function POST(req: Request): Promise<Response> {
  try {
    const admin = await getAuthenticatedAdmin("super_admin");
    if (!admin) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await req.formData();
    const typeRaw = String(formData.get("type") ?? "").trim().toLowerCase();
    const file = formData.get("file");

    if (typeRaw !== "cea" && typeRaw !== "phone") {
      return Response.json(
        { error: "Invalid dataset type. Use type=cea or type=phone." },
        { status: 400 }
      );
    }

    if (!(file instanceof File)) {
      return Response.json({ error: "No file uploaded" }, { status: 400 });
    }

    const type = typeRaw as AdminDatasetType;
    const buffer = Buffer.from(await file.arrayBuffer());

    const saved = await saveAdminDatasetUpload({
      type,
      buffer,
      originalFilename: file.name || canonicalFilenameForType(type),
    });

    await connectDB();

    let importResult: { datasetHash: string; rowCount: number } | null = null;
    if (type === "cea") {
      importResult = await importCeaDatasetIfNeeded({ force: true });
    } else if (ceaPhoneDatasetExists()) {
      importResult = await importCeaPhoneDatasetIfNeeded({ force: true });
    }

    const status = await readDatasetStatus(type);

    let agentsRechecked = 0;
    if (type === "phone" || type === "cea") {
      try {
        const recheck = await recheckStaleAgentVerifications();
        agentsRechecked = recheck.updated;
      } catch (recheckErr) {
        console.error("Agent verification recheck after dataset upload:", recheckErr);
      }
    }

    const indexedRows = importResult?.rowCount ?? status.rowCount;
    const recheckNote =
      agentsRechecked > 0
        ? ` Re-checked ${agentsRechecked.toLocaleString()} agent(s) against the updated register.`
        : "";

    return Response.json({
      message: `${saved.canonicalFilename} uploaded and indexed in the database${
        indexedRows != null ? ` (${indexedRows.toLocaleString()} rows)` : ""
      }${saved.replacedPrevious ? " — previous file replaced" : ""}.${recheckNote}`,
      upload: saved,
      import: importResult,
      status,
      agentsRechecked,
    });
  } catch (err: unknown) {
    console.error("Admin datasets POST error:", err);
    const message = err instanceof Error ? err.message : "Failed to upload dataset";
    return Response.json({ error: message }, { status: 400 });
  }
}
