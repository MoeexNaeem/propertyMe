import { normalizeCeaName } from "@/lib/cea/normalizeCeaName";

export enum CeaPhoneCheckStatus {
  NOT_CHECKED = "not_checked",
  VERIFIED = "verified",
  FAILED = "failed",
  UNAVAILABLE = "unavailable",
  /** Phone format valid; live register lookup not available (dataset name+CEA still required). */
  FORMAT_VALIDATED = "format_validated",
}

export interface CeaPhoneCheckResult {
  status: CeaPhoneCheckStatus;
  checkedAt: Date;
  error?: string | null;
}

/** Normalize to 8-digit SG mobile/landline (no country code). */
export function normalizeSingaporePhone(input: string): string | null {
  const digits = String(input ?? "").replace(/\D/g, "");
  if (digits.length === 8) return digits;
  if (digits.length === 10 && digits.startsWith("65")) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith("065")) return digits.slice(3);
  return null;
}

export function isValidSingaporePhone(input: string): boolean {
  const n = normalizeSingaporePhone(input);
  if (!n) return false;
  return /^[689]\d{7}$/.test(n);
}

/**
 * Best-effort phone verification against the CEA public register.
 *
 * The ACEAS public register is a SPA without a documented JSON API from Cloud Run.
 * When lookup is unavailable, returns `unavailable` so signup can still record
 * format-validated phone alongside a successful dataset match (admin may review).
 */
export async function verifyPhoneAgainstCeaPublicRegister(input: {
  phone: string;
  fullName: string;
  ceaRegistrationNumber: string;
}): Promise<CeaPhoneCheckResult> {
  const checkedAt = new Date();
  const normalizedPhone = normalizeSingaporePhone(input.phone);

  if (!normalizedPhone || !isValidSingaporePhone(input.phone)) {
    return {
      status: CeaPhoneCheckStatus.FAILED,
      checkedAt,
      error: "Invalid Singapore phone number format",
    };
  }

  const registerUrl = process.env.CEA_PUBLIC_REGISTER_SEARCH_URL?.trim();
  if (!registerUrl) {
    return {
      status: CeaPhoneCheckStatus.UNAVAILABLE,
      checkedAt,
      error:
        "CEA public register phone API is not configured (CEA_PUBLIC_REGISTER_SEARCH_URL). Phone format validated only.",
    };
  }

  const controller = new AbortController();
  const timeoutMs = Number(process.env.CEA_REGISTER_TIMEOUT_MS ?? "8000") || 8000;
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const url = new URL(registerUrl);
    url.searchParams.set("searchText", normalizedPhone);

    const res = await fetch(url.toString(), {
      signal: controller.signal,
      headers: { Accept: "application/json" },
    });

    if (!res.ok) {
      return {
        status: CeaPhoneCheckStatus.UNAVAILABLE,
        checkedAt,
        error: `Register returned HTTP ${res.status}`,
      };
    }

    const contentType = res.headers.get("content-type") ?? "";
    if (!contentType.includes("application/json")) {
      return {
        status: CeaPhoneCheckStatus.UNAVAILABLE,
        checkedAt,
        error: "Register did not return JSON (SPA endpoint not suitable for server lookup)",
      };
    }

    const body: unknown = await res.json();
    const record = extractRegisterRecord(body);
    if (!record) {
      return {
        status: CeaPhoneCheckStatus.FAILED,
        checkedAt,
        error: "No salesperson profile found for this phone number",
      };
    }

    const cea = String(input.ceaRegistrationNumber ?? "")
      .trim()
      .toUpperCase();
    const nameNorm = normalizeCeaName(input.fullName);

    if (record.registrationNo.toUpperCase() !== cea) {
      return {
        status: CeaPhoneCheckStatus.FAILED,
        checkedAt,
        error: "Phone number is registered to a different CEA registration number",
      };
    }

    if (normalizeCeaName(record.name) !== nameNorm) {
      return {
        status: CeaPhoneCheckStatus.FAILED,
        checkedAt,
        error: "Phone number profile name does not match submitted name",
      };
    }

    return { status: CeaPhoneCheckStatus.VERIFIED, checkedAt };
  } catch (err: unknown) {
    const message =
      err instanceof Error && err.name === "AbortError"
        ? "Register lookup timed out"
        : err instanceof Error
          ? err.message
          : "Register lookup failed";
    return { status: CeaPhoneCheckStatus.UNAVAILABLE, checkedAt, error: message };
  } finally {
    clearTimeout(timer);
  }
}

function extractRegisterRecord(body: unknown): {
  name: string;
  registrationNo: string;
} | null {
  if (!body || typeof body !== "object") return null;

  const root = body as Record<string, unknown>;
  const candidates: unknown[] = [];

  if (Array.isArray(root.data)) candidates.push(...root.data);
  if (Array.isArray(root.results)) candidates.push(...root.results);
  if (Array.isArray(root.items)) candidates.push(...root.items);
  if (root.data && typeof root.data === "object") candidates.push(root.data);

  for (const item of candidates) {
    if (!item || typeof item !== "object") continue;
    const row = item as Record<string, unknown>;
    const registrationNo = String(
      row.registrationNo ?? row.registration_no ?? row.ceaNo ?? row.regNo ?? ""
    ).trim();
    const name = String(
      row.salespersonName ?? row.salesperson_name ?? row.name ?? ""
    ).trim();
    if (registrationNo && name) {
      return { name, registrationNo };
    }
  }

  return null;
}

/**
 * Combined policy:
 * 1) CEA name + registration must match the CEA register dataset.
 * 2) Phone must match when an admin phone register is uploaded.
 * 3) Without a phone dataset, phone may be format-validated only (legacy fallback).
 */
export function resolveCombinedCeaVerification(input: {
  datasetStatus: string;
  phoneStatus: CeaPhoneCheckStatus;
  phoneDatasetAvailable?: boolean;
}): { verified: boolean; message: string } {
  const datasetOk = input.datasetStatus === "matched";
  if (!datasetOk) {
    return {
      verified: false,
      message: "CEA registration and name could not be matched to the official dataset.",
    };
  }

  if (input.phoneStatus === CeaPhoneCheckStatus.VERIFIED) {
    return {
      verified: true,
      message: "CEA registration, name, and phone verified.",
    };
  }

  if (input.phoneDatasetAvailable) {
    if (input.phoneStatus === CeaPhoneCheckStatus.FAILED) {
      return {
        verified: false,
        message:
          "Phone number does not match the uploaded CEA phone register for this registration number.",
      };
    }
    return {
      verified: false,
      message: "Phone number could not be verified against the CEA phone register.",
    };
  }

  if (
    input.phoneStatus === CeaPhoneCheckStatus.UNAVAILABLE ||
    input.phoneStatus === CeaPhoneCheckStatus.FORMAT_VALIDATED
  ) {
    return {
      verified: true,
      message:
        "CEA registration and name matched. Phone format accepted; phone register not uploaded yet.",
    };
  }

  return {
    verified: false,
    message: "Phone number could not be verified against the public register.",
  };
}
