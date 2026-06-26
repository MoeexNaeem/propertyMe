/** Formats OneMap / stored MRT labels for display (e.g. "SPRINGLEAF MRT STATION" → "SPRINGLEAF MRT"). */
export function formatMrtStationLabel(label: string): string {
  const trimmed = label.trim();
  if (!trimmed) return trimmed;
  if (/\bMRT\b/i.test(trimmed)) {
    return trimmed.replace(/\s+MRT\s+STATION$/i, " MRT").trim();
  }
  return `${trimmed} MRT`;
}

/** e.g. "~11 min walk to SPRINGLEAF MRT (~911 m)" */
export function formatMrtWalkLine(input: {
  walkingMinutes?: number | null;
  walkingDistanceM?: number | null;
  nearestMrtStationLabel?: string | null;
  nearMrt?: string | null;
}): string | null {
  const { walkingMinutes, walkingDistanceM, nearestMrtStationLabel, nearMrt } =
    input;

  if (walkingMinutes == null || walkingMinutes <= 0) return null;

  const stationRaw = nearestMrtStationLabel?.trim() || nearMrt?.trim();
  if (!stationRaw) return null;

  const station = formatMrtStationLabel(stationRaw);
  let line = `~${walkingMinutes} min walk to ${station}`;
  if (walkingDistanceM != null && walkingDistanceM > 0) {
    line += ` (~${Math.round(walkingDistanceM)} m)`;
  }
  return line;
}

/** Listing card format: "7 mins walk to Kovan MRT" (no tilde or distance). */
export function formatCardMrtWalkLine(input: {
  walkingMinutes?: number | null;
  nearestMrtStationLabel?: string | null;
  nearMrt?: string | null;
}): string | null {
  const { walkingMinutes, nearestMrtStationLabel, nearMrt } = input;

  if (walkingMinutes == null || walkingMinutes <= 0) return null;

  const stationRaw = nearestMrtStationLabel?.trim() || nearMrt?.trim();
  if (!stationRaw) return null;

  const station = formatMrtStationLabel(stationRaw);
  return `${walkingMinutes} mins walk to ${station}`;
}

/** Schools strictly between 1 km and 2 km (excludes those already in within-1km list). */
export function schoolsBetween1And2Km<T extends { distanceM: number }>(
  schools: T[],
): T[] {
  return schools.filter((s) => s.distanceM > 1000 && s.distanceM <= 2000);
}
