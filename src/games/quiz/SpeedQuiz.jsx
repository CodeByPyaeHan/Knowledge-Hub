import React, { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  Timer,
  Trophy,
  CheckCircle2,
  Info,
  Rocket,
  BookOpen,
} from "lucide-react";
import {
  getQuizCategory,
  isPlayableQuizCategory,
} from "../../data/quizBank";
import {
  MAGWAY_QUIZ_CATEGORY_ID,
  QUIZ_PHASES,
} from "../../data/magwayMeta";
import TouchNameEntry from "../../components/magway/TouchNameEntry";
import { playSound, stopSound } from "../../utils/sound";
import { vibrate } from "../../utils/haptics";
import {
  qualifiesForTop10,
  readTop10,
  saveTop10,
} from "../../utils/top10";
import { createGuestName } from "../../utils/magway";
import { quizImages } from "../../data/images";
import unionImage from "../../assets/icons/panglong.png";

const CATEGORIES = [
  {
    id: "union_day_quiz",
    name: "ပင်လုံ အထွေထွေဗဟုသုတ",
    icon: unionImage,
    color: "from-emerald-400 to-teal-500",
    glow: "text-emerald-400",
    iconType: "image",
  },
  {
    id: "general",
    name: "အထွေထွေဗဟုသုတ",
    icon: "🌍",
    color: "from-emerald-400 to-teal-500",
    glow: "text-emerald-400",
    iconType: "emoji",
  },
  {
    id: "math",
    name: "သင်္ချာဉာဏ်စမ်း",
    icon: "🔢",
    color: "from-blue-400 to-indigo-500",
    glow: "text-blue-400",
    iconType: "emoji",
  },
  {
    id: "science",
    name: "သိပ္ပံနှင့် နည်းပညာ",
    icon: "🧪",
    color: "from-purple-400 to-pink-500",
    glow: "text-purple-400",
    iconType: "emoji",
  },
  {
    id: "sports_health_quiz",
    name: "အားကစားနှင့် ကျန်းမာရေး",
    icon: "⚽",
    color: "from-green-400 to-emerald-500",
    glow: "text-green-400",
    iconType: "emoji",
  },
  {
    id: MAGWAY_QUIZ_CATEGORY_ID,
    name: "မကွေးတိုင်း ထင်ရှားပုဂ္ဂိုလ်များ",
    icon: "👑",
    color: "from-amber-400 to-yellow-600",
    glow: "text-amber-300",
    iconType: "emoji",
  },
];

const PHASES = [
  {
    name: "Warm-up 🐣",
    range: [0, 4],
    time: 8,
    points: 100,
    color: "bg-emerald-400",
    glow: "text-emerald-400",
  },
  {
    name: "Pressure 🔥",
    range: [5, 9],
    time: 10,
    points: 200,
    color: "bg-orange-400",
    glow: "text-orange-400",
  },
  {
    name: "Insane 👾",
    range: [10, 14],
    time: 15,
    points: 400,
    color: "bg-rose-500",
    glow: "text-rose-400",
  },
];

const shuffleArray = (arr) => {
  const array = [...arr];
  for (let i = array.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
};

const pickRandom = (arr, count) => shuffleArray(arr).slice(0, count);

export default function SpeedQuiz({ onBack }) {
  const [gameState, setGameState] = useState("selection");
  const [category, setCategory] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(0);
  const [selectedAns, setSelectedAns] = useState(null);
  const [playerName, setPlayerName] = useState(() => createGuestName());
  const [isTop10, setIsTop10] = useState(false);
  const [combo, setCombo] = useState(0);
  const [showCombo, setShowCombo] = useState(false);
  const [count, setCount] = useState(3);
  const [correctCount, setCorrectCount] = useState(0);

  // Refs hold the latest score/correct count so the final-question timeout
  // cannot read stale values from the previous render when finishing.
  const scoreRef = useRef(0);
  const correctCountRef = useRef(0);
  const savedRef = useRef(false);

  const getCurrentPhase = useCallback((index) => {
    return (
      PHASES.find((p) => index >= p.range[0] && index <= p.range[1]) ||
      PHASES[0]
    );
  }, []);

  const currentPhase = getCurrentPhase(currentIndex);

  useEffect(
    () => () => {
      stopSound("quizbgmusic");
    },
    [],
  );

  const startQuiz = (catId) => {
    const data = getQuizCategory(catId);

    if (!isPlayableQuizCategory(data)) {
      console.error("Not enough valid questions in one phase:", catId);
      return;
    }

    playSound("quizbgmusic");
    const combined = [
      ...pickRandom(data[QUIZ_PHASES[0]], 5),
      ...pickRandom(data[QUIZ_PHASES[1]], 5),
      ...pickRandom(data[QUIZ_PHASES[2]], 5),
    ];

    setQuestions(combined);
    setCategory(catId);
    setCount(3);
    setPlayerName(createGuestName());
    setCorrectCount(0);
    correctCountRef.current = 0;
    setScore(0);
    scoreRef.current = 0;
    savedRef.current = false;
    setCombo(0);
    setSelectedAns(null);
    setGameState("countdown");
  };

  useEffect(() => {
    let timer;
    if (gameState === "countdown") {
      if (count > 0) {
        playSound("tick");
        timer = setTimeout(() => {
          setCount((prev) => prev - 1);
        }, 1000);
      } else {
        playSound("go");
        timer = setTimeout(() => {
          setGameState("playing");
          setCurrentIndex(0);
          setScore(0);
          scoreRef.current = 0;
          setCorrectCount(0);
          correctCountRef.current = 0;
          setCombo(0);
          setTimeLeft(PHASES[0].time);
        }, 800);
      }
    }
    return () => clearTimeout(timer);
  }, [count, gameState]);

  // --- 2. GAME TIMER ---
  useEffect(() => {
    let timer;
    if (gameState === "playing" && timeLeft > 0) {
      timer = setInterval(() => setTimeLeft((prev) => prev - 1), 1000);
    } else if (timeLeft === 0 && gameState === "playing") {
      handleAnswer(null);
    }
    return () => clearInterval(timer);
  }, [timeLeft, gameState]);

  const handleAnswer = (option) => {
    if (selectedAns || gameState !== "playing") return;
    setSelectedAns(option);
    const isCorrect = option === questions[currentIndex].answer;

    if (isCorrect) {
      const nextCorrectCount = correctCountRef.current + 1;
      correctCountRef.current = nextCorrectCount;
      setCorrectCount(nextCorrectCount);

      const newCombo = combo + 1;
      setCombo(newCombo);
      const mult =
        newCombo >= 10 ? 2.5 : newCombo >= 5 ? 2 : newCombo >= 3 ? 1.5 : 1;
      const nextScore =
        scoreRef.current + Math.round(currentPhase.points * mult);
      scoreRef.current = nextScore;
      setScore(nextScore);

      if (newCombo >= 3) {
        setShowCombo(true);
        setTimeout(() => setShowCombo(false), 800);
      }
      playSound("correct");
      vibrate(20);
      setTimeout(() => checkNextStep(), 1000);
    } else {
      setCombo(0);
      playSound("wrong");
      vibrate([50, 50]);
      setTimeout(() => setGameState("fact"), 600);
    }
  };

  const checkNextStep = () => {
    setSelectedAns(null);
    const nextIdx = currentIndex + 1;
    if (nextIdx > 14) {
      finishGame();
      return;
    }

    if (nextIdx === 5 || nextIdx === 10) {
      setGameState("phaseUp");
      playSound("levelUp");
      setTimeout(() => {
        setCurrentIndex(nextIdx);
        setTimeLeft(getCurrentPhase(nextIdx).time);
        setGameState("playing");
      }, 1500);
    } else {
      setCurrentIndex(nextIdx);
      setTimeLeft(getCurrentPhase(nextIdx).time);
      setGameState("playing");
    }
  };

  const finishGame = () => {
    const finalScore = scoreRef.current;
    const finalCorrect = correctCountRef.current;
    const storageKey = `quiz_${category}`;
    const leaderboard = readTop10(storageKey);
    const topScore = qualifiesForTop10(leaderboard, {
      score: finalScore,
      date: new Date().toISOString(),
    });

    setIsTop10(topScore);
    setGameState("result");

    if (finalCorrect >= 13) {
      playSound("yay");
    } else if (finalCorrect >= 7) {
      playSound("levelUp");
    }
  };

  const saveScore = () => {
    const name = playerName.trim();
    if (!name || savedRef.current) return;

    savedRef.current = true;
    stopSound("quizbgmusic");
    saveTop10(`quiz_${category}`, {
      name,
      score: scoreRef.current,
      date: new Date().toISOString(),
    });
    onBack();
  };

  return (
    <div className="min-h-screen bg-[#020617] text-white p-6 flex flex-col items-center overflow-x-hidden">
      {/* HEADER: Only show when playing */}
      {gameState === "playing" && (
        <div className="w-full max-w-md">
          {/* Back Button */}
          <header className="flex justify-between items-center mb-10">
            <button
              onClick={() => {
                stopSound("quizbgmusic");
                onBack();
              }}
              className="p-3 bg-white/5 rounded-2xl border border-white/10"
            >
              <ArrowLeft />
            </button>
            <h1 className="text-2xl font-black italic text-blue-500 uppercase">
              Speed Quiz
            </h1>
          </header>
          <div className="flex justify-between items-end mt-4 mb-6">
            <div>
              <span
                className={`text-[10px] font-black uppercase tracking-widest ${currentPhase.glow} block`}
              >
                {currentPhase.name}
              </span>
              <div className="text-3xl font-black italic">★ {score}</div>
            </div>
            <div className="bg-white/5 backdrop-blur-md p-3 px-5 rounded-2xl border border-white/10 flex items-center gap-2">
              <Timer size={18} />
              <span className="text-xl font-bold font-mono">{timeLeft}s</span>
            </div>
          </div>
          <div className="flex gap-1 mb-8">
            {[...Array(15)].map((_, i) => (
              <div
                key={i}
                className={`h-2 flex-1 rounded-full transition-all duration-500 ${
                  i <= currentIndex ? currentPhase.color : "bg-white/5"
                }`}
              />
            ))}
          </div>
        </div>
      )}

      <AnimatePresence mode="wait">
        {/* PHASE 1: SELECTION */}
        {gameState === "selection" && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="w-full max-w-md pt-4 pb-6"
          >
            <header className="flex justify-between items-center mb-6">
              <button
                type="button"
                onClick={onBack}
                className="inline-flex size-12 items-center justify-center bg-white/5 rounded-2xl border border-white/10 transition-all active:scale-95"
                aria-label="နောက်သို့"
              >
                <ArrowLeft />
              </button>
              <h1 className="text-2xl font-black italic text-blue-500 uppercase">
                Speed Quiz
              </h1>
            </header>
            <div className="space-y-3">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => startQuiz(cat.id)}
                  className="w-full min-h-19 p-4 md:p-5 bg-white/5 border border-white/10 rounded-[2rem] flex items-center gap-4 text-left group hover:bg-white/10 active:scale-[0.99] transition-all"
                >
                  <div
                    className={`size-12 rounded-2xl bg-linear-to-br ${cat.color} flex items-center justify-center text-2xl shadow-lg shrink-0 overflow-hidden`}
                  >
                    {cat.iconType === "image" ? (
                      <img
                        src={cat.icon}
                        alt=""
                        className="w-9 h-9 object-contain group-hover:scale-110 transition-transform"
                      />
                    ) : (
                      <span
                        aria-hidden="true"
                        className="group-hover:scale-110 transition-transform"
                      >
                        {cat.icon}
                      </span>
                    )}
                  </div>

                  <h3 className="min-w-0 font-black uppercase italic text-base md:text-lg leading-snug tracking-tight">
                    {cat.name}
                  </h3>
                </button>
              ))}
            </div>
          </motion.div>
        )}

        {/* PHASE 2: COUNTDOWN */}
        {gameState === "countdown" && (
          <motion.div
            key="countdown"
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 2, opacity: 0 }}
            className="flex-1 flex items-center justify-center"
          >
            <motion.h1
              key={count}
              initial={{ scale: 0.5 }}
              animate={{ scale: 1 }}
              className="text-9xl font-black italic drop-shadow-2xl"
            >
              {count === 0 ? "GO!" : count}
            </motion.h1>
          </motion.div>
        )}

        {/* PHASE 3: PLAYING */}
        {gameState === "playing" && (
          <motion.div
            key={currentIndex}
            initial={{ x: 50, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: -50, opacity: 0 }}
            className="w-full max-w-md flex-1"
          >
            <div className="bg-white/5 backdrop-blur-xl p-8 rounded-[2.5rem] border border-white/10 mb-6 relative">
              {showCombo && (
                <div className="absolute -top-4 right-4 bg-orange-500 px-3 py-1 rounded-xl font-black text-xs uppercase">
                  +{combo} Combo! 🔥
                </div>
              )}

              {/* Image Section  */}
              {questions[currentIndex]?.image && (
                <div className="w-full h-48 mb-4 overflow-hidden rounded-2xl border border-white/10 bg-black/20">
                  <img
                    src={quizImages[questions[currentIndex].image]}
                    className="w-full h-full object-contain"
                    alt="quiz"
                  />
                </div>
              )}
              <h2 className="text-xl font-black text-center leading-snug">
                {questions[currentIndex]?.question}
              </h2>
            </div>
            <div className="space-y-3">
              {questions[currentIndex]?.options.map((opt, i) => (
                <button
                  key={i}
                  disabled={selectedAns !== null}
                  onClick={() => handleAnswer(opt)}
                  className={`w-full p-5 rounded-4xl font-black border-b-4 transition-all text-left ${
                    selectedAns
                      ? opt === questions[currentIndex].answer
                        ? "bg-emerald-500 border-emerald-700"
                        : opt === selectedAns
                          ? "bg-rose-500 border-rose-700"
                          : "bg-white/5 opacity-20"
                      : "bg-white/10 border-white/5 hover:bg-white/20 active:translate-y-1"
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </motion.div>
        )}

        {/* PHASE 4: PHASE UP TRANSITION */}
        {gameState === "phaseUp" && (
          <motion.div
            key="phaseUp"
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 1.2, opacity: 0 }}
            className="flex-1 flex flex-col items-center justify-center"
          >
            <Rocket
              size={100}
              className={`${
                PHASES.find((p) => currentIndex + 1 >= p.range[0])?.glow
              } mb-4`}
            />
            <h2 className="text-5xl font-black italic text-slate-900">
              PHASE UP!
            </h2>
            <p className="text-xl font-bold text-slate-500 uppercase tracking-widest mt-2">
              Getting Harder...
            </p>
          </motion.div>
        )}

        {/* PHASE 5: FACT (WHEN WRONG) */}
        {gameState === "fact" && (
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="w-full max-w-md bg-white p-6 md:p-10 mt-20 md:mt-28 rounded-[3rem] md:rounded-[4rem] shadow-2xl text-center border-b-10 border-blue-50 mx-auto"
          >
            {/* Icon Section */}
            <div className="w-16 h-16 md:w-20 md:h-20 bg-blue-50 rounded-full flex items-center justify-center mx-auto mb-4 shadow-inner">
              <Info size={30} className="text-blue-500 md:w-10 md:h-10" />
            </div>

            <h3 className="text-xl md:text-2xl font-black mb-2 uppercase italic text-rose-500 leading-none">
              Oops!
            </h3>

            {/* Image Section - Responsive & Handled for null paths */}
            {questions[currentIndex]?.fact_image && (
              <div className="relative w-full aspect-video mb-4 overflow-hidden rounded-2xl border-4 border-blue-50 shadow-md bg-slate-900">
                <img
                  src={quizImages[questions[currentIndex].fact_image]}
                  className="absolute inset-0 w-full h-full object-cover blur-lg opacity-30"
                  aria-hidden="true"
                />

                <img
                  src={quizImages[questions[currentIndex].fact_image]}
                  alt={
                    "Fact Illustration " + questions[currentIndex].fact_image
                  }
                  className="relative w-full h-full object-contain z-10"
                  onError={(e) =>
                    (e.target.parentElement.style.display = "none")
                  }
                />
              </div>
            )}

            <p className="text-slate-500 font-black text-[10px] md:text-[12px] mb-2 uppercase tracking-[0.2em]">
              Answer:{" "}
              <span className="text-emerald-500 text-base md:text-lg leading-none block md:inline">
                {questions[currentIndex]?.answer}
              </span>
            </p>

            <div className="max-h-32 overflow-y-auto mb-6 px-2">
              <p className="text-slate-600 font-bold italic text-sm md:text-base leading-relaxed">
                "{questions[currentIndex]?.fact}"
              </p>
            </div>

            <button
              onClick={() => checkNextStep()}
              className="w-full py-4 md:py-5 bg-blue-600 border-b-8 border-blue-800 text-white rounded-3xl md:rounded-4xl font-black text-lg md:text-xl shadow-lg active:border-b-0 active:translate-y-1 transition-all"
            >
              CONTINUE 🚀
            </button>
          </motion.div>
        )}

        {/* PHASE 6: FINAL RESULT & FULL REVIEW */}
        {gameState === "result" && (
          <div className="w-full max-w-md flex flex-col items-center  overflow-y-auto no-scrollbar pt-6 pb-24 h-full">
            <motion.div
              initial={{ y: 20 }}
              animate={{ y: 0 }}
              className="bg-white p-8 rounded-[3rem] shadow-2xl w-full text-center mb-10 text-slate-800"
            >
              <Trophy size={60} className="text-yellow-500 mx-auto mb-4" />
              <h2 className="font-black text-2xl italic uppercase mb-2">
                Quiz Finished!
              </h2>

              <div className="text-6xl font-black text-blue-600 mb-6 font-mono">
                {score.toLocaleString()}
              </div>
              <p className="text-slate-500 font-black uppercase text-sm mb-6">
                Correct:{" "}
                <span className="text-emerald-500">{correctCount}</span> / 15
              </p>

              {isTop10 ? (
                <div className="space-y-4">
                  <TouchNameEntry
                    value={playerName}
                    onChange={setPlayerName}
                    className="text-left"
                  />
                  {!playerName.trim() ? (
                    <p className="text-xs font-bold text-rose-500">
                      အမည်တစ်ခု ရွေးပေးပါ သို့မဟုတ် ရိုက်ထည့်ပါ။
                    </p>
                  ) : null}
                  <button
                    type="button"
                    onClick={saveScore}
                    disabled={!playerName.trim()}
                    className="w-full min-h-14 py-4 bg-emerald-500 text-white rounded-2xl font-black shadow-lg transition-all active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    SAVE RECORD 🏆
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => {
                    stopSound("quizbgmusic"); // နောက်ခံအသံကို ရပ်မယ်
                    onBack(); // Hub ကို ပြန်သွားမယ်
                  }}
                  className="w-full py-4 bg-blue-600 text-white rounded-2xl font-black"
                >
                  BACK TO HOME 🔄
                </button>
              )}
            </motion.div>

            {/* FULL REVIEW SECTION */}
            <div className="w-full space-y-6 px-1">
              <div className="flex items-center gap-3 px-4">
                <div className="h-px flex-1 bg-white/10"></div>
                <h3 className="text-[10px] font-black text-blue-400 uppercase tracking-[0.3em] flex items-center gap-2">
                  <BookOpen size={14} /> Review & Facts
                </h3>
                <div className="h-px flex-1 bg-white/10"></div>
              </div>

              {questions.map((q, idx) => (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0 }}
                  whileInView={{ opacity: 1 }}
                  viewport={{ once: true }}
                  className="bg-white/5 backdrop-blur-md p-6 rounded-[2.5rem] border border-white/10"
                >
                  <span className="text-[10px] font-black text-slate-500 uppercase mb-2 block">
                    Question {idx + 1}
                  </span>
                  <p className="text-[15px] font-bold mb-4 leading-snug text-white">
                    {q.question}
                  </p>

                  <div className="space-y-3">
                    {/* Answer Box */}
                    <div className="flex items-center gap-3 bg-emerald-500/10 p-4 rounded-2xl border border-emerald-500/20">
                      <CheckCircle2
                        size={18}
                        className="text-emerald-400 shrink-0"
                      />
                      <div>
                        <p className="text-[10px] font-black text-emerald-500/60 uppercase tracking-tighter leading-none mb-1">
                          Correct Answer
                        </p>
                        <p className="text-sm font-black text-emerald-400">
                          {q.answer}
                        </p>
                      </div>
                    </div>

                    {/* Fact Box */}
                    <div className="flex gap-3 bg-blue-500/5 p-4 rounded-2xl border border-blue-500/10">
                      <Info size={18} className="text-blue-400 shrink-0 mt-1" />
                      <div>
                        <p className="text-[10px] font-black text-blue-400/60 uppercase tracking-tighter leading-none mb-1">
                          Did you know?
                        </p>
                        <p className="text-[12px] font-medium italic text-slate-300 leading-relaxed">
                          {q.fact}
                        </p>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>

            <button
              onClick={() => {
                onBack();
                stopSound("quizbgmusic");
              }}
              className="mt-12 mb-8 text-slate-500 font-black text-[10px] uppercase tracking-[0.4em] hover:text-white transition-colors"
            >
              Back to Home
            </button>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
