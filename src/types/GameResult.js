export const RESULT_TYPES = {
  TIME_BASED: "TIME_BASED",
  SCORE_BASED: "SCORE_BASED",
  MIXED: "MIXED",
};

export function createResult({
  gameId,
  gameName,
  type,
  primary,
  secondary,
  rating,
  fact,
  rawData,
}) {
  return {
    gameId,
    gameName,
    type,
    primary, // main highlight
    secondary, // extra stats array
    rating, // stars or grade
    fact, // did-you-know
    rawData, // original data (for leaderboard)
  };
}
