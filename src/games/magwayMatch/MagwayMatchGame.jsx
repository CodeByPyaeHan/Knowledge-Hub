import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  CheckCircle2,
  GripVertical,
  Link2,
  MapPin,
  Play,
  RotateCcw,
  Sparkles,
  Target,
  Timer,
  Trophy,
} from "lucide-react";
import FigureAvatar from "../../components/magway/FigureAvatar";
import Top10Panel from "../../components/magway/Top10Panel";
import TouchNameEntry from "../../components/magway/TouchNameEntry";
import { useTop10 } from "../../hooks/useTop10";
import {
  MAGWAY_MATCH_PAIR_COUNT,
  MAGWAY_SOUNDS,
  MAGWAY_STORAGE_KEYS,
} from "../../data/magwayMeta";
import {
  MAGWAY_FIGURES,
  calculateMatchScore,
  createGuestName,
  pickMatchRound,
  shuffle,
  toMyanmarDigits,
} from "../../utils/magway";
import { qualifiesForTop10, readTop10 } from "../../utils/top10";
import { vibrate } from "../../utils/haptics";
import { playSound, stopSound } from "../../utils/sound";

const DRAG_THRESHOLD = 8;

const formatClock = (seconds) => {
  const safe = Math.max(0, Math.floor(Number(seconds) || 0));
  const minutes = Math.floor(safe / 60);
  const rest = safe % 60;
  return `${toMyanmarDigits(String(minutes).padStart(2, "0"))}:${toMyanmarDigits(
    String(rest).padStart(2, "0"),
  )}`;
};

function BriefingScreen({ onStart, onBack }) {
  return (
    <div className="relative flex h-screen w-full flex-col overflow-hidden bg-[#020617] text-white">
      <div className="pointer-events-none absolute -top-24 left-1/4 size-96 rounded-full bg-amber-500/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 right-1/4 size-96 rounded-full bg-sky-500/10 blur-3xl" />

      <div className="relative z-10 min-h-0 flex-1 overflow-y-auto no-scrollbar px-4 py-4 sm:px-6 sm:py-6">
        <div className="mx-auto flex min-h-full w-full max-w-3xl flex-col justify-center">
          <header className="mb-4 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex min-h-12 items-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-3.5 text-xs font-black text-slate-200 transition-all active:scale-95"
            >
              <ArrowLeft className="size-5" aria-hidden="true" />
              <span className="hidden sm:inline">မီနူးသို့ ပြန်ရန်</span>
            </button>
            <span className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-amber-300/20 bg-amber-400/10 px-3.5 text-[10px] font-black uppercase tracking-[0.2em] text-amber-200">
              <Link2 className="size-3.5" aria-hidden="true" />
              Link &amp; Match
            </span>
          </header>

          <section className="rounded-[2rem] border border-white/10 bg-white/[0.05] p-5 shadow-2xl backdrop-blur-2xl sm:rounded-[2.5rem] sm:p-8">
            <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
              <div className="inline-flex size-16 shrink-0 items-center justify-center rounded-[1.5rem] border border-amber-200/25 bg-linear-to-br from-amber-400 to-orange-600 text-slate-950 shadow-xl shadow-amber-950/30">
                <Link2 className="size-8" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-black uppercase tracking-[0.3em] text-amber-300/80">
                  Magway Prominent Figures
                </p>
                <h1 className="mt-1 text-2xl font-black leading-tight text-white sm:text-4xl">
                  မကွေး လိုက်ဖက်တွဲခြင်း
                </h1>
              </div>
            </div>

            <p className="mt-4 text-sm font-bold leading-7 text-slate-300">
              မကွေးတိုင်း၏ ထင်ရှားပုဂ္ဂိုလ်များကို အရိပ်အမြွက်နှင့်
              နာမည်တွဲဖက်ပေးပါ။ တွဲအားလုံး ({toMyanmarDigits(MAGWAY_MATCH_PAIR_COUNT)}{" "}
              တွဲ) မှန်အောင် ချိတ်ဆက်ပြီးပါက ရမှတ်နှင့် အချိန်ကို
              မှတ်တမ်းတင်နိုင်ပါမည်။
            </p>

            <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <div className="rounded-2xl border border-white/10 bg-slate-950/40 p-3.5">
                <div className="flex items-center gap-2 text-amber-200">
                  <Target className="size-4 shrink-0" aria-hidden="true" />
                  <p className="text-xs font-black">နှိပ်ပြီး တွဲပါ</p>
                </div>
                <p className="mt-1.5 text-[11px] font-medium leading-5 text-slate-400">
                  အရိပ်အမြွက်ကို နှိပ်ပြီး ကိုက်ညီသော ပုဂ္ဂိုလ်အမည်ကို
                  နှိပ်ပါ။
                </p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-slate-950/40 p-3.5">
                <div className="flex items-center gap-2 text-sky-200">
                  <Link2 className="size-4 shrink-0" aria-hidden="true" />
                  <p className="text-xs font-black">ဆွဲယူပြီး ချိတ်ပါ</p>
                </div>
                <p className="mt-1.5 text-[11px] font-medium leading-5 text-slate-400">
                  ကတ်တစ်ခုမှ တစ်ခုသို့ ဖျာဖြင့် ဆွဲယူ၍ မျဉ်းဆွဲချိတ်နိုင်ပါသည်။
                </p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-slate-950/40 p-3.5">
                <div className="flex items-center gap-2 text-rose-200">
                  <Timer className="size-4 shrink-0" aria-hidden="true" />
                  <p className="text-xs font-black">မြန်မှ ပိုမှတ်</p>
                </div>
                <p className="mt-1.5 text-[11px] font-medium leading-5 text-slate-400">
                  မှားတိုင်း၊ ကြာတိုင်း ရမှတ် လျော့သွားမည်ဖြစ်ရာ
                  မြန်မြန်တွဲပါ။
                </p>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-2 rounded-2xl border border-amber-300/15 bg-amber-400/[0.06] px-3.5 py-3 text-[11px] font-bold leading-5 text-amber-100/85">
              <Sparkles className="size-4 shrink-0 text-amber-300" aria-hidden="true" />
              တွဲမှန်တိုင်း ပုဂ္ဂိုလ်၏ ထူးချွန်မှု အကျဉ်းချုပ် ပေါ်လာမည်။
            </div>

            <button
              type="button"
              onClick={onStart}
              className="mt-6 inline-flex min-h-15 w-full items-center justify-center gap-2.5 rounded-2xl bg-linear-to-r from-amber-400 to-yellow-500 px-5 py-4 text-base font-black text-slate-950 shadow-xl shadow-amber-950/30 transition-all active:scale-[0.98] sm:text-lg"
            >
              <Play className="size-5" aria-hidden="true" />
              စတင်ကစားမည်
            </button>
          </section>
        </div>
      </div>
    </div>
  );
}

function ResultScreen({
  result,
  rounds,
  scores,
  playerName,
  onPlayerNameChange,
  onSave,
  savedDate,
  highlightIndex,
  onReplay,
  onExit,
}) {
  const totalPairs = rounds.length;
  const saved = Boolean(savedDate);
  const showSaveForm = result.topScore && !saved;
  const accuracy = result.accuracy;

  let headline = "ထပ်ကြိုးစားကြည့်ပါ!";
  if (accuracy === 100) headline = "အားလုံး မှန်ကန်သည်!";
  else if (accuracy >= 70) headline = "ကောင်းသော ကစားပွဲဖြစ်သည်!";

  return (
    <div className="relative flex h-screen w-full flex-col overflow-hidden bg-[#020617] text-white">
      <div className="pointer-events-none absolute -top-24 right-0 size-96 rounded-full bg-amber-500/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 left-0 size-96 rounded-full bg-sky-500/10 blur-3xl" />

      <div className="relative z-10 min-h-0 flex-1 overflow-y-auto no-scrollbar px-3 py-4 sm:px-5 sm:py-6">
        <div className="mx-auto w-full max-w-3xl">
          <header className="mb-4 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={onExit}
              className="inline-flex size-12 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-slate-200 transition-all active:scale-95"
              aria-label="မီနူးသို့ ပြန်သွားရန်"
            >
              <ArrowLeft className="size-5" aria-hidden="true" />
            </button>
            <div className="min-w-0 text-center">
              <p className="text-[9px] font-black uppercase tracking-[0.3em] text-amber-300/80">
                Magway Link &amp; Match
              </p>
              <h1 className="truncate text-base font-black text-white sm:text-xl">
                ကစားပွဲ ပြီးဆုံးပါပြီ
              </h1>
            </div>
            <div className="size-12 shrink-0" aria-hidden="true" />
          </header>

          <section className="rounded-[2rem] border border-white/10 bg-white/[0.05] p-5 text-center shadow-2xl backdrop-blur-2xl sm:rounded-[2.5rem] sm:p-7">
            <div className="mx-auto inline-flex size-16 items-center justify-center rounded-full border border-amber-300/30 bg-linear-to-b from-amber-400 to-yellow-600 text-slate-950 shadow-[0_0_36px_rgba(245,158,11,0.32)] sm:size-20">
              <Trophy className="size-8 sm:size-10" aria-hidden="true" />
            </div>

            <p className="mt-3 text-[10px] font-black uppercase tracking-[0.3em] text-amber-300/80">
              Match Complete
            </p>
            <h2 className="mt-1 text-2xl font-black leading-tight text-white sm:text-4xl">
              {headline}
            </h2>

            <p className="mt-3 font-mono text-5xl font-black text-amber-300 sm:text-6xl">
              {result.score.toLocaleString()}
            </p>
            <p className="mt-1 text-[10px] font-bold text-slate-500">ရမှတ်</p>

            <div className="mt-5 grid grid-cols-3 gap-2.5">
              <div className="rounded-2xl border border-white/10 bg-slate-950/40 px-2 py-3.5">
                <p className="text-[10px] font-black text-slate-500">အချိန်</p>
                <p className="mt-1 font-mono text-lg font-black text-sky-300 sm:text-2xl">
                  {formatClock(result.seconds)}
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-slate-950/40 px-2 py-3.5">
                <p className="text-[10px] font-black text-slate-500">မှားမှု</p>
                <p className="mt-1 font-mono text-lg font-black text-rose-300 sm:text-2xl">
                  {toMyanmarDigits(result.wrongAttempts)}
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-slate-950/40 px-2 py-3.5">
                <p className="text-[10px] font-black text-slate-500">တိကျမှု</p>
                <p className="mt-1 font-mono text-lg font-black text-emerald-300 sm:text-2xl">
                  {toMyanmarDigits(accuracy)}%
                </p>
              </div>
            </div>

            {showSaveForm ? (
              <div className="mt-5 space-y-3 text-left">
                <TouchNameEntry
                  value={playerName}
                  onChange={onPlayerNameChange}
                />
                <button
                  type="button"
                  onClick={onSave}
                  disabled={!playerName.trim()}
                  className="inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-4 py-3 text-sm font-black text-white shadow-lg shadow-emerald-950/30 transition-all active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Trophy className="size-4.5" aria-hidden="true" />
                  မှတ်တမ်း သိမ်းမည်
                </button>
              </div>
            ) : null}

            {saved ? (
              <div className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-2xl border border-emerald-300/25 bg-emerald-400/10 px-4 py-2 text-xs font-black text-emerald-200">
                <CheckCircle2 className="size-4" aria-hidden="true" />
                မှတ်တမ်း သိမ်းဆည်းပြီးပါပြီ
              </div>
            ) : null}

            {!result.topScore ? (
              <p className="mt-4 text-[11px] font-bold leading-5 text-slate-400">
                ယခုရမှတ်သည် အကောင်းဆုံး ၁၀ ဦးစာရင်းတွင် မပါဝင်သေးပါ။
                ထပ်မံကြိုးစားကြည့်ပါ။
              </p>
            ) : null}
          </section>

          <div className="mt-3">
            <Top10Panel
              scores={scores}
              title="အကောင်းဆုံး ၁၀ ဦး — Link & Match"
              highlightIndex={highlightIndex}
            />
          </div>

          <section className="mt-3 rounded-[2rem] border border-white/10 bg-slate-900/50 p-3.5 backdrop-blur-xl sm:p-5">
            <div className="mb-3 flex items-center gap-2 px-1">
              <Sparkles className="size-4 text-amber-300" aria-hidden="true" />
              <h3 className="text-xs font-black text-slate-200">
                တွဲဆက်ခဲ့သော ပုဂ္ဂိုလ်များ
              </h3>
            </div>
            <ul className="space-y-2">
              {rounds.map((figure) => (
                <li
                  key={figure.id}
                  className="flex items-center gap-3 rounded-2xl border border-white/5 bg-slate-950/40 p-2.5"
                >
                  <div className="h-16 w-16 shrink-0 overflow-hidden rounded-2xl border border-amber-200/20 xl:h-20 xl:w-20">
                    <FigureAvatar
                      figure={figure}
                      objectPosition="center top"
                      showBadge={false}
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-black leading-6 text-white">
                      {figure.name}
                    </p>
                    <p className="truncate text-[10px] font-bold leading-4 text-slate-400">
                      {figure.role}
                    </p>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-amber-300/15 bg-amber-400/10 px-2 py-1 text-[9px] font-bold text-amber-200">
                    <MapPin className="size-3" aria-hidden="true" />
                    {figure.district}
                  </span>
                </li>
              ))}
            </ul>
          </section>

          <div className="mt-4 grid grid-cols-1 gap-3 pb-4 sm:grid-cols-2">
            <button
              type="button"
              onClick={onReplay}
              className="inline-flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-linear-to-r from-amber-400 to-yellow-500 px-4 py-3 text-sm font-black text-slate-950 shadow-lg shadow-amber-950/30 transition-all active:scale-[0.98]"
            >
              <RotateCcw className="size-4.5" aria-hidden="true" />
              ထပ်မံကစားမည်
            </button>
            <button
              type="button"
              onClick={onExit}
              className="inline-flex min-h-14 items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-black text-slate-200 transition-all active:scale-[0.98]"
            >
              <ArrowLeft className="size-4.5" aria-hidden="true" />
              မီနူးသို့ ပြန်ရန်
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function MagwayMatchGame({ onBack }) {
  const storageKey = MAGWAY_STORAGE_KEYS.match;
  const { scores, addScore } = useTop10(storageKey);

  const [phase, setPhase] = useState("briefing");
  const [rounds, setRounds] = useState([]);
  const [leftOrder, setLeftOrder] = useState([]);
  const [rightOrder, setRightOrder] = useState([]);
  const [matchedIds, setMatchedIds] = useState(() => new Set());
  const [selected, setSelected] = useState(null);
  const [wrongAttempts, setWrongAttempts] = useState(0);
  const [wrongFlash, setWrongFlash] = useState(null);
  const [toastFigure, setToastFigure] = useState(null);
  const [dragLine, setDragLine] = useState(null);
  const [connections, setConnections] = useState([]);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [finishing, setFinishing] = useState(false);
  const [result, setResult] = useState(null);
  const [playerName, setPlayerName] = useState(() => createGuestName());
  const [savedDate, setSavedDate] = useState(null);

  const boardRef = useRef(null);
  const leftRefs = useRef(new Map());
  const rightRefs = useRef(new Map());
  const dragRef = useRef(null);
  const startedAtRef = useRef(0);
  const wrongAttemptsRef = useRef(0);
  const wrongFlashTimerRef = useRef(null);
  const finishTimerRef = useRef(null);

  const figureById = useMemo(
    () => new Map(rounds.map((figure) => [figure.id, figure])),
    [rounds],
  );

  // Stop music + pending timers when the component leaves the tree.
  useEffect(
    () => () => {
      stopSound(MAGWAY_SOUNDS.matchMusic);
      clearTimeout(wrongFlashTimerRef.current);
      clearTimeout(finishTimerRef.current);
    },
    [],
  );

  // Auto-dismiss the fact toast after it has been read.
  useEffect(() => {
    if (!toastFigure) return undefined;
    const timer = setTimeout(() => setToastFigure(null), 4500);
    return () => clearTimeout(timer);
  }, [toastFigure]);

  // Elapsed time while playing.
  useEffect(() => {
    if (phase !== "playing" || finishing) return undefined;
    const timer = setInterval(() => {
      setElapsedSeconds(
        Math.max(0, Math.floor((Date.now() - startedAtRef.current) / 1000)),
      );
    }, 400);
    return () => clearInterval(timer);
  }, [phase, finishing]);

  const getAnchor = useCallback((side, pairId) => {
    const board = boardRef.current;
    const map = side === "left" ? leftRefs.current : rightRefs.current;
    const element = map.get(pairId);
    if (!board || !element) return null;

    const boardRect = board.getBoundingClientRect();
    const rect = element.getBoundingClientRect();
    return {
      x:
        side === "left"
          ? rect.right - boardRect.left
          : rect.left - boardRect.left,
      y: rect.top - boardRect.top + rect.height / 2,
    };
  }, []);

  const recomputeConnections = useCallback(() => {
    if (phase !== "playing") {
      setConnections([]);
      return;
    }

    const next = [];
    matchedIds.forEach((pairId) => {
      const start = getAnchor("left", pairId);
      const end = getAnchor("right", pairId);
      if (start && end) {
        next.push({ id: pairId, x1: start.x, y1: start.y, x2: end.x, y2: end.y });
      }
    });
    setConnections(next);
  }, [getAnchor, matchedIds, phase]);

  useLayoutEffect(() => {
    recomputeConnections();
  }, [recomputeConnections, leftOrder, rightOrder, rounds]);

  useEffect(() => {
    const board = boardRef.current;
    if (!board) return undefined;

    const handleResize = () => recomputeConnections();
    const observer =
      typeof ResizeObserver === "function"
        ? new ResizeObserver(handleResize)
        : null;
    observer?.observe(board);
    window.addEventListener("resize", handleResize);

    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", handleResize);
    };
  }, [recomputeConnections]);

  const registerCardRef = (side, pairId, node) => {
    const map = side === "left" ? leftRefs.current : rightRefs.current;
    if (node) map.set(pairId, node);
    else map.delete(pairId);
  };

  const handleExit = () => {
    stopSound(MAGWAY_SOUNDS.matchMusic);
    onBack();
  };

  const finishGame = () => {
    const totalPairs = rounds.length;
    const seconds = Math.max(
      1,
      Math.round((Date.now() - startedAtRef.current) / 1000),
    );
    const wrong = wrongAttemptsRef.current;
    const finalScore = calculateMatchScore({
      wrongAttempts: wrong,
      seconds,
    });
    const accuracy =
      totalPairs > 0
        ? Math.round((totalPairs / (totalPairs + wrong)) * 100)
        : 0;
    const candidate = {
      name: createGuestName(),
      score: finalScore,
      time: seconds,
      moves: wrong,
      accuracy,
    };
    const topScore = qualifiesForTop10(readTop10(storageKey), candidate);

    setToastFigure(null);
    setDragLine(null);
    setFinishing(false);
    setResult({
      score: finalScore,
      seconds,
      wrongAttempts: wrong,
      accuracy,
      topScore,
    });
    setPlayerName(createGuestName());
    setSavedDate(null);
    setPhase("result");
    stopSound(MAGWAY_SOUNDS.matchMusic);
    if (accuracy >= 80) playSound("yay");
    else playSound("levelUp");
  };

  const scheduleFinish = () => {
    setFinishing(true);
    clearTimeout(finishTimerRef.current);
    finishTimerRef.current = setTimeout(() => finishGame(), 850);
  };

  const startGame = () => {
    const nextRounds = pickMatchRound(MAGWAY_FIGURES, MAGWAY_MATCH_PAIR_COUNT);
    if (nextRounds.length < 2) return;

    const ids = nextRounds.map((figure) => figure.id);
    const nextLeft = shuffle(ids);
    let nextRight = shuffle(ids);
    if (nextLeft.every((id, index) => id === nextRight[index])) {
      nextRight = [...nextRight.slice(1), nextRight[0]];
    }

    clearTimeout(wrongFlashTimerRef.current);
    clearTimeout(finishTimerRef.current);
    dragRef.current = null;
    wrongAttemptsRef.current = 0;
    startedAtRef.current = Date.now();

    setRounds(nextRounds);
    setLeftOrder(nextLeft);
    setRightOrder(nextRight);
    setMatchedIds(new Set());
    setSelected(null);
    setWrongAttempts(0);
    setWrongFlash(null);
    setToastFigure(null);
    setDragLine(null);
    setConnections([]);
    setElapsedSeconds(0);
    setFinishing(false);
    setResult(null);
    setPlayerName(createGuestName());
    setSavedDate(null);
    playSound(MAGWAY_SOUNDS.matchMusic);
    setPhase("playing");
  };

  const attemptMatch = (sideA, pairIdA, sideB, pairIdB) => {
    if (phase !== "playing" || finishing) return;
    if (sideA === sideB) return;
    if (matchedIds.has(pairIdA) || matchedIds.has(pairIdB)) return;

    setDragLine(null);

    if (pairIdA === pairIdB) {
      const nextMatched = new Set(matchedIds);
      nextMatched.add(pairIdA);
      setMatchedIds(nextMatched);
      setSelected(null);
      setWrongFlash(null);
      playSound("correct");
      vibrate(20);

      const figure = figureById.get(pairIdA);
      if (figure) setToastFigure(figure);

      if (nextMatched.size >= rounds.length) scheduleFinish();
      return;
    }

    wrongAttemptsRef.current += 1;
    setWrongAttempts(wrongAttemptsRef.current);
    setSelected(null);
    playSound("wrong");
    vibrate([40, 60]);

    const flashKey = Date.now();
    setWrongFlash({
      key: flashKey,
      ids: [`${sideA}:${pairIdA}`, `${sideB}:${pairIdB}`],
    });
    clearTimeout(wrongFlashTimerRef.current);
    wrongFlashTimerRef.current = setTimeout(() => {
      setWrongFlash((current) =>
        current?.key === flashKey ? null : current,
      );
    }, 650);
  };

  const handleTap = (side, pairId) => {
    if (phase !== "playing" || finishing || matchedIds.has(pairId)) return;

    if (!selected) {
      setSelected({ side, pairId });
      playSound("move");
      return;
    }

    if (selected.side === side) {
      if (selected.pairId === pairId) {
        setSelected(null);
      } else {
        setSelected({ side, pairId });
      }
      return;
    }

    attemptMatch(selected.side, selected.pairId, side, pairId);
  };

  const handleCardPointerDown = (side, pairId, event) => {
    if (phase !== "playing" || finishing || matchedIds.has(pairId)) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    if (event.isPrimary === false) return;

    dragRef.current = {
      pointerId: event.pointerId,
      side,
      pairId,
      startX: event.clientX,
      startY: event.clientY,
      dragging: false,
    };

    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // Pointer capture can fail on older engines; tap-to-pair still works.
    }
  };

  const handleCardPointerMove = (side, pairId, event) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    if (drag.side !== side || drag.pairId !== pairId) return;

    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    if (!drag.dragging && Math.hypot(dx, dy) < DRAG_THRESHOLD) return;

    const start = getAnchor(side, pairId);
    const board = boardRef.current;
    if (!start || !board) return;

    if (!drag.dragging) {
      drag.dragging = true;
      setSelected(null);
    }

    const boardRect = board.getBoundingClientRect();
    let dropTarget = null;
    const under = document.elementFromPoint(event.clientX, event.clientY);
    const targetEl = under?.closest?.("[data-match-side][data-match-pair]");
    if (targetEl) {
      const targetSide = targetEl.getAttribute("data-match-side");
      const targetPair = targetEl.getAttribute("data-match-pair");
      if (
        targetSide &&
        targetPair &&
        targetSide !== side &&
        !matchedIds.has(targetPair)
      ) {
        dropTarget = { side: targetSide, pairId: targetPair };
      }
    }

    setDragLine({
      side,
      pairId,
      x1: start.x,
      y1: start.y,
      x2: event.clientX - boardRect.left,
      y2: event.clientY - boardRect.top,
      dropTarget,
    });
  };

  const handleCardPointerUp = (side, pairId, event) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    dragRef.current = null;

    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      // Ignore engines without pointer capture support.
    }

    if (drag.dragging) {
      const under = document.elementFromPoint(event.clientX, event.clientY);
      const targetEl = under?.closest?.("[data-match-side][data-match-pair]");
      setDragLine(null);

      if (targetEl) {
        const targetSide = targetEl.getAttribute("data-match-side");
        const targetPair = targetEl.getAttribute("data-match-pair");
        if (
          targetSide &&
          targetPair &&
          targetSide !== side &&
          !matchedIds.has(targetPair)
        ) {
          attemptMatch(side, pairId, targetSide, targetPair);
        }
      }
      return;
    }

    setDragLine(null);
    handleTap(side, pairId);
  };

  const handleCardPointerCancel = (event) => {
    const drag = dragRef.current;
    if (drag && drag.pointerId !== event.pointerId) return;
    dragRef.current = null;
    setDragLine(null);
  };

  const handleSave = () => {
    if (!result || savedDate) return;
    const name = playerName.trim();
    if (!name) return;

    const entry = {
      name,
      score: result.score,
      time: result.seconds,
      moves: result.wrongAttempts,
      accuracy: result.accuracy,
      date: new Date().toISOString(),
    };
    addScore(entry);
    setSavedDate(entry.date);
    playSound("levelUp");
  };

  if (phase === "result" && result) {
    const highlightIndex = savedDate
      ? scores.findIndex((entry) => entry.date === savedDate)
      : -1;

    return (
      <ResultScreen
        result={result}
        rounds={rounds}
        scores={scores}
        playerName={playerName}
        onPlayerNameChange={setPlayerName}
        onSave={handleSave}
        savedDate={savedDate}
        highlightIndex={highlightIndex}
        onReplay={startGame}
        onExit={handleExit}
      />
    );
  }

  if (phase !== "playing" || rounds.length === 0) {
    return <BriefingScreen onStart={startGame} onBack={handleExit} />;
  }

  const dropTarget = dragLine?.dropTarget ?? null;
  const totalPairs = rounds.length;
  const rowStyle = {
    gridTemplateRows: `repeat(${Math.max(totalPairs, 1)}, minmax(0, 1fr))`,
  };

  const renderCard = (side, pairId, orderIndex) => {
    const figure = figureById.get(pairId);
    if (!figure) return null;

    const isLeft = side === "left";
    const isMatched = matchedIds.has(pairId);
    const isSelected =
      selected?.side === side && selected?.pairId === pairId;
    const isWrong = Boolean(
      wrongFlash?.ids.includes(`${side}:${pairId}`),
    );
    const isDropTarget =
      dropTarget?.side === side && dropTarget?.pairId === pairId;

    let stateClass =
      "border-amber-300/15 bg-amber-400/[0.06] text-amber-50 active:bg-amber-400/15";
    if (isLeft) {
      stateClass =
        "border-amber-300/15 bg-amber-400/[0.06] text-amber-50 active:bg-amber-400/15";
    } else {
      stateClass =
        "border-sky-300/15 bg-sky-400/[0.06] text-sky-50 active:bg-sky-400/15";
    }
    if (isSelected) {
      stateClass =
        "border-amber-300/80 bg-amber-400/15 text-white ring-2 ring-amber-300/30";
    } else if (isDropTarget) {
      stateClass =
        "border-sky-300/80 bg-sky-400/15 text-white ring-2 ring-sky-300/30";
    } else if (isWrong) {
      stateClass = "border-rose-400/70 bg-rose-500/20 text-rose-50";
    } else if (isMatched) {
      stateClass = "border-emerald-300/40 bg-emerald-500/15 text-emerald-50";
    }

    return (
      <button
        key={`${side}-${pairId}`}
        ref={(node) => registerCardRef(side, pairId, node)}
        type="button"
        data-match-side={side}
        data-match-pair={pairId}
        disabled={isMatched}
        aria-pressed={isSelected}
        aria-label={
          isLeft
            ? `အရိပ်အမြွက် ${toMyanmarDigits(orderIndex + 1)} — ${figure.shortMatchClue}`
            : `ပုဂ္ဂိုလ်အမည် — ${figure.name}`
        }
        onPointerDown={(event) =>
          handleCardPointerDown(side, pairId, event)
        }
        onPointerMove={(event) =>
          handleCardPointerMove(side, pairId, event)
        }
        onPointerUp={(event) => handleCardPointerUp(side, pairId, event)}
        onPointerCancel={handleCardPointerCancel}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            handleTap(side, pairId);
          }
        }}
        className={`magway-drag-surface relative flex h-full min-h-11 w-full items-center gap-2 overflow-hidden rounded-2xl border px-2.5 py-1.5 text-left transition-all duration-200 sm:gap-2.5 sm:px-3 sm:py-2 ${
          isMatched ? "cursor-default" : "cursor-grab"
        } ${stateClass}`}
      >
        {isLeft ? (
          <span
            aria-hidden="true"
            className={`inline-flex size-7 shrink-0 items-center justify-center rounded-lg border text-[10px] font-black ${
              isMatched
                ? "border-emerald-300/30 bg-emerald-400/15 text-emerald-200"
                : "border-amber-300/20 bg-amber-400/10 text-amber-200"
            }`}
          >
            {isMatched ? (
              <CheckCircle2 className="size-4" />
            ) : (
              toMyanmarDigits(orderIndex + 1)
            )}
          </span>
        ) : null}

        <span
          className={`min-w-0 flex-1 line-clamp-2 ${
            isLeft
              ? "text-[11px] font-bold leading-[1.5] sm:text-xs sm:leading-5 lg:text-[13px]"
              : "text-[11px] font-black leading-[1.5] sm:text-xs sm:leading-5 lg:text-[13px]"
          }`}
        >
          {isLeft ? figure.shortMatchClue : figure.name}
        </span>

        {isMatched ? (
          <CheckCircle2
            aria-hidden="true"
            className="size-4 shrink-0 text-emerald-300"
          />
        ) : (
          <GripVertical
            aria-hidden="true"
            className="size-4 shrink-0 opacity-25"
          />
        )}
      </button>
    );
  };

  return (
    <div className="relative flex h-screen w-full flex-col overflow-hidden bg-[#020617] text-white select-none">
      <div className="pointer-events-none absolute -top-28 left-1/3 size-80 rounded-full bg-amber-500/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-28 right-1/4 size-80 rounded-full bg-sky-500/10 blur-3xl" />

      <header className="relative z-10 mx-auto flex w-full max-w-6xl shrink-0 items-center justify-between gap-2 px-3 pb-2 pt-3 sm:gap-4 sm:px-5 sm:pt-4">
        <button
          type="button"
          onClick={handleExit}
          className="inline-flex size-12 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-slate-200 transition-all active:scale-95"
          aria-label="မီနူးသို့ ပြန်သွားရန်"
        >
          <ArrowLeft className="size-5" aria-hidden="true" />
        </button>

        <div className="min-w-0 flex-1 text-center">
          <p className="text-[8px] font-black uppercase tracking-[0.3em] text-amber-300/80 sm:text-[9px]">
            Magway Link &amp; Match
          </p>
          <h1 className="truncate text-sm font-black text-white sm:text-base md:text-lg">
            မကွေး လိုက်ဖက်တွဲခြင်း
          </h1>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <div
            className="inline-flex min-h-12 items-center gap-1.5 rounded-2xl border border-white/10 bg-slate-950/50 px-2.5 font-mono text-sm font-black text-slate-100 sm:px-4 sm:text-base"
            aria-label={`ကြာချိန် ${elapsedSeconds} စက္ကန့်`}
          >
            <Timer className="size-4 text-sky-300" aria-hidden="true" />
            <span>{formatClock(elapsedSeconds)}</span>
          </div>

          <div
            className="inline-flex min-h-12 items-center gap-1.5 rounded-2xl border border-amber-300/20 bg-amber-400/10 px-2.5 text-sm font-black text-amber-100 sm:px-4 sm:text-base"
            aria-label={`တွဲမှန်မှု ${matchedIds.size} / ${totalPairs}`}
          >
            <Target className="size-4 text-amber-300" aria-hidden="true" />
            <span>
              {toMyanmarDigits(matchedIds.size)}/{toMyanmarDigits(totalPairs)}
            </span>
          </div>
        </div>
      </header>

      <div className="relative z-10 mx-auto flex w-full max-w-6xl shrink-0 gap-1.5 px-3 pb-2 sm:px-5">
        {rounds.map((round) => (
          <span
            key={round.id}
            className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${
              matchedIds.has(round.id) ? "bg-emerald-400" : "bg-white/10"
            }`}
          />
        ))}
      </div>

      <main className="relative z-10 mx-auto flex min-h-0 w-full max-w-6xl flex-1 flex-col px-3 pb-3 sm:px-5 sm:pb-4">
        <div className="flex shrink-0 items-center justify-between gap-2 pb-1.5 text-[11px] font-bold text-slate-400">
          <p className="min-w-0 truncate">
            အရိပ်အမြွက်နှင့် အမည်ကို နှိပ်၍သော်လည်းကောင်း၊ ဆွဲယူ၍သော်လည်းကောင်း
            ချိတ်ဆက်ပါ
          </p>
          {wrongAttempts > 0 ? (
            <span className="shrink-0 rounded-full border border-rose-300/20 bg-rose-400/10 px-2.5 py-1 text-[10px] font-black text-rose-200">
              မှားမှု {toMyanmarDigits(wrongAttempts)}
            </span>
          ) : null}
        </div>

        <div
          ref={boardRef}
          className="relative grid min-h-0 flex-1 grid-cols-2 gap-2 sm:gap-4 lg:gap-7"
        >
          <svg
            className="pointer-events-none absolute inset-0 z-20 h-full w-full overflow-visible"
            aria-hidden="true"
          >
            {connections.map((connection) => (
              <g key={connection.id}>
                <line
                  x1={connection.x1}
                  y1={connection.y1}
                  x2={connection.x2}
                  y2={connection.y2}
                  stroke="#fbbf24"
                  strokeOpacity="0.9"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  style={{
                    filter: "drop-shadow(0 0 6px rgba(251, 191, 36, 0.55))",
                  }}
                />
                <circle
                  cx={connection.x1}
                  cy={connection.y1}
                  r="4"
                  fill="#fde68a"
                />
                <circle
                  cx={connection.x2}
                  cy={connection.y2}
                  r="4"
                  fill="#fde68a"
                />
              </g>
            ))}
            {dragLine ? (
              <>
                <line
                  x1={dragLine.x1}
                  y1={dragLine.y1}
                  x2={dragLine.x2}
                  y2={dragLine.y2}
                  stroke="#fde68a"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  strokeDasharray="9 7"
                />
                <circle
                  cx={dragLine.x1}
                  cy={dragLine.y1}
                  r="5"
                  fill="#fef3c7"
                />
                <circle
                  cx={dragLine.x2}
                  cy={dragLine.y2}
                  r="5"
                  fill="#fde68a"
                />
              </>
            ) : null}
          </svg>

          <div className="flex min-h-0 flex-col gap-2">
            <div className="flex h-5 shrink-0 items-center justify-between px-0.5">
              <p className="text-[10px] font-black text-amber-200/80">
                အရိပ်အမြွက်
              </p>
              <span className="text-[9px] font-bold text-slate-500">
                ဘယ်ဘက်
              </span>
            </div>
            <div
              className="grid min-h-0 flex-1 gap-2 sm:gap-2.5"
              style={rowStyle}
            >
              {leftOrder.map((pairId, index) =>
                renderCard("left", pairId, index),
              )}
            </div>
          </div>

          <div className="flex min-h-0 flex-col gap-2">
            <div className="flex h-5 shrink-0 items-center justify-between px-0.5">
              <span className="text-[9px] font-bold text-slate-500">
                ညာဘက်
              </span>
              <p className="text-[10px] font-black text-sky-200/80">
                ပုဂ္ဂိုလ်အမည်
              </p>
            </div>
            <div
              className="grid min-h-0 flex-1 gap-2 sm:gap-2.5"
              style={rowStyle}
            >
              {rightOrder.map((pairId, index) =>
                renderCard("right", pairId, index),
              )}
            </div>
          </div>
        </div>
      </main>

      {/* Fact toast: pointer-events-none so it never blocks the next match */}
      <AnimatePresence>
        {toastFigure ? (
          <motion.div
            key="fact-toast"
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            className="pointer-events-none fixed inset-x-3 bottom-3 z-30 mx-auto flex max-w-xl items-start gap-3 rounded-2xl border border-amber-300/25 bg-slate-900/95 p-3 text-left shadow-2xl shadow-black/50 backdrop-blur-xl sm:bottom-4 sm:p-3.5"
            role="status"
            aria-live="polite"
          >
            <div className="h-16 w-16 shrink-0 overflow-hidden rounded-2xl border border-amber-200/20 sm:h-20 sm:w-20">
              <FigureAvatar
                figure={toastFigure}
                objectPosition="center top"
                showBadge={false}
              />
            </div>
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1.5 text-[10px] font-black text-amber-300">
                <Sparkles className="size-3.5" aria-hidden="true" />
                ထူးချွန်မှု
              </p>
              <p className="mt-0.5 text-xs font-black leading-5 text-white">
                {toastFigure.name}
              </p>
              <p className="mt-0.5 line-clamp-3 text-[11px] font-medium leading-5 text-slate-300">
                {toastFigure.achievement}
              </p>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
