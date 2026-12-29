import sourceQuizData from "./quizData.json";
import magwayQuizData from "./magwayQuizData.json";
import { MAGWAY_QUIZ_CATEGORY_ID, QUIZ_PHASES } from "./magwayMeta";

const toText = (value) => (typeof value === "string" ? value.trim() : "");

const normalizeQuestion = (item, idPrefix, index) => {
  const source = item && typeof item === "object" ? item : {};
  const options = Array.isArray(source.options)
    ? source.options.map((option) => String(option ?? "").trim())
    : [];

  return {
    ...source,
    id: source.id ?? `${idPrefix}-${index + 1}`,
    question: toText(source.question),
    options,
    answer: toText(source.answer),
    fact: toText(source.fact),
  };
};

const normalizeMagwayPhase = (phase) => {
  const list = Array.isArray(magwayQuizData?.magway_legends?.[phase])
    ? magwayQuizData.magway_legends[phase]
    : [];

  return list.map((item, index) =>
    normalizeQuestion(item, `magway-${phase}`, index),
  );
};

const magwayCategory = Object.fromEntries(
  QUIZ_PHASES.map((phase) => [phase, normalizeMagwayPhase(phase)]),
);

// Existing quiz categories are spread through untouched. Only the new
// Magway category is normalized, so existing game behavior stays the same.
export const quizBank = {
  ...sourceQuizData,
  [MAGWAY_QUIZ_CATEGORY_ID]: magwayCategory,
};

export const getQuizCategory = (categoryId) => quizBank[categoryId] ?? null;

export const isPlayableQuizCategory = (categoryData) => {
  if (!categoryData || typeof categoryData !== "object") return false;

  return QUIZ_PHASES.every((phase) => {
    const questions = categoryData[phase];

    return (
      Array.isArray(questions) &&
      questions.length >= 5 &&
      questions.every(
        (item) =>
          item &&
          typeof item.question === "string" &&
          item.question.trim().length > 0 &&
          Array.isArray(item.options) &&
          item.options.length >= 2 &&
          item.options.includes(item.answer),
      )
    );
  });
};
