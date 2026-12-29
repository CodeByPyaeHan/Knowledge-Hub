import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Trophy, Crown, ChevronRight } from "lucide-react";

const getGlobalTopPlayers = () => {
  const games = [
    {
      key: "quiz",
      name: "Speed Quiz",
      color: "emerald",
      defaultSub: "general", // ပထမဆုံး category ကို အခြေခံရှာမယ်
    },
    {
      key: "picturescramble",
      name: "Scramble",
      color: "blue",
      defaultSub: "kid",
    },
    {
      key: "reaction",
      name: "Reaction",
      color: "orange",
      defaultSub: "",
    },
  ];

  return games.map((game) => {
    // Key ကို game_subcategory ပုံစံတည်ဆောက် (ဥပမာ: quiz_general)
    const storageKey = game.defaultSub
      ? `${game.key}_${game.defaultSub}`.toLowerCase()
      : game.key.toLowerCase();

    const scores = JSON.parse(localStorage.getItem(storageKey) || "[]");

    // Sort ပြီး အမြင့်ဆုံး Score ကိုယူ
    const top = scores.sort((a, b) => b.score - a.score)[0] || {
      name: "No Hero",
      score: 0,
    };

    return { ...game, topPlayer: top.name, topScore: top.score };
  });
};

export default function DynamicLeaderboardCard({ onLeaderboard }) {
  const [index, setIndex] = useState(0);
  const players = getGlobalTopPlayers();

  useEffect(() => {
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % players.length);
    }, 3000);
    return () => clearInterval(timer);
  }, [players.length]);

  const active = players[index];

  return (
    <motion.div
      onClick={onLeaderboard}
      whileHover={{ y: -5 }}
      className="relative w-full h-full cursor-pointer group"
    >
      {/* Dynamic Background Glow */}
      <div
        className={`absolute inset-0 bg-${active.color}-500/20 blur-2xl transition-colors duration-1000`}
      />

      <div className="relative flex h-full flex-col overflow-hidden bg-slate-900/60 backdrop-blur-2xl border border-white/10 p-4 xl:p-5 rounded-[2.5rem]">
        {/* Header */}
        <div className="flex justify-between items-center gap-2 mb-2 xl:mb-3 shrink-0">
          <div className="flex items-center gap-2.5 xl:gap-3 min-w-0">
            <div
              className={`p-2.5 xl:p-3 bg-${active.color}-500/10 rounded-2xl border border-${active.color}-500/20 transition-colors shrink-0`}
            >
              <Trophy className={`text-${active.color}-400`} size={20} />
            </div>
            <div className="min-w-0">
              <h3 className="text-base xl:text-lg text-white font-bold italic uppercase tracking-tighter leading-none">
                Leaderboard
              </h3>
              <p className="text-[8px] xl:text-[9px] font-bold text-slate-500 uppercase tracking-widest mt-1 italic">
                World Rankings
              </p>
            </div>
          </div>
          <ChevronRight
            size={18}
            className="shrink-0 text-slate-600 group-hover:text-white transition-all group-hover:translate-x-1"
          />
        </div>

        {/* Animated Champion Info */}
        <div className="relative flex min-h-0 flex-1 items-center">
          <div className="relative h-24 w-full xl:h-28">
            <AnimatePresence mode="wait">
              <motion.div
                key={`${active.key}-${active.topPlayer}`}
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: -20, opacity: 0 }}
                transition={{ duration: 0.5 }}
                className="absolute inset-0 flex items-center justify-between gap-2 bg-white/3 border border-white/5 rounded-3xl px-3 xl:px-4 py-2"
              >
                <div className="flex items-center gap-2.5 xl:gap-3 min-w-0">
                  <div className="relative shrink-0">
                    <Crown
                      className="absolute -top-3 -left-1 text-yellow-500 -rotate-12"
                      size={14}
                      fill="currentColor"
                    />
                    <div
                      className={`w-8 h-8 xl:w-10 xl:h-10 rounded-full bg-${active.color}-500/20 flex items-center justify-center font-black text-[8px] xl:text-[10px] text-${active.color}-400 border border-${active.color}-500/30`}
                    >
                      TOP
                    </div>
                  </div>
                  <div className="min-w-0">
                    <p
                      className={`text-[8px] xl:text-[10px] font-black text-${active.color}-500 uppercase tracking-tighter truncate max-w-24`}
                    >
                      {active.name}{" "}
                      {active.defaultSub && `(${active.defaultSub})`}
                    </p>
                    <p className="font-black text-white text-xs xl:text-sm tracking-tight truncate max-w-20 xl:max-w-24">
                      {active.topPlayer}
                    </p>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <p className="text-[9px] xl:text-[10px] font-bold text-slate-500 uppercase">
                    Score
                  </p>
                  <p className="font-mono font-black text-white text-sm xl:text-lg leading-none">
                    {active.topScore.toLocaleString()}
                  </p>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>

        {/* Indicators */}
        <div className="flex justify-center gap-1.5 mt-4 xl:mt-5 shrink-0">
          {players.map((_, i) => (
            <div
              key={i}
              className={`h-1 rounded-full transition-all duration-500 ${
                i === index
                  ? `w-6 bg-${active.color}-500`
                  : "w-1.5 bg-slate-700"
              }`}
            />
          ))}
        </div>
      </div>
    </motion.div>
  );
}
