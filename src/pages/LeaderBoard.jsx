import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Trophy,
  ArrowLeft,
  Crown,
  Zap,
  Image as ImageIcon,
  Link2,
  Fingerprint,
  Puzzle,
} from "lucide-react";
import { MAGWAY_QUIZ_CATEGORY_ID } from "../data/magwayMeta";
import { readTop10 } from "../utils/top10";

// Sub-categories can be plain strings (stored key suffix === label) or objects
// with an explicit `value` used for the storage key and a display `label`.
const getSubValue = (sub) =>
  sub && typeof sub === "object" ? sub.value : sub;
const getSubLabel = (sub) =>
  sub && typeof sub === "object" ? (sub.label ?? sub.value) : sub;

// Game Configuration with Sub-Categories
const GAMES = [
  {
    key: "quiz",
    name: "Speed Quiz",
    color: "emerald",
    icon: <Zap size={16} />,
    subCategories: [
      "General",
      "Math",
      "Science",
      "Sports_Health_quiz",
      "Union_day_quiz",
      MAGWAY_QUIZ_CATEGORY_ID,
    ],
  },
  {
    key: "magway_match",
    name: "Link & Match",
    color: "amber",
    icon: <Link2 size={16} />,
  },
  {
    key: "magway_whoami",
    name: "Who Am I?",
    color: "fuchsia",
    icon: <Fingerprint size={16} />,
    subCategories: [
      { value: "5", label: "5 Rounds" },
      { value: "10", label: "10 Rounds" },
    ],
  },
  {
    key: "magway_puzzle",
    name: "Jigsaw Puzzle",
    color: "rose",
    icon: <Puzzle size={16} />,
    subCategories: [
      { value: "kid", label: "Kid" },
      { value: "normal", label: "Normal" },
      { value: "challenge", label: "Challenge" },
    ],
  },
  {
    key: "picturescramble",
    name: "Scramble",
    color: "blue",
    icon: <ImageIcon size={16} />,
    subCategories: ["Kid", "Junior"],
  },
];

// Literal Tailwind classes per accent so the new boards render correctly even
// though Tailwind cannot generate classes from interpolated color names.
const COLOR_STYLES = {
  emerald: {
    glow: "bg-emerald-600/10",
    tabActive:
      "bg-emerald-600 border-emerald-400 shadow-xl shadow-emerald-900/30 scale-105",
    subActive:
      "bg-emerald-500/20 text-emerald-400 border border-emerald-500/20 shadow-sm",
    bar: "group-hover:bg-emerald-500",
  },
  blue: {
    glow: "bg-blue-600/10",
    tabActive:
      "bg-blue-600 border-blue-400 shadow-xl shadow-blue-900/30 scale-105",
    subActive:
      "bg-blue-500/20 text-blue-400 border border-blue-500/20 shadow-sm",
    bar: "group-hover:bg-blue-500",
  },
  green: {
    glow: "bg-green-600/10",
    tabActive:
      "bg-green-600 border-green-400 shadow-xl shadow-green-900/30 scale-105",
    subActive:
      "bg-green-500/20 text-green-400 border border-green-500/20 shadow-sm",
    bar: "group-hover:bg-green-500",
  },
  amber: {
    glow: "bg-amber-600/10",
    tabActive:
      "bg-amber-600 border-amber-400 shadow-xl shadow-amber-900/30 scale-105",
    subActive:
      "bg-amber-500/20 text-amber-400 border border-amber-500/20 shadow-sm",
    bar: "group-hover:bg-amber-500",
  },
  fuchsia: {
    glow: "bg-fuchsia-600/10",
    tabActive:
      "bg-fuchsia-600 border-fuchsia-400 shadow-xl shadow-fuchsia-900/30 scale-105",
    subActive:
      "bg-fuchsia-500/20 text-fuchsia-400 border border-fuchsia-500/20 shadow-sm",
    bar: "group-hover:bg-fuchsia-500",
  },
  rose: {
    glow: "bg-rose-600/10",
    tabActive:
      "bg-rose-600 border-rose-400 shadow-xl shadow-rose-900/30 scale-105",
    subActive:
      "bg-rose-500/20 text-rose-400 border border-rose-500/20 shadow-sm",
    bar: "group-hover:bg-rose-500",
  },
};

const PODIUM_STYLES = {
  "yellow-400": {
    glow: "shadow-[0_0_30px_rgba(250,204,21,0.2)] border-yellow-400/50",
    text: "text-yellow-400",
    fade: "from-yellow-400/20",
  },
  "slate-400": {
    glow: "shadow-[0_0_20px_rgba(148,163,184,0.1)] border-slate-400/30",
    text: "text-slate-400",
    fade: "from-slate-400/20",
  },
  "orange-600": {
    glow: "shadow-[0_0_20px_rgba(234,88,12,0.1)] border-orange-600/30",
    text: "text-orange-600",
    fade: "from-orange-600/20",
  },
};

export default function Leaderboard({ onBack }) {
  const [selectedGame, setSelectedGame] = useState(GAMES[0].key);
  const [selectedSub, setSelectedSub] = useState("");
  const [scores, setScores] = useState([]);
  const activeGame = GAMES.find((g) => g.key === selectedGame);
  const subCategories = activeGame?.subCategories ?? [];
  const activeSub = subCategories.some(
    (sub) => getSubValue(sub) === selectedSub,
  )
    ? selectedSub
    : subCategories.length > 0
      ? getSubValue(subCategories[0])
      : "";

  // Load Data from LocalStorage (also keeps the selection in sync when the
  // active game changes).
  useEffect(() => {
    const storageKey = activeSub
      ? `${selectedGame}_${activeSub}`.toLowerCase()
      : selectedGame;
    setScores(readTop10(storageKey));
  }, [selectedGame, activeSub]);

  const activeColor = activeGame?.color || "blue";
  const palette = COLOR_STYLES[activeColor] ?? COLOR_STYLES.blue;

  return (
    <div className="min-h-screen bg-[#020617] text-white p-6 font-sans relative overflow-hidden flex flex-col items-center">
      {/* Dynamic Background Glows */}
      <div
        className={`absolute top-0 left-1/4 w-125 h-125 ${palette.glow} blur-[120px] -z-10 transition-colors duration-700`}
      />

      {/* Header */}
      <header className="w-full max-w-2xl flex items-center justify-between mb-8 z-10">
        <button
          onClick={onBack}
          className="p-3 bg-white/5 hover:bg-white/10 rounded-2xl border border-white/10 transition-all active:scale-90"
        >
          <ArrowLeft size={22} />
        </button>
        <div className="text-center">
          <h1 className="text-3xl font-black italic tracking-tighter uppercase bg-linear-to-b from-white to-slate-500 bg-clip-text text-transparent">
            Hall of Fame
          </h1>
          <p className="text-[9px] font-black tracking-[0.4em] text-slate-500 uppercase">
            Season 2025
          </p>
        </div>
        <div className="w-12" />
      </header>

      {/* Main Game Selector */}
      <nav className="w-full justify-center max-w-3xl flex gap-2 mb-6 overflow-x-auto pb-2 no-scrollbar scroll-smooth z-10">
        {GAMES.map((game) => (
          <button
            key={game.key}
            onClick={() => setSelectedGame(game.key)}
            className={`flex items-center gap-2 whitespace-nowrap px-5 py-3.5 rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all border ${
              selectedGame === game.key
                ? (COLOR_STYLES[game.color] ?? COLOR_STYLES.blue).tabActive
                : "bg-slate-900/50 border-white/5 text-slate-500 hover:border-white/10"
            }`}
          >
            {game.icon} {game.name}
          </button>
        ))}
      </nav>

      {/* Level/Sub-category Selector */}
      <div className="w-full max-w-2xl flex justify-start sm:justify-center mb-10 z-10 overflow-x-auto no-scrollbar">
        <AnimatePresence mode="wait">
          {subCategories.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              className="mx-auto inline-flex shrink-0 bg-slate-900/80 p-1.5 rounded-2xl border border-white/5 backdrop-blur-md"
            >
              {subCategories.map((sub) => {
                const value = getSubValue(sub);
                return (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setSelectedSub(value)}
                    className={`min-h-11 whitespace-nowrap px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all active:scale-95 ${
                      activeSub === value
                        ? palette.subActive
                        : "text-slate-500 hover:text-slate-300"
                    }`}
                  >
                    {getSubLabel(sub)}
                  </button>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Leaderboard Content */}
      <main className="w-full max-w-xl z-10 flex-1">
        <AnimatePresence mode="wait">
          {scores.length > 0 ? (
            <motion.div
              key={`${selectedGame}-${activeSub}`}
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.02 }}
            >
              {/* Podium Section */}
              <div className="flex items-end justify-center gap-4 mb-16 px-2 h-64">
                {scores[1] && (
                  <PodiumItem
                    data={scores[1]}
                    rank={2}
                    color="slate-400"
                    height="110px"
                  />
                )}
                {scores[0] && (
                  <PodiumItem
                    data={scores[0]}
                    rank={1}
                    color="yellow-400"
                    height="160px"
                    isMain
                  />
                )}
                {scores[2] && (
                  <PodiumItem
                    data={scores[2]}
                    rank={3}
                    color="orange-600"
                    height="90px"
                  />
                )}
              </div>

              {/* List Section */}
              <div className="space-y-3 pb-10">
                {scores.slice(3, 10).map((item, index) => (
                  <motion.div
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.05 }}
                    key={index}
                    className="group flex justify-between items-center p-5 rounded-3xl bg-slate-900/40 border border-white/5 hover:border-white/10 transition-all"
                  >
                    <div className="flex items-center gap-5">
                      <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center text-[10px] font-black text-slate-500 group-hover:text-white italic transition-colors">
                        #{index + 4}
                      </div>
                      <span className="font-black tracking-tight text-slate-200 uppercase text-sm">
                        {item.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-5">
                      <div className="text-right">
                        <span className="block text-base font-black text-white">
                          {item.score.toLocaleString()}
                        </span>
                        {item.time && (
                          <span className="block text-[9px] text-slate-500 font-bold uppercase tracking-widest">
                            {item.time} seconds
                          </span>
                        )}
                      </div>
                      <div
                        className={`w-1.5 h-8 bg-slate-800 rounded-full transition-colors duration-500 ${palette.bar}`}
                      />
                    </div>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          ) : (
            <EmptyState activeColor={activeColor} />
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}

function PodiumItem({ data, rank, color, height, isMain }) {
  const palette = PODIUM_STYLES[color] ?? PODIUM_STYLES["slate-400"];

  return (
    <div
      className={`flex flex-col items-center flex-1 transition-all duration-700 ${
        isMain ? "z-20 scale-110" : "z-10"
      }`}
    >
      <div className="h-16 flex items-end justify-center mb-3">
        {isMain ? (
          <motion.div
            animate={{ y: [0, -10, 0] }}
            transition={{ repeat: Infinity, duration: 3 }}
          >
            <Crown
              size={48}
              className="text-yellow-400 drop-shadow-xl"
              fill="currentColor"
            />
          </motion.div>
        ) : (
          <Trophy
            size={rank === 2 ? 28 : 24}
            className={`${palette.text} opacity-60`}
          />
        )}
      </div>

      <div className="text-center mb-4 min-h-10 w-full px-1">
        <p
          className={`font-black tracking-widest truncate uppercase italic mb-0.5 ${
            isMain ? "text-[10px] text-white" : "text-[8px] text-slate-500"
          }`}
        >
          {data.name}
        </p>
        <p
          className={`font-black tracking-tighter ${
            isMain ? "text-xl text-yellow-400" : "text-base text-slate-300"
          }`}
        >
          {data.score.toLocaleString()}
        </p>
      </div>

      <motion.div
        initial={{ height: 0 }}
        animate={{ height: height }}
        transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
        className={`w-full max-w-22.5 relative rounded-t-4xl border-t-2 border-x ${palette.glow} bg-slate-900/60 flex flex-col items-center pt-4 overflow-hidden`}
      >
        <span className="text-4xl font-black italic opacity-10 text-white select-none">
          {rank}
        </span>
        <div
          className={`absolute bottom-0 w-full h-1/2 bg-linear-to-t ${palette.fade} to-transparent`}
        />
      </motion.div>
    </div>
  );
}

function EmptyState({ activeColor }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="text-center py-20 bg-slate-900/30 rounded-[3rem] border border-dashed border-white/10"
    >
      <Trophy size={50} className="mx-auto text-slate-800 mb-6" />
      <h3 className="text-slate-400 font-black uppercase tracking-[0.2em] text-xs">
        No Rankings Yet
      </h3>
      <p className="text-slate-600 text-[10px] mt-2">
        Win a game to see your name here!
      </p>
    </motion.div>
  );
}
