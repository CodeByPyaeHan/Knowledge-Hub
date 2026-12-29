import { useState, useEffect } from "react";

// Pages
import Home from "./pages/Home";
import GameMenu from "./pages/GameMenu";
import AgeSelect from "./pages/AgeSelect";
import Result from "./pages/Result";
import Leaderboard from "./pages/LeaderBoard";
// Games
import PuzzleGame from "./games/puzzle/PuzzleGame";
import SpeedQuiz from "./games/quiz/SpeedQuiz";
import GlobalMapScout from "./games/globalMapScout/MapScout";
import MemoryGame from "./games/MemoryGame/MemoryGame";
import MagwayMatchGame from "./games/magwayMatch/MagwayMatchGame";
import MagwayWhoAmIGame from "./games/magwayWhoAmI/MagwayWhoAmIGame";
import MagwayPuzzleGame from "./games/magway/MagwayPuzzleGame";

// Map mini-game key to component
const GAME_COMPONENTS = {
  quiz: SpeedQuiz,
  mapscout: GlobalMapScout,
  picturescramble: PuzzleGame,
  memorygame: MemoryGame,
  magwaymatch: MagwayMatchGame,
  magwaywhoami: MagwayWhoAmIGame,
  magwaypuzzle: MagwayPuzzleGame,
};

export default function App() {
  const [page, setPage] = useState("home");
  const [selectedGame, setSelectedGame] = useState(null);
  const [ageGroup, setAgeGroup] = useState(null);
  const [result, setResult] = useState();

  // Auto reset to home after result screen
  useEffect(() => {
    if (page === "result") {
      const timer = setTimeout(() => {
        setPage("home");
        setSelectedGame(null);
        setAgeGroup(null);
        setScore(0);
      }, 10000); // 10 seconds
      return () => clearTimeout(timer);
    }
  }, [page]);

  // Handler when a game is selected from menu
  const handleSelectGame = (gameKey) => {
    console.log("Game selected:", gameKey);
    setSelectedGame(gameKey);
    // setCurrentGame(GAMES[gameKey].name);
    if (gameKey === "picturescramble") {
      setPage("age"); // next: select age
    } else {
      setPage("play");
    }
  };

  // Handler when age is selected
  const handleSelectAge = (age) => {
    setAgeGroup(age);
    setPage("play"); // next: start game
  };

  // Determine which mini-game component to render
  const GameComponent = selectedGame ? GAME_COMPONENTS[selectedGame] : null;

  // Render page based on current state
  switch (page) {
    case "home":
      return <Home onStart={() => setPage("menu")} />;

    case "menu":
      return (
        <GameMenu
          onSelectGame={handleSelectGame}
          onBack={() => {
            setPage("home");
          }} // Pass callback to go back
          onLeaderboard={() => {
            setPage("leaderboard");
          }}
        />
      );

    case "age":
      return (
        <AgeSelect
          onSelectAge={handleSelectAge}
          onBack={() => setPage("menu")}
        />
      );

    case "play":
      if (!GameComponent) return null;
      return (
        <GameComponent ageGroup={ageGroup} onBack={() => setPage("menu")} />
      );
    case "leaderboard":
      return (
        <Leaderboard
          gameKey={selectedGame} // show leaderboard for current game
          onBack={() => setPage("menu")}
        />
      );
    default:
      return <div>Invalid Page</div>;
  }
}
