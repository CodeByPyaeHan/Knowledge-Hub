// Shared constants for the Magway Region Prominent Figures module.

export const MAGWAY_QUIZ_CATEGORY_ID = "magway_legends";

export const QUIZ_PHASES = Object.freeze(["warmup", "pressure", "insane"]);

export const MAGWAY_DISTRICTS = Object.freeze([
  {
    id: "magway",
    name: "မကွေးခရိုင်",
    nameEn: "Magway",
    accent: "#f59e0b",
  },
  {
    id: "chauk",
    name: "ချောက်ခရိုင်",
    nameEn: "Chauk",
    accent: "#fb7185",
  },
  {
    id: "pakokku",
    name: "ပခုက္ကူခရိုင်",
    nameEn: "Pakokku",
    accent: "#38bdf8",
  },
  {
    id: "minbu",
    name: "မင်းဘူးခရိုင်",
    nameEn: "Minbu",
    accent: "#34d399",
  },
  {
    id: "thayet",
    name: "သရက်ခရိုင်",
    nameEn: "Thayet",
    accent: "#a78bfa",
  },
  {
    id: "gangaw",
    name: "ဂန့်ဂေါခရိုင်",
    nameEn: "Gangaw",
    accent: "#2dd4bf",
  },
]);

export const MAGWAY_DISTRICT_IDS = Object.freeze(
  MAGWAY_DISTRICTS.map((district) => district.id),
);

// Shared broad-category metadata used by figure avatars, filters and quizzes.
// `icon` is a semantic key resolved to a lucide icon in FigureAvatar.jsx.
export const MAGWAY_BROAD_CATEGORIES = Object.freeze({
  military: Object.freeze({
    id: "military",
    label: "စစ်ဘက်နှင့် တော်လှန်ရေး",
    accent: "#f87171",
    icon: "shield",
  }),
  civil: Object.freeze({
    id: "civil",
    label: "နယ်ဘက်၊ နိုင်ငံရေးနှင့် အုပ်ချုပ်ရေး",
    accent: "#fbbf24",
    icon: "landmark",
  }),
  literature: Object.freeze({
    id: "literature",
    label: "စာပေ၊ သမိုင်းနှင့် ယဉ်ကျေးမှု",
    accent: "#60a5fa",
    icon: "book",
  }),
  religion: Object.freeze({
    id: "religion",
    label: "ဘာသာရေးနှင့် ကျမ်းဂန်",
    accent: "#c084fc",
    icon: "sparkles",
  }),
  science: Object.freeze({
    id: "science",
    label: "သိပ္ပံနှင့် ပညာရေး",
    accent: "#34d399",
    icon: "flask",
  }),
  arts: Object.freeze({
    id: "arts",
    label: "အနုပညာ၊ ဂီတနှင့် ရုပ်ရှင်",
    accent: "#f472b6",
    icon: "palette",
  }),
  sports: Object.freeze({
    id: "sports",
    label: "အားကစား",
    accent: "#fb923c",
    icon: "trophy",
  }),
});

export const MAGWAY_BROAD_CATEGORY_IDS = Object.freeze(
  Object.keys(MAGWAY_BROAD_CATEGORIES),
);

export const getBroadCategoryMeta = (categoryId) =>
  MAGWAY_BROAD_CATEGORIES[categoryId] ?? null;

export const MAGWAY_CONNECTION_PROMPTS = Object.freeze({
  native: "ဇာတိခရိုင်",
  associated: "ဆက်နွှယ်ရာ ခရိုင်",
});

export const MAGWAY_CONNECTION_LABELS = Object.freeze({
  native: "ဇာတိ",
  associated: "ဆက်နွှယ်",
});

export const getConnectionPrompt = (connectionType) =>
  MAGWAY_CONNECTION_PROMPTS[connectionType] ??
  MAGWAY_CONNECTION_PROMPTS.associated;

export const getConnectionLabel = (connectionType) =>
  MAGWAY_CONNECTION_LABELS[connectionType] ??
  MAGWAY_CONNECTION_LABELS.associated;

export const MAGWAY_STORAGE_KEYS = Object.freeze({
  quiz: `quiz_${MAGWAY_QUIZ_CATEGORY_ID}`,
  match: "magway_match",
  puzzle: Object.freeze({
    kid: "magway_puzzle_kid",
    normal: "magway_puzzle_normal",
    challenge: "magway_puzzle_challenge",
  }),
  whoAmI: Object.freeze({
    5: "magway_whoami_5",
    10: "magway_whoami_10",
  }),
});

export const MAGWAY_SOUNDS = Object.freeze({
  mapMusic: "mapbgmusic",
  matchMusic: "quizbgmusic",
  whoAmIMusic: "quizbgmusic",
  puzzleMusic: "scramblebgmusic",
});

export const MAGWAY_MATCH_PAIR_COUNT = 5;

export const MAGWAY_MATCH_SCORE = Object.freeze({
  base: 1000,
  wrongPenalty: 100,
  secondPenalty: 4,
});

export const MAGWAY_WHO_AM_I_ROUND_OPTIONS = Object.freeze([5, 10]);

// Tiles are out of 9. The last tile is revealed when the answer is chosen.
export const MAGWAY_WHO_AM_I_STAGES = Object.freeze([
  Object.freeze({ stage: 0, points: 500, revealedTiles: 3 }),
  Object.freeze({ stage: 1, points: 300, revealedTiles: 6 }),
  Object.freeze({ stage: 2, points: 150, revealedTiles: 8 }),
]);

export const MAGWAY_PUZZLE_MODES = Object.freeze({
  kid: Object.freeze({
    id: "kid",
    label: "Kid",
    nameMy: "ကလေး",
    cols: 3,
    rows: 3,
    showNumbers: true,
    showGuide: true,
    guideStyle: "reference",
    storageKey: MAGWAY_STORAGE_KEYS.puzzle.kid,
    score: Object.freeze({
      base: 1500,
      missPenalty: 75,
      secondPenalty: 3,
      correctBonus: 300,
      floor: 300,
    }),
  }),
  normal: Object.freeze({
    id: "normal",
    label: "Normal",
    nameMy: "ပုံမှန်",
    cols: 3,
    rows: 3,
    showNumbers: false,
    showGuide: true,
    guideStyle: "ghost",
    storageKey: MAGWAY_STORAGE_KEYS.puzzle.normal,
    score: Object.freeze({
      base: 2500,
      missPenalty: 100,
      secondPenalty: 5,
      correctBonus: 300,
      floor: 500,
    }),
  }),
  challenge: Object.freeze({
    id: "challenge",
    label: "Challenge",
    nameMy: "စိန်ခေါ်မှု",
    cols: 4,
    rows: 3,
    showNumbers: false,
    showGuide: true,
    guideStyle: "ghost",
    storageKey: MAGWAY_STORAGE_KEYS.puzzle.challenge,
    score: Object.freeze({
      base: 4000,
      missPenalty: 150,
      secondPenalty: 8,
      correctBonus: 300,
      floor: 800,
    }),
  }),
});

export const MAGWAY_PUZZLE_MODE_IDS = Object.freeze(
  Object.keys(MAGWAY_PUZZLE_MODES),
);
