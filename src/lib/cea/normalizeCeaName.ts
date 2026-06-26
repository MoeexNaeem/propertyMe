/** Normalize agent / register names for tolerant comparison. */
export function normalizeCeaName(input: string): string {
  return String(input ?? "")
    .trim()
    .toUpperCase()
    .replace(/[\u2019']/g, "")
    .replace(/\([^)]*\)/g, " ")
    .replace(/[^A-Z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
