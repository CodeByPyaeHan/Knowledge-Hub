import magwayFigures from "../data/magwayFigures.json";
import { magwayImages } from "../data/images";
import {
  MAGWAY_DISTRICT_IDS,
  MAGWAY_MATCH_SCORE,
  MAGWAY_PUZZLE_MODES,
  MAGWAY_WHO_AM_I_STAGES,
} from "../data/magwayMeta";

export const MAGWAY_FIGURES = magwayFigures;

// ---------------------------------------------------------------------------
// Random selection helpers
// ---------------------------------------------------------------------------

export function shuffle(items, rng = Math.random) {
  const result = Array.isArray(items) ? [...items] : [];

  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }

  return result;
}

export function sampleWithoutReplacement(items, count, rng = Math.random) {
  if (!Array.isArray(items) || count <= 0) return [];
  return shuffle(items, rng).slice(0, count);
}

export function pickRandom(items, rng = Math.random) {
  if (!Array.isArray(items) || items.length === 0) return null;
  return items[Math.floor(rng() * items.length)];
}

export function pickDistinctFigures(
  pool = MAGWAY_FIGURES,
  count = 5,
  rng = Math.random,
) {
  return sampleWithoutReplacement(pool, count, rng);
}

export function pickDistractorFigures(
  correct,
  pool = MAGWAY_FIGURES,
  count = 3,
  rng = Math.random,
) {
  if (!correct) return [];

  const candidates = pool.filter(
    (figure) => figure.id !== correct.id && figure.name !== correct.name,
  );
  const tiers = [
    (figure) =>
      figure.broadCategory === correct.broadCategory &&
      figure.category === correct.category,
    (figure) => figure.broadCategory === correct.broadCategory,
    (figure) => figure.era === correct.era,
    () => true,
  ];
  const picked = [];

  for (const matchesTier of tiers) {
    if (picked.length >= count) break;

    const tierCandidates = shuffle(
      candidates.filter(
        (figure) =>
          !picked.some((item) => item.id === figure.id) &&
          matchesTier(figure),
      ),
      rng,
    );

    for (const candidate of tierCandidates) {
      if (picked.length >= count) break;
      picked.push(candidate);
    }
  }

  return picked;
}

export function buildNameOptions(
  correct,
  pool = MAGWAY_FIGURES,
  distractorCount = 3,
  rng = Math.random,
) {
  if (!correct) return [];

  const distractors = pickDistractorFigures(
    correct,
    pool,
    distractorCount,
    rng,
  );
  return shuffle([correct, ...distractors], rng).map((figure) => figure.name);
}

export function pickMatchRound(
  pool = MAGWAY_FIGURES,
  count = 5,
  rng = Math.random,
) {
  const seenClues = new Set();
  const eligible = pool.filter((figure) => {
    const clue =
      typeof figure.shortMatchClue === "string"
        ? figure.shortMatchClue.trim()
        : "";
    if (!clue || seenClues.has(clue)) return false;
    seenClues.add(clue);
    return true;
  });

  return sampleWithoutReplacement(eligible, count, rng);
}

// One figure from each district first, then extra figures if more are needed.
// This keeps every district (including a district with only one figure) usable.
export function pickDistrictCoverageRound(
  pool = MAGWAY_FIGURES,
  districtIds = MAGWAY_DISTRICT_IDS,
  count = MAGWAY_DISTRICT_IDS.length,
  rng = Math.random,
) {
  if (!Array.isArray(pool) || !Array.isArray(districtIds) || count <= 0) {
    return [];
  }

  const buckets = shuffle(districtIds, rng)
    .map((districtId) =>
      shuffle(
        pool.filter((figure) => figure.districtId === districtId),
        rng,
      ),
    )
    .filter((bucket) => bucket.length > 0);
  const picked = [];
  let cursor = 0;

  while (
    picked.length < count &&
    buckets.some((bucket) => bucket.length > 0)
  ) {
    const bucket = buckets[cursor % buckets.length];
    if (bucket.length > 0) picked.push(bucket.pop());
    cursor += 1;
  }

  return picked;
}

// ---------------------------------------------------------------------------
// Artwork helpers
// ---------------------------------------------------------------------------

const normalizeImageKey = (value) =>
  String(value ?? "")
    .trim()
    .replace(/\\/g, "/")
    .split("/")
    .pop()
    .toLowerCase();

const imageEntries = Object.entries(magwayImages);
const imageIndexByFile = new Map();
const imageIndexByBase = new Map();

imageEntries.forEach(([fileName, url]) => {
  const normalizedFile = fileName.toLowerCase();
  const baseName = normalizedFile.replace(/\.[^.]+$/, "");

  if (!imageIndexByFile.has(normalizedFile)) {
    imageIndexByFile.set(normalizedFile, url);
  }
  if (!imageIndexByBase.has(baseName)) {
    imageIndexByBase.set(baseName, url);
  }
});

export function resolveMagwayImage(figure) {
  const normalizedFile = normalizeImageKey(figure?.image);
  if (!normalizedFile) return null;

  if (imageIndexByFile.has(normalizedFile)) {
    return imageIndexByFile.get(normalizedFile);
  }

  const baseName = normalizedFile.replace(/\.[^.]+$/, "");
  return imageIndexByBase.get(baseName) ?? null;
}

const MYSTERY_PALETTES = [
  ["#fbbf24", "#b45309", "#fef3c7"],
  ["#fcd34d", "#c2410c", "#fffbeb"],
  ["#facc15", "#a16207", "#fef9c3"],
  ["#f59e0b", "#92400e", "#fde68a"],
];

const mysteryArtworkCache = new Map();

function hashString(value) {
  let hash = 2166136261;

  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  return hash >>> 0;
}

function createSeededRandom(seed) {
  let state = seed >>> 0;

  return () => {
    state += 0x6d2b79f5;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value ^= value + Math.imul(value ^ (value >>> 7), 61 | value);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

// Identity-free artwork for guessing games when a real portrait file is absent.
// The pattern is deterministic per figure ID, but contains no initial or name.
export function createMysteryArtwork(figure) {
  const figureId =
    typeof figure?.id === "string" && figure.id.trim()
      ? figure.id.trim()
      : "magway-figure";

  if (mysteryArtworkCache.has(figureId)) {
    return mysteryArtworkCache.get(figureId);
  }

  const random = createSeededRandom(
    hashString(`${figureId}|${figure?.broadCategory ?? ""}`),
  );
  const [accent, accentDeep, accentLight] =
    MYSTERY_PALETTES[Math.floor(random() * MYSTERY_PALETTES.length)];
  const petalCount = 8 + Math.floor(random() * 5);
  const offset = Math.floor(random() * 360);
  const waveOne = 158 + Math.round(random() * 10);
  const waveTwo = waveOne + 12;

  const petals = Array.from({ length: petalCount }, (_, index) => {
    const angle = offset + (index * 360) / petalCount;
    return `<path d="M100 22 C115 51 115 78 100 98 C85 78 85 51 100 22 Z" transform="rotate(${angle.toFixed(2)} 100 100)" fill="${accent}" fill-opacity="0.07" stroke="${accent}" stroke-opacity="0.42" stroke-width="1.15"/>`;
  }).join("");

  const stars = Array.from({ length: 7 }, () => {
    const angle = random() * Math.PI * 2;
    const radius = 76 + random() * 13;
    const x = 100 + Math.cos(angle) * radius;
    const y = 100 + Math.sin(angle) * radius;
    const size = 0.9 + random() * 1.3;
    return `<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="${size.toFixed(2)}" fill="${accentLight}" fill-opacity="${(0.35 + random() * 0.35).toFixed(2)}"/>`;
  }).join("");

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
<defs>
<linearGradient id="mgBg" x1="0" y1="0" x2="1" y2="1">
<stop offset="0" stop-color="#111c33"/>
<stop offset="0.55" stop-color="#15130f"/>
<stop offset="1" stop-color="#020617"/>
</linearGradient>
<radialGradient id="mgGlow" cx="50%" cy="38%" r="64%">
<stop offset="0" stop-color="${accent}" stop-opacity="0.34"/>
<stop offset="1" stop-color="${accent}" stop-opacity="0"/>
</radialGradient>
</defs>
<rect width="200" height="200" fill="url(#mgBg)"/>
<rect width="200" height="200" fill="url(#mgGlow)"/>
<rect x="7" y="7" width="186" height="186" rx="24" fill="none" stroke="${accent}" stroke-opacity="0.42" stroke-width="1"/>
<rect x="14" y="14" width="172" height="172" rx="19" fill="none" stroke="${accentDeep}" stroke-opacity="0.6" stroke-width="0.7"/>
<circle cx="24" cy="24" r="2.2" fill="${accentLight}" fill-opacity="0.7"/>
<circle cx="176" cy="24" r="2.2" fill="${accentLight}" fill-opacity="0.7"/>
<circle cx="24" cy="176" r="2.2" fill="${accentLight}" fill-opacity="0.7"/>
<circle cx="176" cy="176" r="2.2" fill="${accentLight}" fill-opacity="0.7"/>
<path d="M18 ${waveOne} C46 ${waveOne - 13} 72 ${waveOne + 11} 100 ${waveOne + 1} S154 ${waveOne - 10} 182 ${waveOne + 2}" fill="none" stroke="${accent}" stroke-opacity="0.24" stroke-width="1"/>
<path d="M24 ${waveTwo} C50 ${waveTwo - 9} 74 ${waveTwo + 9} 100 ${waveTwo + 1} S150 ${waveTwo - 8} 177 ${waveTwo + 2}" fill="none" stroke="${accentDeep}" stroke-opacity="0.42" stroke-width="0.8"/>
<g>${petals}</g>
<circle cx="100" cy="100" r="70" fill="none" stroke="${accent}" stroke-opacity="0.32" stroke-width="1"/>
<circle cx="100" cy="100" r="62" fill="none" stroke="${accentLight}" stroke-opacity="0.32" stroke-width="0.8" stroke-dasharray="2 5"/>
<circle cx="100" cy="100" r="31" fill="none" stroke="${accent}" stroke-opacity="0.42" stroke-width="0.9"/>
<path d="M100 82 L114 100 L100 118 L86 100 Z" fill="${accent}" fill-opacity="0.12" stroke="${accentLight}" stroke-opacity="0.72" stroke-width="1"/>
<path d="M100 92 L107 100 L100 108 L93 100 Z" fill="none" stroke="${accent}" stroke-opacity="0.7" stroke-width="0.8"/>
<circle cx="100" cy="100" r="4" fill="${accentLight}" fill-opacity="0.82"/>
${stars}
</svg>`;

  const dataUri = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  mysteryArtworkCache.set(figureId, dataUri);
  return dataUri;
}

export function getFigureArtworkSource(figure, { conceal = false } = {}) {
  return (
    resolveMagwayImage(figure) ??
    (conceal ? createMysteryArtwork(figure) : null)
  );
}

export function pickPuzzleFigure(pool = MAGWAY_FIGURES, rng = Math.random) {
  const withPortrait = pool.filter((figure) => resolveMagwayImage(figure));
  return pickRandom(withPortrait.length > 0 ? withPortrait : pool, rng);
}

// ---------------------------------------------------------------------------
// Text / score helpers
// ---------------------------------------------------------------------------

export function getFigureInitial(name) {
  const text = typeof name === "string" ? name.trim() : "";
  if (!text) return "မ";

  if (
    typeof Intl !== "undefined" &&
    typeof Intl.Segmenter === "function"
  ) {
    try {
      const segmenter = new Intl.Segmenter("my", { granularity: "grapheme" });
      const first = segmenter.segment(text)[Symbol.iterator]().next().value
        ?.segment;
      if (first) return first;
    } catch {
      // Fall through to code-point extraction below.
    }
  }

  return Array.from(text)[0] ?? "မ";
}

export function toMyanmarDigits(value) {
  const numerals = "၀၁၂၃၄၅၆၇၈၉";
  return String(value ?? "").replace(/\d/g, (digit) => numerals[Number(digit)]);
}

export function createGuestName(rng = Math.random) {
  const number = 10 + Math.floor(rng() * 90);
  return `ဧည့်သည် ${toMyanmarDigits(number)}`;
}

export function calculateMatchScore({ wrongAttempts = 0, seconds = 0 } = {}) {
  const wrong = Math.max(0, Number(wrongAttempts) || 0);
  const elapsed = Math.max(0, Number(seconds) || 0);
  const raw =
    MAGWAY_MATCH_SCORE.base -
    wrong * MAGWAY_MATCH_SCORE.wrongPenalty -
    elapsed * MAGWAY_MATCH_SCORE.secondPenalty;

  return Math.max(0, Math.round(raw));
}

export function calculatePuzzleScore({
  mode = "normal",
  misses = 0,
  seconds = 0,
  bonusCorrect = false,
} = {}) {
  const config =
    MAGWAY_PUZZLE_MODES[mode]?.score ??
    MAGWAY_PUZZLE_MODES.normal.score;
  const wrongDrops = Math.max(0, Number(misses) || 0);
  const elapsed = Math.max(0, Number(seconds) || 0);
  const raw =
    config.base -
    wrongDrops * config.missPenalty -
    elapsed * config.secondPenalty;
  const baseScore = Math.max(config.floor, Math.round(raw));

  return baseScore + (bonusCorrect ? config.correctBonus : 0);
}

export function getWhoAmIScore(stage) {
  return (
    MAGWAY_WHO_AM_I_STAGES[stage]?.points ??
    MAGWAY_WHO_AM_I_STAGES[MAGWAY_WHO_AM_I_STAGES.length - 1].points
  );
}
