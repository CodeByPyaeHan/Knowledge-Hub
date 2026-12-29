import React from "react";
import { motion } from "framer-motion";
import { Baby, GraduationCap, ArrowLeft } from "lucide-react";

export default function AgeSelect({ onSelectAge, onBack }) {
  const ages = [
    {
      key: "kids",
      title: "Easy",
      icon: <Baby size={48} className="text-pink-400" />,
      desc: "Simple & fun challenges",
      glow: "hover:shadow-pink-500/40",
    },
    {
      key: "junior",
      title: "Hards",
      icon: <GraduationCap size={48} className="text-blue-400" />,
      desc: "More thinking required",
      glow: "hover:shadow-blue-500/40",
    },
  ];

  return (
    <div className="min-h-screen bg-[#020617] flex flex-col items-center justify-center p-6 overflow-hidden">
      {/* Title */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center mb-12"
      >
        <h1 className="text-5xl font-black text-white tracking-tight mb-2">
          SELECT <span className="text-emerald-400">AGE GROUP</span>
        </h1>
        <p className="text-slate-400">Choose the right level to begin</p>
      </motion.div>

      {/* Age Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 w-full max-w-3xl">
        {ages.map((age, index) => (
          <motion.div
            key={age.key}
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.15 }}
            onClick={() => onSelectAge(age.key)}
            className={`cursor-pointer bg-slate-900/60 backdrop-blur-xl border border-slate-800 rounded-[2.5rem] p-10 text-center shadow-2xl hover:-translate-y-2 transition-all duration-300 ${age.glow}`}
          >
            <div className="mb-6 inline-flex p-5 bg-slate-800 rounded-2xl">
              {age.icon}
            </div>
            <h2 className="text-3xl font-bold text-white mb-1">{age.title}</h2>
            <p className="text-slate-500 text-sm">{age.desc}</p>
          </motion.div>
        ))}
      </div>

      {/* Back Button */}
      <button
        onClick={onBack}
        className="mt-16 flex items-center gap-2 text-slate-500 hover:text-white transition font-bold uppercase tracking-widest text-xs"
      >
        <ArrowLeft size={16} /> Back to Game Menu
      </button>
    </div>
  );
}
