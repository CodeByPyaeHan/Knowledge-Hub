// src/games/puzzle/PuzzleGame.jsx
import PictureScramble from "./PictureScramble";

export default function PuzzleGame({ ageGroup, onBack, onGameEnd }) {
  // You can tune difficulty by age later
  const difficulty = ageGroup === "kids" ? 3 : 5;

  return (
    <PictureScramble
      gridSize={difficulty}
      onFinish={(timeTaken) => {
        // scoring rule (example)
        const score = Math.max(100 - timeTaken, 10);
      }}
      onBack={onBack}
    />
  );
}
