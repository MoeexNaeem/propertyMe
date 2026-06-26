import path from "path";

import { getCeaDatasetPath } from "@/lib/cea/ceaDatasetPath";

export const CEA_CANONICAL_FILENAME = "CEA.csv";
export const CEA_PHONE_CANONICAL_FILENAME = "CEA-Phone.csv";

export function getDatasetDirectory(): string {
  return path.dirname(getCeaDatasetPath());
}

export function getCeaCanonicalPath(): string {
  return path.join(getDatasetDirectory(), CEA_CANONICAL_FILENAME);
}

export function getCeaPhoneCanonicalPath(): string {
  return path.join(getDatasetDirectory(), CEA_PHONE_CANONICAL_FILENAME);
}
