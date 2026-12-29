import { motion } from "framer-motion";
import { Play, Gamepad2, Sparkles, Trophy, GraduationCap } from "lucide-react";
import backgroundVideo from "../assets/images/animate_bg.mp4";
import logo from "../assets/icons/ucsmgy_logo.png";

export default function Home({ onStart }) {
  return (
    <div className="relative min-h-screen flex flex-col items-center justify-center overflow-hidden font-sans bg-black">
      {/* ၁။ Video Background */}
      <motion.div
        initial={{ scale: 1.1 }}
        animate={{ scale: 1 }}
        transition={{ duration: 10, repeat: Infinity, repeatType: "reverse" }}
        className="absolute inset-0 w-full h-full opacity-60"
      >
        <video
          autoPlay
          loop
          muted
          playsInline
          className="w-full h-full object-cover"
        >
          <source src={backgroundVideo} type="video/mp4" />
        </video>
      </motion.div>

      {/* Modern Gradient Overlay */}
      <div className="absolute inset-0 bg-linear-to-b from-black/40 via-slate-900/40 to-black"></div>

      {/* ၂။ UCSMGY Logo (ဘယ်ဘက်အပေါ်ထောင့်) */}
      <motion.div
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        className="absolute top-8 left-8 z-20 flex items-center gap-4"
      >
        <img
          src={logo}
          alt="UCSMGY Logo"
          className="w-12 h-12 md:w-16 md:h-16 drop-shadow-[0_0_15px_rgba(255,255,255,0.3)]"
        />
        <div className="hidden md:block">
          <h4 className="text-white font-black text-sm tracking-tighter">
            UCSMGY
          </h4>
          <p className="text-blue-400 text-[10px] font-bold uppercase tracking-widest">
            University of Computer Studies , Magway
          </p>
        </div>
      </motion.div>

      {/* ၃။ Main Content Area */}
      <div className="relative z-10 flex flex-col items-center px-6 text-center max-w-4xl">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-3 px-6 py-2 rounded-full bg-blue-500/10 backdrop-blur-xl border border-blue-500/30 mb-8"
        >
          <GraduationCap size={18} className="text-blue-400" />
          <span className="text-sm md:text-base font-bold text-blue-100 tracking-wide py-font">
            လူငယ်တီထွင်ဆန်းသစ်မှုပြပွဲ
          </span>
        </motion.div>

        {/* Title */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8 }}
        >
          <h1 className="text-6xl md:text-8xl font-black text-white leading-tight tracking-tighter mb-4">
            MINI GAME <br />
            <span className="bg-linear-to-r from-blue-400 via-purple-400 to-pink-500 bg-clip-text text-transparent drop-shadow-[0_0_30px_rgba(168,85,247,0.4)]">
              ARCADE
            </span>
          </h1>

          {/* မြန်မာစာသား ဖိတ်ခေါ်ချက် */}
          <p className="text-slate-200 text-lg md:text-xl font-medium leading-relaxed max-w-2xl mx-auto py-font opacity-90">
            ကွန်ပျူတာတက္ကသိုလ်(မကွေး) မိသားစုမှ ဖန်တီးထားသော{" "}
            <br className="hidden md:block" />
            ဂိမ်းများအား ပျော်ရွှင်စွာ ဆော့ကစားရန် ဖိတ်ခေါ်အပ်ပါသည်။
          </p>
        </motion.div>

        {/* Action Button */}
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="mt-12"
        >
          <button
            onClick={onStart}
            className="group relative flex items-center gap-4 px-12 py-6 bg-white text-black text-2xl font-black rounded-4xl shadow-[0_20px_50px_rgba(59,130,246,0.3)] hover:shadow-[0_20px_60px_rgba(59,130,246,0.5)] transition-all active:scale-95 overflow-hidden"
          >
            <div className="absolute inset-0 bg-linear-to-r from-blue-600 to-purple-600 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
            <span className="relative z-10 group-hover:text-white transition-colors duration-300 uppercase tracking-widest">
              စတင်ကစားမည်
            </span>
            <Play
              className="relative z-10 group-hover:text-white group-hover:translate-x-2 transition-all duration-300"
              fill="currentColor"
              size={28}
            />
          </button>
        </motion.div>

        {/* Bottom Footer Info */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1 }}
          className="mt-16 flex items-center gap-8 bg-white/5 px-8 py-4 rounded-3xl border border-white/5"
        >
          <div className="flex flex-col items-center">
            <Gamepad2 className="text-blue-400 mb-1" />
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-[0.2em]">
              Multi-Mode
            </span>
          </div>
          <div className="w-px h-8 bg-white/10"></div>
          <div className="flex flex-col items-center">
            <Trophy className="text-purple-400 mb-1" />
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-[0.2em]">
              High Scores
            </span>
          </div>
          <div className="w-px h-8 bg-white/10"></div>
          <div className="flex flex-col items-center font-bold">
            <span className="text-blue-400 text-sm">၂၀၂၆</span>
            <span className="text-[10px] text-slate-400 uppercase tracking-[0.2em]">
              Edition
            </span>
          </div>
        </motion.div>
      </div>

      {/* Custom မြန်မာစာ Font (Optional) */}
      <style>
        {`
          @import url('https://fonts.googleapis.com/css2?family=Pyidaungsu:wght@400;700&display=swap');
          .py-font {
            font-family: 'Pyidaungsu', sans-serif;
            line-height: 1.8;
          }
        `}
      </style>
    </div>
  );
}
