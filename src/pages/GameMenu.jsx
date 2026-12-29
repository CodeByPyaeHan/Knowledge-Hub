import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, Dices, Loader2, Zap } from "lucide-react";
import DynamicLeaderboardCard from "../components/DynamicLeaderboardCard";
import quiz from "../assets/icons/quiz.png";
import scramble from "../assets/icons/scramble.png";
import mapScout from "../assets/icons/mapScout.webp";
import memoryIcon from "../assets/icons/memory-icon.png";
import linkMatch from "../assets/images/menu/link-match.jpeg";
import whoAmI from "../assets/images/menu/who-am-i.jpeg";
import jigsawPuzzle from "../assets/images/menu/jigsaw-puzzle.jpeg";
import { useCallback, useEffect, useRef, useState } from "react";
import { playSound } from "../utils/sound";

const SPIN_DURATION_MS = 5000;
const WIN_INDEX = 20;

export default function GameMenu({ onSelectGame, onBack, onLeaderboard }) {
  const [isRolling, setIsRolling] = useState(false);
  const [winner, setWinner] = useState(null);
  const [carouselGames, setCarouselGames] = useState([]);
  const [translateX, setTranslateX] = useState(0);
  const indicatorRef = useRef(null);
  const trackRef = useRef(null);
  const rollingRootRef = useRef(null);
  const cardRefs = useRef([]);
  const carouselGamesRef = useRef([]);
  const spinRunRef = useRef({
    runId: 0,
    measured: false,
    finished: false,
    measureRaf: 0,
    finishTimer: 0,
    launchTimer: 0,
  });

  const games = [
    {
      key: "quiz",
      title: "Speed Quiz",
      image: quiz, // ဥပမာ Thinking Icon
      desc: "ဉာဏ်အလင်းထက်မြက်မှုကို စိန်ခေါ်ပါ",
      color: "from-blue-500 to-indigo-600",
      accent: "text-blue-400",
    },
    {
      key: "mapscout",
      title: "Global Map Scout",
      image: mapScout,
      desc: "ကမ္ဘာ့နိုင်ငံများနှင့် မြန်မာ့ဒေသများကို မြေပုံပေါ်တွင် စူးစမ်းရှာဖွေလိုက်ပါ",
      color: "from-yellow-500 to-orange-500",
      accent: "text-yellow-400",
    },
    {
      key: "picturescramble",
      title: "Scramble",
      image: scramble, // ဥပမာ Grid/Scramble
      desc: "ပုံများကို မူလအတိုင်း ပြန်လည်ပြင်ဆင်ကြရအောင်",
      accent: "text-yellow-400",
    },
    {
      key: "memorygame",
      title: "Memory Game",
      image: memoryIcon,
      desc: "တိုင်းရင်းသား Couple ပုံလေးများကို လိုက်ဖက်ညီစွာ ယှဉ်တွဲပါ",
      color: "from-cyan-500 to-teal-500",
      accent: "text-cyan-400",
    },
    {
      key: "magwaymatch",
      title: "Link & Match",
      image: linkMatch,
      cover: true,
      desc: "မကွေးတိုင်း ထင်ရှားပုဂ္ဂိုလ်များကို အရိပ်အမြွက်နှင့် လိုက်ဖက်တွဲပါ",
      color: "from-amber-500 to-orange-600",
      accent: "text-amber-300",
    },
    {
      key: "magwaywhoami",
      title: "Who Am I?",
      image: whoAmI,
      cover: true,
      desc: "လျှို့ဝှက်ပုံနှင့် အရိပ်အမြွက်များမှ မကွေးတိုင်း ပုဂ္ဂိုလ်ကို ခန့်မှန်းပါ",
      color: "from-fuchsia-500 to-purple-600",
      accent: "text-fuchsia-300",
    },
    {
      key: "magwaypuzzle",
      title: "Jigsaw Puzzle",
      image: jigsawPuzzle,
      cover: true,
      desc: "မကွေးတိုင်း ထင်ရှားပုဂ္ဂိုလ်ပုံကို ပြားများဖြင့် ဆွဲချတပ်ဆင်ပါ",
      color: "from-rose-500 to-pink-600",
      accent: "text-rose-300",
    },
  ];

  // Shared card size: 5 columns on the first row, 4 centered on the second,
  // with a height that keeps both rows inside 1366×768 and 1920×1080 panels.
  const cardSize =
    "w-[clamp(185px,calc((100vw-160px)/5),310px)] h-[clamp(270px,calc((100vh-170px)/2),390px)]";

  const startSpin = () => {
    if (isRolling) return;

    const spinState = spinRunRef.current;
    const runId = spinState.runId + 1;
    cancelAnimationFrame(spinState.measureRaf);
    clearTimeout(spinState.finishTimer);
    clearTimeout(spinState.launchTimer);

    const winGame = games[Math.floor(Math.random() * games.length)];
    const spinItems = Array.from({ length: 10 }, () =>
      [...games].sort(() => Math.random() - 0.5),
    ).flat();

    spinItems[WIN_INDEX] = winGame;
    carouselGamesRef.current = spinItems;
    cardRefs.current = [];
    spinRunRef.current = {
      runId,
      measured: false,
      finished: false,
      measureRaf: 0,
      finishTimer: 0,
      launchTimer: 0,
    };

    setTranslateX(0);
    setCarouselGames(spinItems);
    setWinner(null);
    setIsRolling(true);
  };

  const finishSpin = useCallback(
    (runId) => {
      const spinState = spinRunRef.current;
      if (
        spinState.runId !== runId ||
        !spinState.measured ||
        spinState.finished
      ) {
        return;
      }

      spinState.finished = true;
      cancelAnimationFrame(spinState.measureRaf);
      clearTimeout(spinState.finishTimer);

      const indicator = indicatorRef.current;
      const cards = cardRefs.current;
      let closestIndex = WIN_INDEX;

      if (indicator) {
        const indicatorRect = indicator.getBoundingClientRect();
        const indicatorCenter = indicatorRect.left + indicatorRect.width / 2;
        let closestDistance = Number.POSITIVE_INFINITY;

        cards.forEach((card, index) => {
          if (!card) return;
          const rect = card.getBoundingClientRect();
          if (rect.width <= 0) return;
          const cardCenter = rect.left + rect.width / 2;
          const distance = Math.abs(cardCenter - indicatorCenter);
          if (distance < closestDistance) {
            closestDistance = distance;
            closestIndex = index;
          }
        });
      }

      const closestGame =
        carouselGamesRef.current[closestIndex] ??
        carouselGamesRef.current[WIN_INDEX];
      if (!closestGame) return;

      setWinner(closestGame);
      playSound("yay");

      spinState.launchTimer = window.setTimeout(() => {
        if (spinRunRef.current.runId !== runId) return;
        onSelectGame(closestGame.key);
        setIsRolling(false);
        setWinner(null);
        setTranslateX(0);
        setCarouselGames([]);
      }, 2500);
    },
    [onSelectGame],
  );

  // Measure the live DOM after the rolling panel mounts, then translate the
  // track so the target card's center sits directly under the indicator bar.
  useEffect(() => {
    if (!isRolling || carouselGames.length === 0) return undefined;

    const spinState = spinRunRef.current;
    if (spinState.measured || spinState.finished) return undefined;
    let cancelled = false;
    let frameAttempts = 0;
    let settledGeometry = null;

    const hasIdentityScale = (transform) => {
      if (!transform || transform === "none") return true;
      try {
        const matrix = new DOMMatrixReadOnly(transform);
        const scaleX = Math.hypot(matrix.a, matrix.b);
        const scaleY = Math.hypot(matrix.c, matrix.d);
        return (
          Math.abs(scaleX - 1) < 0.00005 &&
          Math.abs(scaleY - 1) < 0.00005 &&
          Math.abs(matrix.b) < 0.00005 &&
          Math.abs(matrix.c) < 0.00005
        );
      } catch {
        return true;
      }
    };

    const ancestorsHaveIdentityScale = (element) => {
      let node = element;
      while (node && node !== document.documentElement) {
        if (!hasIdentityScale(window.getComputedStyle(node).transform)) {
          return false;
        }
        node = node.parentElement;
      }
      return true;
    };

    const scheduleMeasure = () => {
      frameAttempts += 1;
      if (!cancelled && frameAttempts <= 420) {
        spinState.measureRaf = requestAnimationFrame(measureSpinTarget);
      }
    };

    const measureSpinTarget = () => {
      if (cancelled || spinRunRef.current.runId !== spinState.runId) return;

      const indicator = indicatorRef.current;
      const track = trackRef.current;
      const rollingRoot = rollingRootRef.current;
      const targetCard = cardRefs.current[WIN_INDEX];

      if (!indicator || !track || !targetCard) {
        scheduleMeasure();
        return;
      }

      // Wait for the card layout/enter animations to finish so live rects are
      // not distorted by a temporary scale transform on an ancestor.
      if (
        (rollingRoot && !ancestorsHaveIdentityScale(rollingRoot)) ||
        !ancestorsHaveIdentityScale(indicator)
      ) {
        settledGeometry = null;
        scheduleMeasure();
        return;
      }

      const indicatorRect = indicator.getBoundingClientRect();
      const targetRect = targetCard.getBoundingClientRect();
      const indicatorCenter = indicatorRect.left + indicatorRect.width / 2;
      const targetCenter = targetRect.left + targetRect.width / 2;

      if (
        !settledGeometry ||
        Math.abs(settledGeometry.indicatorCenter - indicatorCenter) > 0.05 ||
        Math.abs(settledGeometry.targetCenter - targetCenter) > 0.05
      ) {
        settledGeometry = { indicatorCenter, targetCenter };
        scheduleMeasure();
        return;
      }

      let currentX = 0;
      const transform = window.getComputedStyle(track).transform;
      if (transform && transform !== "none") {
        try {
          currentX = new DOMMatrixReadOnly(transform).m41;
        } catch {
          currentX = 0;
        }
      }

      const nextX = currentX + (indicatorCenter - targetCenter);
      spinState.measured = true;
      setTranslateX(nextX);
      spinState.finishTimer = window.setTimeout(
        () => finishSpin(spinState.runId),
        SPIN_DURATION_MS + 250,
      );
    };

    spinState.measureRaf = requestAnimationFrame(measureSpinTarget);

    return () => {
      cancelled = true;
      cancelAnimationFrame(spinState.measureRaf);
    };
  }, [carouselGames, finishSpin, isRolling]);

  useEffect(
    () => () => {
      const spinState = spinRunRef.current;
      cancelAnimationFrame(spinState.measureRaf);
      clearTimeout(spinState.finishTimer);
      clearTimeout(spinState.launchTimer);
    },
    [],
  );

  const renderGameCard = (game) => {
    const GameIcon = game.icon ?? null;
    return (
      <motion.div
        key={game.key}
        whileHover={{ y: -6, scale: 1.02 }}
        onClick={() => onSelectGame(game.key)}
        className={`${cardSize} shrink-0 group cursor-pointer`}
      >
        <div className="relative p-4 xl:p-5 h-full bg-slate-900/40 border border-slate-800 rounded-[2.5rem] xl:rounded-[3rem] flex flex-col items-center transition-all duration-300 group-hover:border-white/20 shadow-2xl overflow-hidden">
          <div className="flex w-full flex-1 flex-col items-center justify-center">
            {/* Image Container */}
            {game.cover ? (
              <img
                src={game.image}
                alt={game.title}
                className="mb-3 xl:mb-4 size-24 xl:size-28 2xl:size-32 shrink-0 rounded-4xl object-cover shadow-lg transition-transform duration-500 group-hover:scale-110 group-hover:rotate-6"
              />
            ) : (
              <div
                className={`mb-3 xl:mb-4 size-24 xl:size-28 2xl:size-32 shrink-0 flex items-center justify-center rounded-4xl bg-linear-to-br ${game.color} p-2 shadow-lg transition-transform duration-500 group-hover:scale-110 group-hover:rotate-6`}
              >
                {GameIcon ? (
                  <GameIcon
                    aria-hidden="true"
                    strokeWidth={1.8}
                    className="h-full w-full text-white drop-shadow-[0_10px_10px_rgba(0,0,0,0.3)]"
                  />
                ) : (
                  <img
                    src={game.image}
                    alt={game.title}
                    className="w-full h-full object-contain rounded-2xl drop-shadow-[0_10px_10px_rgba(0,0,0,0.3)]"
                  />
                )}
              </div>
            )}

            <h2 className="text-center text-sm md:text-base xl:text-lg 2xl:text-xl font-black italic uppercase tracking-tight leading-tight mb-1.5 text-white">
              {game.title}
            </h2>
            <p className="min-h-[60px] text-slate-400 text-[11px] xl:text-[11.8px] font-black leading-4 xl:leading-5 tracking-normal text-center">
              {game.desc}
            </p>
          </div>

          {/* Hover Status */}
          <div className="absolute bottom-4 left-0 right-0 text-center opacity-0 group-hover:opacity-100 transition-opacity">
            <span
              className={`text-[10px] font-black uppercase tracking-widest ${game.accent}`}
            >
              Enter Game →
            </span>
          </div>
        </div>
      </motion.div>
    );
  };

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#020617] no-scrollbar text-white p-4 sm:p-6 flex flex-col items-center justify-center relative font-sans">
      <motion.button
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        onClick={onBack}
        className="absolute top-4 left-4 sm:top-6 sm:left-6 md:top-10 md:left-10 z-50 group flex items-center gap-3"
      >
        {/* Circle Icon Container */}
        <div className="w-10 h-10 md:w-12 md:h-12 flex items-center justify-center rounded-full bg-slate-900/60 backdrop-blur-xl border border-white/10 group-hover:border-blue-500/50 group-hover:bg-blue-500/10 transition-all duration-300">
          <ArrowLeft
            size={20}
            className="text-slate-400 group-hover:text-white group-hover:-translate-x-1 transition-transform"
          />
        </div>

        {/* Text Label - Desktop မှာပဲ ပြမယ် */}
        <div className="flex flex-col items-start leading-none">
          <span className="hidden md:block text-[10px] font-black uppercase tracking-[0.3em] text-slate-500 group-hover:text-blue-400 transition-colors">
            Return
          </span>
          <span className="hidden md:block text-xs font-black uppercase tracking-widest text-white/50 group-hover:text-white transition-colors">
            Main Hub
          </span>
        </div>
      </motion.button>
      {/* Background Glows */}
      <div className="absolute top-0 left-0 w-full h-full pointer-events-none overflow-hidden">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-600/10 rounded-full blur-[120px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-purple-600/10 rounded-full blur-[120px]" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center mb-4 xl:mb-6 z-10"
      >
        <h1 className="text-3xl xl:text-4xl 2xl:text-5xl font-black italic uppercase tracking-tighter">
          Select <span className="text-blue-500">Mission</span>
        </h1>
      </motion.div>

      <div className="relative z-10 flex w-full flex-col items-center gap-4 xl:gap-5">
        {/* Row 1: classic games + Random spin (5 cards) */}
        <div className="flex w-full flex-wrap items-stretch justify-center gap-4 xl:gap-5">
          {!isRolling && games.slice(0, 4).map(renderGameCard)}

          <motion.div
            layout
            onClick={startSpin}
            className={`relative group cursor-pointer overflow-hidden rounded-[2.5rem] xl:rounded-[3rem] shadow-2xl transition-all duration-500 border-2 ${
              isRolling
                ? "w-full max-w-[60rem] h-[clamp(270px,calc((100vh-170px)/2),390px)] bg-[#020617] border-cyan-500/50"
                : `${cardSize} bg-slate-800 text-white border-white/10 hover:border-blue-500/50`
            }`}
          >
            <AnimatePresence mode="wait">
              {!isRolling ? (
                /* --- Normal State (Standard Card Size) --- */
                <motion.div
                  key="idle"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex flex-col items-center justify-center bg-slate-800 text-white h-full p-4"
                >
                  <div className="mb-4 xl:mb-5 size-16 xl:size-20 bg-slate-100 rounded-full flex items-center justify-center group-hover:rotate-12 transition-transform shadow-inner relative shrink-0">
                    <div className="absolute inset-0 bg-blue-400/20 blur-xl rounded-full opacity-0 group-hover:opacity-100 transition-opacity" />
                    <Dices
                      size={44}
                      strokeWidth={2.5}
                      className="text-blue-600 relative z-10 xl:w-[54px] xl:h-[54px]"
                    />
                  </div>
                  <h2 className="text-lg xl:text-xl font-black italic uppercase tracking-tight">
                    Random
                  </h2>
                  <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest mt-1">
                    Surprise Mission
                  </p>

                  <div className="mt-4 xl:mt-5 flex items-center gap-2 text-blue-500 opacity-0 group-hover:opacity-100 transition-all transform translate-y-2 group-hover:translate-y-0">
                    <span className="text-[10px] font-black tracking-widest">
                      INITIALIZE SCAN
                    </span>
                    <Zap size={12} className="animate-pulse" />
                  </div>
                </motion.div>
              ) : (
                /* --- Expanded State (Wide HUD Spin) --- */
                <motion.div
                  key="rolling"
                  ref={rollingRootRef}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="relative h-full flex flex-col items-center justify-center overflow-hidden"
                >
                  {/* Background Digital Grid */}
                  <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,var(--tw-gradient-stops))] from-blue-900/20 via-transparent to-transparent opacity-50" />

                  <div className="flex items-center gap-3 mb-4 xl:mb-6">
                    <Loader2
                      className="animate-spin text-cyan-500"
                      size={16}
                    />
                    <span className="text-cyan-500 text-[10px] font-black tracking-[0.4em] uppercase">
                      Analyzing Available Sectors...
                    </span>
                  </div>

                  {/* The Case Opening Carousel */}
                  <div className="relative w-full h-36 xl:h-40 2xl:h-44 flex items-center border-y border-white/10 bg-black/40 shadow-inner">
                    {/* Center Target Indicator */}
                    <div
                      ref={indicatorRef}
                      className="absolute left-1/2 top-0 bottom-0 w-1 bg-cyan-500 z-30 shadow-[0_0_20px_rgba(6,182,212,0.8)]"
                    >
                      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-4 h-2 bg-cyan-500 rounded-b-full" />
                      <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-4 h-2 bg-cyan-500 rounded-t-full" />
                    </div>

                    <motion.div
                      ref={trackRef}
                      initial={{ x: 0 }}
                      animate={{ x: translateX }}
                      transition={{
                        duration: SPIN_DURATION_MS / 1000,
                        ease: [0.2, 0, 0.1, 1],
                      }}
                      className="flex items-center gap-6 px-10"
                    >
                      {carouselGames.map((game, i) => {
                        const CarouselIcon = game.icon ?? null;
                        if (game.cover) {
                          return (
                            <div
                              key={i}
                              ref={(element) => {
                                cardRefs.current[i] = element;
                              }}
                              className="shrink-0 w-32 h-32 rounded-4xl overflow-hidden border border-white/10 shadow-lg"
                            >
                              <img
                                src={game.image}
                                alt=""
                                className="w-full h-full object-cover"
                              />
                            </div>
                          );
                        }
                        return (
                          <div
                            key={i}
                            ref={(element) => {
                              cardRefs.current[i] = element;
                            }}
                            className="shrink-0 w-32 h-32 bg-slate-800/40 rounded-4xl border border-white/5 flex items-center justify-center p-6 backdrop-blur-sm"
                          >
                            {CarouselIcon ? (
                              <CarouselIcon
                                aria-hidden="true"
                                strokeWidth={1.8}
                                className="w-full h-full text-white filter drop-shadow-lg"
                              />
                            ) : (
                              <img
                                src={game.image}
                                alt=""
                                className="w-full h-full object-contain filter drop-shadow-lg"
                              />
                            )}
                          </div>
                        );
                      })}
                    </motion.div>
                  </div>

                  {/* Result Overlay */}
                  <AnimatePresence>
                    {winner && (
                      <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="absolute inset-0 z-40 bg-[#020617]/90 backdrop-blur-xl flex flex-col items-center justify-center border-2 border-cyan-500/50 m-2 rounded-[2.5rem]"
                      >
                        <motion.div
                          animate={{ scale: [1, 1.05, 1] }}
                          transition={{ repeat: Infinity, duration: 2 }}
                          className="text-cyan-400 text-xs font-black tracking-[0.5em] mb-4"
                        >
                          MISSION ACQUIRED
                        </motion.div>
                        <h1 className="text-4xl md:text-6xl font-black text-white italic uppercase tracking-tighter drop-shadow-[0_0_20px_rgba(255,255,255,0.3)]">
                          {winner.title}
                        </h1>
                        <div className="mt-8 h-1 w-48 bg-slate-800 rounded-full overflow-hidden">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: "100%" }}
                            transition={{ duration: 2 }}
                            className="h-full bg-cyan-500"
                          />
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </div>

        {/* Row 2: Magway games + Leaderboard (4 cards centered) */}
        <div className="flex w-full flex-wrap items-stretch justify-center gap-4 xl:gap-5">
          {games.slice(4).map(renderGameCard)}
          <div className={`${cardSize} shrink-0`}>
            <DynamicLeaderboardCard onLeaderboard={onLeaderboard} />
          </div>
        </div>
      </div>
    </div>
  );
}
