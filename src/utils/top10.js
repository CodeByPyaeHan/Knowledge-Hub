export const TOP10_LIMIT = 10;

const toFiniteNumber = (value) => {
  if (value === null || value === undefined || value === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
};

const toNonNegativeNumber = (value) => {
  const number = toFiniteNumber(value);
  return number === null ? null : Math.max(0, number);
};

export function normalizeScoreEntry(entry) {
  const source = entry && typeof entry === "object" ? entry : {};
  const name = typeof source.name === "string" ? source.name.trim() : "";
  const score = toNonNegativeNumber(source.score) ?? 0;
  const normalized = {
    ...source,
    name: name || "ဧည့်သည်",
    score,
  };

  const time = toNonNegativeNumber(source.time);
  if (time === null) delete normalized.time;
  else normalized.time = time;

  const moves = toNonNegativeNumber(source.moves);
  if (moves === null) delete normalized.moves;
  else normalized.moves = moves;

  const accuracy = toNonNegativeNumber(source.accuracy);
  if (accuracy === null) delete normalized.accuracy;
  else normalized.accuracy = accuracy;

  if (typeof normalized.date !== "string" || !normalized.date) {
    normalized.date = new Date().toISOString();
  }

  return normalized;
}

// Score descending, then faster time, then earliest saved entry.
export function compareScoreEntries(first, second) {
  const scoreDifference =
    (Number(second?.score) || 0) - (Number(first?.score) || 0);
  if (scoreDifference !== 0) return scoreDifference;

  const firstTime = toFiniteNumber(first?.time);
  const secondTime = toFiniteNumber(second?.time);

  if (firstTime !== null || secondTime !== null) {
    if (firstTime === null) return 1;
    if (secondTime === null) return -1;
    if (firstTime !== secondTime) return firstTime - secondTime;
  }

  const firstDate = typeof first?.date === "string" ? first.date : "";
  const secondDate = typeof second?.date === "string" ? second.date : "";
  if (firstDate < secondDate) return -1;
  if (firstDate > secondDate) return 1;
  return 0;
}

export function readTop10(storageKey, limit = TOP10_LIMIT) {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return [];

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    return parsed
      .filter((entry) => entry && typeof entry === "object")
      .map(normalizeScoreEntry)
      .sort(compareScoreEntries)
      .slice(0, limit);
  } catch {
    return [];
  }
}

export function qualifiesForTop10(
  existingEntries,
  candidate,
  limit = TOP10_LIMIT,
) {
  const candidateEntry = normalizeScoreEntry(candidate);
  const list = [
    ...(Array.isArray(existingEntries) ? existingEntries : []).map(
      normalizeScoreEntry,
    ),
    candidateEntry,
  ].sort(compareScoreEntries);

  if (list.length <= limit) return true;

  const cutoff = list[limit - 1];
  return compareScoreEntries(candidateEntry, cutoff) < 0;
}

export function saveTop10(storageKey, entry, limit = TOP10_LIMIT) {
  const existing = readTop10(storageKey, limit);
  const candidate = normalizeScoreEntry({
    ...entry,
    date:
      typeof entry?.date === "string" && entry.date
        ? entry.date
        : new Date().toISOString(),
  });
  const next = [...existing, candidate]
    .sort(compareScoreEntries)
    .slice(0, limit);

  try {
    localStorage.setItem(storageKey, JSON.stringify(next));
  } catch {
    // Storage can be unavailable (private mode/quota); keep the in-memory list.
  }

  return next;
}
