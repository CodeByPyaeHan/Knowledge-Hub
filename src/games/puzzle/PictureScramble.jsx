import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Trophy, ArrowLeft, Timer, Move, Sparkles, Medal } from "lucide-react";
import puzzleData from "../../data/puzzleData.json";
import { playSound, stopSound } from "../../utils/sound";
import { vibrate } from "../../utils/haptics";

export default function PictureScramble({ gridSize = 3, onBack }) {
  const [gameState, setGameState] = useState("playing");
  const [moves, setMoves] = useState(0);
  const [tiles, setTiles] = useState([]);
  const [currentPuzzle, setCurrentPuzzle] = useState(null);
  const [timer, setTimer] = useState(0);
  const [imgUrl, setImgUrl] = useState("");
  const [playerName, setPlayerName] = useState("");
  const [isTop10, setIsTop10] = useState(false);
  const boardRef = useRef(null);
  const [boardWidth, setBoardWidth] = useState(0);

  const images = import.meta.glob(
    "../../assets/images/scramble/*.{png,jpg,jpeg,webp}",
    {
      eager: true,
    },
  );

  const BLANK_VALUE = gridSize * gridSize - 1;

  // Level string for storage
  const levelKey = gridSize === 3 ? "kid" : "junior";

  //Play background music for scramble
  useEffect(() => {
    playSound("scramblebgmusic");
    return () => {
      stopSound("scramblebgmusic");
    };
  }, []);

  useEffect(() => {
    const updateSize = () => {
      if (boardRef.current) setBoardWidth(boardRef.current.offsetWidth);
    };
    window.addEventListener("resize", updateSize);
    updateSize();
    return () => window.removeEventListener("resize", updateSize);
  }, []);

  useEffect(() => {
    if (gameState !== "playing") return;
    const interval = setInterval(() => setTimer((t) => t + 1), 1000);
    return () => clearInterval(interval);
  }, [gameState]);

  useEffect(() => {
    const puzzle =
      puzzleData.puzzles[Math.floor(Math.random() * puzzleData.puzzles.length)];
    const imgPath = `../../assets/images/scramble/${puzzle.imageName}`;
    setImgUrl(images[imgPath]?.default || "");
    setCurrentPuzzle(puzzle);
    const init = Array.from({ length: gridSize * gridSize }, (_, i) => i);
    setTiles(shuffleSolvable(init));
    setTimer(0);
    setMoves(0);
    setGameState("playing");
    setPlayerName("");
    setIsTop10(false);
  }, [gridSize]);

  const shuffleSolvable = (array) => {
    let t = [...array];
    let blank = t.indexOf(BLANK_VALUE);
    for (let i = 0; i < 200; i++) {
      const r = Math.floor(blank / gridSize),
        c = blank % gridSize,
        n = [];
      if (r > 0) n.push(blank - gridSize);
      if (r < gridSize - 1) n.push(blank + gridSize);
      if (c > 0) n.push(blank - 1);
      if (c < gridSize - 1) n.push(blank + 1);
      const move = n[Math.floor(Math.random() * n.length)];
      [t[blank], t[move]] = [t[move], t[blank]];
      blank = move;
    }
    return t;
  };

  const calculateScore = () => {
    const config = {
      kid: { base: 2000, movePenalty: 15, timePenalty: 5, minScore: 300 },
      junior: { base: 6000, movePenalty: 25, timePenalty: 10, minScore: 800 },
    };
    const selected = config[levelKey];
    let finalScore =
      selected.base -
      moves * selected.movePenalty -
      timer * selected.timePenalty;
    return Math.max(Math.round(finalScore), selected.minScore);
  };

  const handleTileClick = (index) => {
    if (gameState !== "playing") return;
    const blank = tiles.indexOf(BLANK_VALUE);
    const r1 = Math.floor(index / gridSize),
      c1 = index % gridSize;
    const r2 = Math.floor(blank / gridSize),
      c2 = blank % gridSize;

    if (Math.abs(r1 - r2) + Math.abs(c1 - c2) === 1) {
      const next = [...tiles];
      [next[index], next[blank]] = [next[blank], next[index]];
      setTiles(next);
      setMoves((m) => m + 1);
      playSound("move");
      vibrate(10);

      if (next.every((v, i) => v === i)) {
        setGameState("won");
        checkHighscore();
        vibrate([30, 50, 30]);
      }
    }
  };

  const checkHighscore = () => {
    const storageKey = `picturescramble_${levelKey}`;
    const leaderboard = JSON.parse(localStorage.getItem(storageKey) || "[]");
    const currentScore = calculateScore();
    if (
      leaderboard.length < 10 ||
      currentScore > (leaderboard[leaderboard.length - 1]?.score || 0)
    ) {
      setIsTop10(true);
    }
  };

  const saveTopScore = () => {
    if (!playerName) return alert("Enter your name!");
    const storageKey = `picturescramble_${levelKey}`;
    const leaderboard = JSON.parse(localStorage.getItem(storageKey) || "[]");

    leaderboard.push({
      name: playerName,
      score: calculateScore(),
      time: timer,
      moves: moves,
      date: new Date().toISOString(),
    });

    leaderboard.sort((a, b) => b.score - a.score);
    if (leaderboard.length > 10) leaderboard.pop();

    localStorage.setItem(storageKey, JSON.stringify(leaderboard));
    setIsTop10(false);
    onBack(); // Go back after saving
  };

  return (
    <div className="min-h-screen bg-[#020617] text-white p-6 flex flex-col items-center overflow-x-hidden relative">
      <div className="absolute top-0 w-full h-64 bg-blue-600/10 blur-[120px] -z-10" />

      {/* HEADER */}
      <header className="w-full max-w-lg flex justify-between items-center mb-8">
        <motion.button
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          onClick={onBack}
          className="p-3 bg-white/5 rounded-2xl border border-white/10"
        >
          <ArrowLeft size={24} />
        </motion.button>
        <div className="text-center">
          <h1 className="text-2xl font-black italic tracking-tighter uppercase text-blue-500">
            Restoration
          </h1>
          <p className="text-[9px] font-bold tracking-[0.3em] text-slate-500 uppercase">
            {levelKey} Mode
          </p>
        </div>
        <div className="w-12" />
      </header>

      {/* HUD & PREVIEW */}
      <div className="w-full max-w-md grid grid-cols-2 gap-4 mb-6">
        <div className="flex flex-col gap-3">
          <div className="bg-white/5 backdrop-blur-md border border-white/10 p-3 rounded-2xl flex items-center gap-3">
            <Timer size={18} className="text-blue-400" />
            <span className="text-lg font-mono font-black">{timer}s</span>
          </div>
          <div className="bg-white/5 backdrop-blur-md border border-white/10 p-3 rounded-2xl flex items-center gap-3">
            <Move size={18} className="text-emerald-400" />
            <span className="text-lg font-mono font-black">{moves}</span>
          </div>
        </div>

        <div className="relative group">
          <div className="absolute -inset-1 bg-linear-to-r from-blue-500 to-indigo-500 rounded-3xl blur opacity-20" />
          <div className="relative bg-slate-900 border border-white/10 p-1.5 rounded-3xl">
            <img
              src={imgUrl}
              alt="Preview"
              className="w-full h-38 object-cover rounded-2xl opacity-80 group-hover:opacity-100 transition"
            />
            <div className="absolute bottom-2 right-2 bg-black/60 backdrop-blur-md px-2 py-0.5 rounded-lg border border-white/10">
              <p className="text-[8px] font-black uppercase tracking-widest text-white/70">
                Reference
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* BOARD */}
      <motion.div
        ref={boardRef}
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="relative p-2 bg-slate-900/50 backdrop-blur-xl rounded-[2.5rem] shadow-2xl border border-white/10 aspect-square w-full max-w-md overflow-hidden"
      >
        <div
          className="grid gap-1 w-full h-full"
          style={{ gridTemplateColumns: `repeat(${gridSize}, 1fr)` }}
        >
          {tiles.map((tile, index) => {
            const isBlank = tile === BLANK_VALUE;
            const r = Math.floor(tile / gridSize);
            const c = tile % gridSize;
            const size = boardWidth / gridSize;
            return (
              <motion.div
                key={index}
                layout
                onClick={() => handleTileClick(index)}
                className={`relative rounded-2xl cursor-pointer overflow-hidden ${
                  isBlank
                    ? "bg-slate-950/50 shadow-inner"
                    : "shadow-lg border border-white/5"
                }`}
                style={
                  !isBlank
                    ? {
                        backgroundImage: `url(${imgUrl})`,
                        backgroundSize: `${boardWidth}px ${boardWidth}px`,
                        backgroundPosition: `-${c * size}px -${r * size}px`,
                      }
                    : {}
                }
              >
                {!isBlank && (
                  <div className="absolute inset-0 bg-linear-to-tr from-black/20 to-transparent pointer-events-none" />
                )}
              </motion.div>
            );
          })}
        </div>
      </motion.div>

      {/* WIN OVERLAY */}
      <AnimatePresence>
        {gameState === "won" && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="fixed inset-0 bg-[#020617]/90 backdrop-blur-xl flex items-center justify-center z-50 p-6"
          >
            <motion.div
              initial={{ scale: 0.9, y: 30 }}
              animate={{ scale: 1, y: 0 }}
              className="bg-slate-900 border border-white/10 p-8 rounded-[3rem] w-full max-w-sm text-center relative overflow-hidden shadow-2xl"
            >
              <div className="absolute top-0 left-0 w-full h-2 bg-linear-to-r from-blue-500 via-emerald-500 to-blue-500" />
              <Trophy size={60} className="mx-auto text-yellow-400 mb-4" />
              <h2 className="text-2xl font-black uppercase italic mb-2">
                Master Restored!
              </h2>
              <div className="mb-6">
                <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest block">
                  Final Score
                </span>
                <span className="text-4xl font-black text-white italic">
                  {calculateScore().toLocaleString()}
                </span>
              </div>

              <div className="bg-white/5 rounded-3xl p-4 mb-6 border border-white/5">
                <p className="text-[10px] font-black text-emerald-400 uppercase mb-1">
                  Did you know?
                </p>
                <p className="text-xs text-slate-300 italic">
                  "{currentPuzzle?.fact}"
                </p>
              </div>

              {isTop10 ? (
                <div className="space-y-3">
                  <p className="text-amber-400 text-[10px] font-black uppercase tracking-widest animate-pulse">
                    New Top 10 Highscore!
                  </p>
                  <input
                    type="text"
                    placeholder="Your Name"
                    value={playerName}
                    onChange={(e) => setPlayerName(e.target.value)}
                    className="w-full bg-black/40 border border-white/10 p-4 rounded-2xl text-center font-bold focus:border-blue-500 outline-none transition-all"
                  />
                  <button
                    onClick={saveTopScore}
                    className="w-full py-4 bg-blue-600 rounded-2xl font-black uppercase tracking-widest shadow-lg"
                  >
                    Save Record
                  </button>
                </div>
              ) : (
                <button
                  onClick={onBack}
                  className="w-full py-4 bg-slate-800 rounded-2xl font-black uppercase tracking-widest"
                >
                  Continue
                </button>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
