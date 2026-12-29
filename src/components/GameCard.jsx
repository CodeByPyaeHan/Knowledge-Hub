import { motion } from "framer-motion";

export default function GameCard({ game, onClick, index }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1 }}
      onClick={onClick}
      className={`group cursor-pointer relative p-8 bg-slate-900/50 backdrop-blur-xl border border-slate-800 rounded-[2.5rem] transition-all duration-300 hover:-translate-y-2 hover:border-slate-600 shadow-2xl ${game.color}`}
    >
      <div className="mb-6 inline-block p-4 bg-slate-800 rounded-2xl group-hover:scale-110 transition-transform duration-300">
        {game.icon}
      </div>
      <h2 className="text-2xl font-bold text-white mb-2">{game.title}</h2>
      <p className="text-slate-500 text-sm">{game.desc}</p>
    </motion.div>
  );
}
