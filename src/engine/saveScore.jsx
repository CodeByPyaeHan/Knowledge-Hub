// src/engine/saveScore.js
export const saveScore = (gameKey, scoreData) => {
  const leaderboard = JSON.parse(localStorage.getItem(gameKey) || "[]");
  leaderboard.push(scoreData);
  // Sort by score descending, then time ascending
  leaderboard.sort((a, b) =>
    b.score === a.score ? a.time - b.time : b.score - a.score,
  );
  localStorage.setItem(gameKey, JSON.stringify(leaderboard.slice(0, 10))); // top 10
};
