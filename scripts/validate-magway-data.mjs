import { existsSync, readFileSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const FIGURES_PATH = join(ROOT, "src", "data", "magwayFigures.json");
const QUIZ_PATH = join(ROOT, "src", "data", "magwayQuizData.json");
const IMAGE_DIR = join(ROOT, "src", "assets", "images", "magway");

const MIN_FIGURE_COUNT = 43;
const MIN_QUIZ_COUNT_PER_PHASE = 10;

const EXPECTED_DISTRICTS = {
  magway: "မကွေးခရိုင်",
  chauk: "ချောက်ခရိုင်",
  pakokku: "ပခုက္ကူခရိုင်",
  minbu: "မင်းဘူးခရိုင်",
  thayet: "သရက်ခရိုင်",
  gangaw: "ဂန့်ဂေါခရိုင်",
};
const DISTRICT_IDS = Object.keys(EXPECTED_DISTRICTS);

const EXPECTED_BROAD_CATEGORIES = {
  military: "စစ်ဘက်နှင့် တော်လှန်ရေး",
  civil: "နယ်ဘက်၊ နိုင်ငံရေးနှင့် အုပ်ချုပ်ရေး",
  literature: "စာပေ၊ သမိုင်းနှင့် ယဉ်ကျေးမှု",
  religion: "ဘာသာရေးနှင့် ကျမ်းဂန်",
  science: "သိပ္ပံနှင့် ပညာရေး",
  arts: "အနုပညာ၊ ဂီတနှင့် ရုပ်ရှင်",
  sports: "အားကစား",
};
const BROAD_CATEGORY_IDS = Object.keys(EXPECTED_BROAD_CATEGORIES);

const REQUIRED_TEXT_FIELDS = [
  "id",
  "name",
  "era",
  "township",
  "district",
  "districtId",
  "category",
  "broadCategory",
  "role",
  "achievement",
  "shortMatchClue",
];

const CONNECTION_TYPES = new Set(["native", "associated"]);
const IMAGE_TYPES = new Set(["photo", "illustration"]);
const IMAGE_EXTENSIONS = [".webp", ".png", ".jpg", ".jpeg"];
const QUIZ_PHASES = ["warmup", "pressure", "insane"];
const QUIZ_CATEGORY_ID = "magway_legends";

const errors = [];
const warnings = [];

const fail = (message) => errors.push(message);
const warn = (message) => warnings.push(message);
const isNonEmptyString = (value) =>
  typeof value === "string" && value.trim().length > 0;

function readJsonFile(filePath, label) {
  if (!existsSync(filePath)) {
    fail(`${label} not found at ${filePath}`);
    return null;
  }

  try {
    return JSON.parse(readFileSync(filePath, "utf8"));
  } catch (error) {
    fail(`${label} is not valid JSON: ${error.message}`);
    return null;
  }
}

function findPortraitFile(imageName) {
  if (!isNonEmptyString(imageName)) return null;

  const fileName = imageName.trim().replace(/\\/g, "/").split("/").pop();
  const baseName = fileName.replace(/\.[^.]+$/, "");
  const candidates = [
    fileName,
    ...IMAGE_EXTENSIONS.map((extension) => `${baseName}${extension}`),
  ];
  const seen = new Set();

  for (const candidate of candidates) {
    const lowerCandidate = candidate.toLowerCase();
    if (seen.has(lowerCandidate)) continue;
    seen.add(lowerCandidate);

    const filePath = join(IMAGE_DIR, candidate);
    if (!existsSync(filePath)) continue;

    try {
      if (statSync(filePath).size > 0) return candidate;
      warn(`Portrait "${candidate}" exists but is empty.`);
    } catch {
      // Treat unreadable files as missing; fallback artwork will be used.
    }
  }

  return null;
}

function validateFigures(figures) {
  if (!Array.isArray(figures)) {
    fail("magwayFigures.json must contain a JSON array.");
    return;
  }

  if (figures.length < MIN_FIGURE_COUNT) {
    fail(
      `Expected at least ${MIN_FIGURE_COUNT} figures, found ${figures.length}.`,
    );
  }

  const ids = new Set();
  const names = new Set();
  const clues = new Set();
  const districtCounts = Object.fromEntries(
    DISTRICT_IDS.map((id) => [id, 0]),
  );
  const connectionCounts = { native: 0, associated: 0 };
  const imageTypeCounts = { photo: 0, illustration: 0 };
  const broadCategoryCounts = Object.fromEntries(
    BROAD_CATEGORY_IDS.map((id) => [id, 0]),
  );
  const missingPortraits = [];
  let foundPortraits = 0;

  figures.forEach((figure, index) => {
    const label =
      figure && isNonEmptyString(figure.id)
        ? `Figure[${index}] (${figure.id})`
        : `Figure[${index}]`;

    if (!figure || typeof figure !== "object" || Array.isArray(figure)) {
      fail(`${label} is not an object.`);
      return;
    }

    for (const field of REQUIRED_TEXT_FIELDS) {
      if (!isNonEmptyString(figure[field])) {
        fail(`${label}: missing or empty "${field}".`);
      }
    }

    if (isNonEmptyString(figure.id)) {
      if (ids.has(figure.id)) fail(`${label}: duplicate id "${figure.id}".`);
      ids.add(figure.id);
    }

    if (isNonEmptyString(figure.name)) {
      if (names.has(figure.name)) {
        fail(`${label}: duplicate name "${figure.name}".`);
      }
      names.add(figure.name);
    }

    if (isNonEmptyString(figure.shortMatchClue)) {
      const clue = figure.shortMatchClue.trim();
      if (clues.has(clue)) {
        fail(`${label}: duplicate shortMatchClue "${clue}".`);
      }
      clues.add(clue);
    }

    if (isNonEmptyString(figure.districtId)) {
      if (!DISTRICT_IDS.includes(figure.districtId)) {
        fail(
          `${label}: unknown districtId "${figure.districtId}" (expected one of ${DISTRICT_IDS.join(", ")}).`,
        );
      } else {
        districtCounts[figure.districtId] += 1;

        if (figure.district !== EXPECTED_DISTRICTS[figure.districtId]) {
          fail(
            `${label}: district label "${figure.district}" does not match districtId "${figure.districtId}" (expected "${EXPECTED_DISTRICTS[figure.districtId]}").`,
          );
        }
      }
    }

    if (!CONNECTION_TYPES.has(figure.connectionType)) {
      fail(
        `${label}: connectionType must be "native" or "associated", found ${JSON.stringify(figure.connectionType)}.`,
      );
    } else {
      connectionCounts[figure.connectionType] += 1;
    }

    if (!IMAGE_TYPES.has(figure.imageType)) {
      fail(
        `${label}: imageType must be "photo" or "illustration", found ${JSON.stringify(figure.imageType)}.`,
      );
    } else {
      imageTypeCounts[figure.imageType] += 1;
    }

    if (
      !Array.isArray(figure.coordinates) ||
      figure.coordinates.length !== 2 ||
      !figure.coordinates.every(
        (value) => typeof value === "number" && Number.isFinite(value),
      )
    ) {
      fail(`${label}: coordinates must be two finite numbers [lng, lat].`);
    }

    if (
      !Array.isArray(figure.whoAmIClues) ||
      figure.whoAmIClues.length !== 3 ||
      !figure.whoAmIClues.every(isNonEmptyString)
    ) {
      fail(`${label}: whoAmIClues must contain exactly 3 non-empty strings.`);
    }

    if (!isNonEmptyString(figure.image)) {
      fail(`${label}: image must be a non-empty filename string.`);
    }

    if (isNonEmptyString(figure.broadCategory)) {
      if (!BROAD_CATEGORY_IDS.includes(figure.broadCategory)) {
        fail(
          `${label}: unknown broadCategory "${figure.broadCategory}" (expected one of ${BROAD_CATEGORY_IDS.join(", ")}).`,
        );
      } else {
        broadCategoryCounts[figure.broadCategory] += 1;
      }

      if (
        isNonEmptyString(figure.broadCategoryLabel) &&
        EXPECTED_BROAD_CATEGORIES[figure.broadCategory] &&
        figure.broadCategoryLabel !==
          EXPECTED_BROAD_CATEGORIES[figure.broadCategory]
      ) {
        fail(
          `${label}: broadCategoryLabel "${figure.broadCategoryLabel}" does not match broadCategory "${figure.broadCategory}" (expected "${EXPECTED_BROAD_CATEGORIES[figure.broadCategory]}").`,
        );
      }
    }

    if (isNonEmptyString(figure.image)) {
      const extension = figure.image.trim().toLowerCase().match(/\.[^.]+$/)?.[0];
      if (extension && !IMAGE_EXTENSIONS.includes(extension)) {
        warn(
          `${label}: image extension "${extension}" is not one of ${IMAGE_EXTENSIONS.join(", ")}.`,
        );
      }

      const portrait = findPortraitFile(figure.image);
      if (portrait) foundPortraits += 1;
      else missingPortraits.push(figure.image);
    }
  });

  for (const districtId of DISTRICT_IDS) {
    if (districtCounts[districtId] < 1) {
      fail(
        `District "${districtId}" must have at least 1 figure (found ${districtCounts[districtId]}).`,
      );
    }
  }

  for (const categoryId of BROAD_CATEGORY_IDS) {
    if (broadCategoryCounts[categoryId] < 1) {
      fail(
        `Broad category "${categoryId}" must have at least 1 figure (found ${broadCategoryCounts[categoryId]}).`,
      );
    }
  }

  if (!existsSync(IMAGE_DIR)) {
    warn(
      `Portrait folder is missing at ${IMAGE_DIR}; placeholder artwork will be used.`,
    );
  }

  if (missingPortraits.length > 0) {
    const preview = missingPortraits.slice(0, 6).join(", ");
    const suffix =
      missingPortraits.length > 6
        ? `, ... (+${missingPortraits.length - 6} more)`
        : "";
    warn(
      `${missingPortraits.length}/${figures.length} referenced portraits are not present yet (${preview}${suffix}). FigureAvatar fallback artwork will be used.`,
    );
  }

  console.log("Figures");
  console.log(`  total: ${figures.length} (minimum ${MIN_FIGURE_COUNT})`);
  console.log(
    `  districts: ${DISTRICT_IDS.map((id) => `${id}=${districtCounts[id]}`).join(", ")}`,
  );
  console.log(
    `  connections: native=${connectionCounts.native}, associated=${connectionCounts.associated}`,
  );
  console.log(
    `  image types: photo=${imageTypeCounts.photo}, illustration=${imageTypeCounts.illustration}`,
  );
  console.log(
    `  unique ids=${ids.size}, names=${names.size}, clues=${clues.size}`,
  );
  console.log(
    `  portraits on disk: ${foundPortraits}/${figures.length} (missing files are warnings)`,
  );
  console.log(
    `  broad categories: ${Object.entries(broadCategoryCounts)
      .map(([key, count]) => `${key}=${count}`)
      .join(", ")}`,
  );
}

function validateQuiz(quizData) {
  if (!quizData || typeof quizData !== "object" || Array.isArray(quizData)) {
    fail("magwayQuizData.json must contain a JSON object.");
    return;
  }

  if (!(QUIZ_CATEGORY_ID in quizData)) {
    fail(`Quiz data is missing root key "${QUIZ_CATEGORY_ID}".`);
    return;
  }

  const category = quizData[QUIZ_CATEGORY_ID];
  const summary = [];

  for (const phase of QUIZ_PHASES) {
    const questions = category?.[phase];

    if (!Array.isArray(questions)) {
      fail(`Quiz phase "${phase}" must be an array.`);
      summary.push(`${phase}=missing`);
      continue;
    }

    if (questions.length < MIN_QUIZ_COUNT_PER_PHASE) {
      fail(
        `Quiz phase "${phase}" must contain at least ${MIN_QUIZ_COUNT_PER_PHASE} questions, found ${questions.length}.`,
      );
    }

    const seenQuestions = new Set();

    questions.forEach((item, index) => {
      const label = `Quiz ${QUIZ_CATEGORY_ID}.${phase}[${index}]`;

      if (!item || typeof item !== "object" || Array.isArray(item)) {
        fail(`${label} is not an object.`);
        return;
      }

      if (!isNonEmptyString(item.question)) {
        fail(`${label}: question must be a non-empty string.`);
      } else {
        const text = item.question.trim();
        if (seenQuestions.has(text)) {
          fail(`${label}: duplicate question text within phase.`);
        }
        seenQuestions.add(text);
      }

      if (!Array.isArray(item.options) || item.options.length !== 4) {
        fail(`${label}: options must contain exactly 4 answers.`);
      } else {
        if (!item.options.every(isNonEmptyString)) {
          fail(`${label}: every option must be a non-empty string.`);
        }
        const normalizedOptions = item.options.map((option) =>
          typeof option === "string" ? option.trim() : option,
        );
        if (new Set(normalizedOptions).size !== 4) {
          fail(`${label}: options must be unique.`);
        }
      }

      if (!isNonEmptyString(item.answer)) {
        fail(`${label}: answer must be a non-empty string.`);
      } else if (
        Array.isArray(item.options) &&
        !item.options.some(
          (option) =>
            typeof option === "string" &&
            option.trim() === item.answer.trim(),
        )
      ) {
        fail(`${label}: answer "${item.answer}" is not one of the options.`);
      }

      if (!isNonEmptyString(item.fact)) {
        fail(`${label}: fact must be a non-empty string.`);
      }
    });

    summary.push(`${phase}=${questions.length}`);
  }

  console.log("Quiz");
  console.log(`  category: ${QUIZ_CATEGORY_ID}`);
  console.log(`  phase counts: ${summary.join(", ")}`);
}

function main() {
  console.log("Magway data validation");
  console.log("=======================");

  const figures = readJsonFile(FIGURES_PATH, "src/data/magwayFigures.json");
  const quizData = readJsonFile(QUIZ_PATH, "src/data/magwayQuizData.json");

  if (figures !== null) validateFigures(figures);
  if (quizData !== null) validateQuiz(quizData);

  console.log("");
  console.log(`Errors: ${errors.length}`);
  errors.forEach((message) => console.log(`  [ERROR] ${message}`));

  console.log(`Warnings: ${warnings.length}`);
  warnings.forEach((message) => console.log(`  [WARN] ${message}`));

  if (errors.length > 0) {
    console.log("");
    console.log("FAILED - fix the errors above before continuing.");
    process.exitCode = 1;
    return;
  }

  console.log("");
  console.log(
    `PASS - Magway data is valid (${warnings.length} warning${warnings.length === 1 ? "" : "s"}).`,
  );
}

main();
