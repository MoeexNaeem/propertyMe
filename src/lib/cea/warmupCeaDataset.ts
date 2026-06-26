import { connectDB } from "@/lib/db";
import { getCeaDatasetPath } from "@/lib/cea/ceaDatasetPath";
import { importCeaDatasetIfNeeded } from "@/lib/cea/ceaDataset";
import { existsSync } from "fs";

export interface CeaWarmupResult {
  ok: boolean;
  path: string;
  fileExists: boolean;
  rowCount?: number;
  datasetHash?: string;
  error?: string;
  skipped?: boolean;
}

let warmupPromise: Promise<CeaWarmupResult> | null = null;

/**
 * Pre-import CEA CSV into MongoDB (Cloud Run cold start / health checks).
 * Idempotent — skips re-import when file hash unchanged.
 */
export async function warmupCeaDataset(): Promise<CeaWarmupResult> {
  if (warmupPromise) return warmupPromise;

  warmupPromise = (async (): Promise<CeaWarmupResult> => {
    const path = getCeaDatasetPath();
    const fileExists = existsSync(path);

    if (!fileExists) {
      return {
        ok: false,
        path,
        fileExists: false,
        error: `CEA dataset not found at ${path}`,
      };
    }

    if (process.env.CEA_WARMUP_ON_STARTUP === "false") {
      return { ok: true, path, fileExists: true, skipped: true };
    }

    try {
      await connectDB();
      const { datasetHash, rowCount } = await importCeaDatasetIfNeeded();
      return { ok: true, path, fileExists: true, rowCount, datasetHash };
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Unknown error";
      console.error("[cea] Warmup failed:", message);
      return { ok: false, path, fileExists: true, error: message };
    }
  })();

  return warmupPromise;
}
