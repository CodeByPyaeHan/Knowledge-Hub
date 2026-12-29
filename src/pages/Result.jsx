// import React, { useEffect } from "react";
// import { motion } from "framer-motion";
// import { Trophy, RotateCcw } from "lucide-react";

// export default function Result({
//   score = 0,
//   ageGroup = "kids",
//   gameName = "Mini Game",
//   onReset,
//   autoResetTime = 5, // seconds
// }) {
//   // Auto reset after X seconds

//   console.log("Result Component Mounted with score:", score); // Debug log
//   console.log("Age Group:", ageGroup); // Debug log
//   console.log("Auto reset in:", autoResetTime, "seconds"); // Debug log
//   useEffect(() => {
//     const timer = setTimeout(() => {
//       onReset();
//     }, autoResetTime * 1000);

//     return () => clearTimeout(timer);
//   }, [onReset, autoResetTime]);

//   // Simple performance logic
//   const getMessage = () => {
//     if (score >= 80) return "Excellent!";
//     if (score >= 50) return "Great Job!";
//     if (score >= 30) return "Nice Try!";
//     return "Keep Practicing!";
//   };

//   return (
//     <div className="min-h-screen bg-linear-to-br from-slate-950 via-slate-900 to-slate-800 flex items-center justify-center p-6">
//       <motion.div
//         initial={{ scale: 0.8, opacity: 0 }}
//         animate={{ scale: 1, opacity: 1 }}
//         className="bg-slate-900/70 backdrop-blur-xl border border-slate-800 rounded-[3rem] p-12 max-w-lg w-full text-center shadow-2xl"
//       >
//         {/* Trophy Icon */}
//         <motion.div
//           initial={{ y: -20, opacity: 0 }}
//           animate={{ y: 0, opacity: 1 }}
//           transition={{ delay: 0.2 }}
//           className="flex justify-center mb-6"
//         >
//           <div className="p-6 rounded-full bg-amber-400/20">
//             <Trophy size={56} className="text-amber-400" />
//           </div>
//         </motion.div>

//         {/* Result Text */}
//         <h1 className="text-4xl font-black text-white mb-2">{getMessage()}</h1>

//         <p className="text-slate-400 mb-6">
//           {gameName} · {ageGroup.toUpperCase()}
//         </p>

//         {/* Score */}
//         <div className="mb-8">
//           <p className="text-slate-400 uppercase tracking-widest text-sm">
//             Your Score
//           </p>
//           <p className="text-7xl font-extrabold text-emerald-400">{score}</p>
//         </div>

//         {/* Manual Reset (optional) */}
//         <button
//           onClick={onReset}
//           className="inline-flex items-center gap-2 px-8 py-3 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-full transition"
//         >
//           <RotateCcw size={18} />
//           Play Again
//         </button>

//         {/* Auto Reset Notice */}
//         <p className="mt-6 text-xs text-slate-500">
//           Auto reset in {autoResetTime} seconds
//         </p>
//       </motion.div>
//     </div>
//   );
// }
import React from "react";
import { motion } from "framer-motion";
import {
  Trophy,
  RotateCcw,
  Lightbulb,
  Star,
  Timer,
  MousePointer2,
  Home,
} from "lucide-react";

export default function Result({ onReset, onHome }) {
  // Demo Data (တကယ်သုံးတဲ့အခါ Props ကနေ လက်ခံနိုင်ပါတယ်)
  const result = {
    gameId: "puzzle-001",
    gameName: "Picture Scramble",
    type: "TIME_BASED",
    primary: { label: "Time Taken", value: "45s" },
    secondary: [{ label: "Total Moves", value: 30 }],
    rating: 4,
    fact: "The human brain can recognize images seen for as little as 13 milliseconds.",
  };

  return (
    <div className="min-h-screen relative flex items-center justify-center bg-[#020617] p-6 overflow-hidden text-white font-sans">
      {/* Background Decorative Glows */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-125 h-125 bg-blue-600/20 rounded-full blur-[120px] z-0" />
      <div className="absolute bottom-0 right-0 w-75 h-75 bg-purple-600/10 rounded-full blur-[100px] z-0" />

      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="relative z-10 w-full max-w-lg bg-slate-900/60 backdrop-blur-2xl border border-white/10 p-8 md:p-12 rounded-[3rem] shadow-2xl text-center"
      >
        {/* Victory Icon */}
        <motion.div
          initial={{ y: -20 }}
          animate={{ y: 0 }}
          transition={{ repeat: Infinity, duration: 2, repeatType: "reverse" }}
          className="inline-flex items-center justify-center w-24 h-24 bg-linear-to-tr from-yellow-400 to-orange-500 rounded-3xl shadow-[0_0_40px_rgba(234,179,8,0.3)] mb-6"
        >
          <Trophy size={48} className="text-white" strokeWidth={2.5} />
        </motion.div>

        <h1 className="text-4xl md:text-5xl font-black italic tracking-tighter mb-2 bg-linear-to-b from-white to-slate-400 bg-clip-text text-transparent uppercase">
          {result.gameName}
        </h1>
        <p className="text-blue-400 font-bold tracking-[0.3em] text-xs uppercase mb-8">
          Mission Accomplished
        </p>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-4 mb-8">
          {/* Primary Stat */}
          <div className="bg-white/5 border border-white/10 p-5 rounded-4xl">
            <Timer
              size={20}
              className="mx-auto mb-2 text-blue-400 opacity-70"
            />
            <div className="text-3xl font-black mb-1">
              {result.primary.value}
            </div>
            <p className="text-[10px] uppercase tracking-widest text-slate-500 font-bold">
              {result.primary.label}
            </p>
          </div>

          {/* Secondary Stats */}
          {result.secondary.map((item, i) => (
            <div
              key={i}
              className="bg-white/5 border border-white/10 p-5 rounded-4xl"
            >
              <MousePointer2
                size={20}
                className="mx-auto mb-2 text-purple-400 opacity-70"
              />
              <div className="text-3xl font-black mb-1">{item.value}</div>
              <p className="text-[10px] uppercase tracking-widest text-slate-500 font-bold">
                {item.label}
              </p>
            </div>
          ))}
        </div>

        {/* Rating Stars */}
        <div className="flex justify-center gap-2 mb-8 bg-black/20 py-3 rounded-full border border-white/5 max-w-50 mx-auto">
          {[...Array(5)].map((_, i) => (
            <Star
              key={i}
              size={20}
              fill={i < result.rating ? "#eab308" : "transparent"}
              className={
                i < result.rating ? "text-yellow-500" : "text-slate-700"
              }
            />
          ))}
        </div>

        {/* Knowledge Fact Card */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="relative group bg-linear-to-br from-blue-600/10 to-transparent border border-blue-500/20 p-6 rounded-4xl text-left mb-10 overflow-hidden"
        >
          <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:rotate-12 transition-transform">
            <Lightbulb size={60} />
          </div>
          <div className="flex items-center gap-2 mb-2">
            <Lightbulb size={16} className="text-blue-400" />
            <span className="text-[10px] font-black uppercase tracking-widest text-blue-400">
              Knowledge Unlocked
            </span>
          </div>
          <p className="text-sm md:text-base text-slate-300 italic leading-relaxed relative z-10">
            "{result.fact}"
          </p>
        </motion.div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-4">
          <button
            onClick={onReset}
            className="flex-1 flex items-center justify-center gap-3 py-5 bg-white text-black rounded-2xl font-black uppercase tracking-widest hover:bg-blue-400 hover:text-white transition-all active:scale-95 shadow-xl"
          >
            <RotateCcw size={20} /> Play Again
          </button>

          <button
            onClick={onHome}
            className="px-8 py-5 bg-slate-800 hover:bg-slate-700 text-white rounded-2xl font-black transition-all active:scale-95"
          >
            <Home size={20} />
          </button>
        </div>
      </motion.div>
    </div>
  );
}
