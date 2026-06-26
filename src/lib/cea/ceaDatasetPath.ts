import { existsSync } from "fs";
import path from "path";

/** Relative path from the Property-portal app root (shipped in repo and Docker image). */
export const CEA_DATASET_RELATIVE_PATH = "dataset/CEA.csv";

/** Production Docker default (`WORKDIR /app` in Dockerfile). */
export const CEA_DATASET_DOCKER_PATH = "/app/dataset/CEA.csv";

function uniquePaths(candidates: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const candidate of candidates) {
    const normalized = path.normalize(candidate);
    if (seen.has(normalized)) continue;
    seen.add(normalized);
    out.push(normalized);
  }
  return out;
}

/**
 * Resolves the CEA CSV path used for agent verification.
 *
 * Priority:
 * 1. First existing file among: explicit env path, cwd-relative paths, Docker path
 * 2. If none exist, return explicit env path or cwd-relative default (for clear ENOENT)
 */
export function resolveCeaDatasetPath(): string {
  const explicit = process.env.CEA_DATASET_PATH?.trim();
  const cwd = process.cwd();

  const candidates = uniquePaths([
    ...(explicit
      ? [
          path.isAbsolute(explicit)
            ? explicit
            : path.resolve(cwd, explicit),
        ]
      : []),
    path.join(cwd, CEA_DATASET_RELATIVE_PATH),
    path.join(cwd, "Property-portal", CEA_DATASET_RELATIVE_PATH),
    CEA_DATASET_DOCKER_PATH,
    path.join("/app", CEA_DATASET_RELATIVE_PATH),
  ]);

  for (const candidate of candidates) {
    if (existsSync(candidate)) return candidate;
  }

  if (explicit) {
    return path.isAbsolute(explicit)
      ? explicit
      : path.resolve(cwd, explicit);
  }

  return path.join(cwd, CEA_DATASET_RELATIVE_PATH);
}

export function getCeaDatasetPath(): string {
  return resolveCeaDatasetPath();
}
