import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  Eye,
  Fingerprint,
  Layers,
  Lightbulb,
  LockKeyhole,
  MapPin,
  Play,
  RotateCcw,
  Sparkles,
  Timer,
  Trophy,
  XCircle,
} from "lucide-react";
import FigureAvatar from "../../components/magway/FigureAvatar";
import Top10Panel from "../../components/magway/Top10Panel";
import TouchNameEntry from "../../components/magway/TouchNameEntry";
import { useTop10 } from "../../hooks/useTop10";
import {
  MAGWAY_CONNECTION_LABELS,
  MAGWAY_DISTRICT_IDS,
  MAGWAY_SOUNDS,
  MAGWAY_STORAGE_KEYS,
  MAGWAY_WHO_AM_I_ROUND_OPTIONS,
  MAGWAY_WHO_AM_I_STAGES,
} from "../../data/magwayMeta";
import {
  MAGWAY_FIGURES,
  buildNameOptions,
  createGuestName,
  getFigureArtworkSource,
  getWhoAmIScore,
  pickDistrictCoverageRound,
  toMyanmarDigits,
} from "../../utils/magway";
import { qualifiesForTop10, readTop10 } from "../../utils/top10";
import { vibrate } from "../../utils/haptics";
import { playSound, stopSound } from "../../utils/sound";

const TILE_INDEXES = Array.from({ length: 9 }, (_, index) => index);
const LAST_STAGE_INDEX = MAGWAY_WHO_AM_I_STAGES.length - 1;
const FACE_REGION_TILES = new Set([1, 3, 4, 5]);
const FACE_REGION_WEIGHT = 4;
const CORNER_TILE_WEIGHT = 1;
const OPENING_TILE_COUNT = 3;

function pickWeightedTileOrder(rng = Math.random) {
  const remaining = [...TILE_INDEXES];
  const order = [];

  while (remaining.length > 0) {
    const weights = remaining.map((tileIndex) =>
      FACE_REGION_TILES.has(tileIndex)
        ? FACE_REGION_WEIGHT
        : CORNER_TILE_WEIGHT,
    );
    const totalWeight = weights.reduce((sum, weight) => sum + weight, 0);
    let threshold = rng() * totalWeight;
    let chosenPosition = remaining.length - 1;

    for (let i = 0; i < remaining.length; i += 1) {
      threshold -= weights[i];
      if (threshold < 0) {
        chosenPosition = i;
        break;
      }
    }

    order.push(remaining.splice(chosenPosition, 1)[0]);
  }

  const openingHasFaceTile = order
    .slice(0, OPENING_TILE_COUNT)
    .some((tileIndex) => FACE_REGION_TILES.has(tileIndex));

  if (!openingHasFaceTile) {
    const facePosition = order.findIndex(
      (tileIndex, index) =>
        index >= OPENING_TILE_COUNT && FACE_REGION_TILES.has(tileIndex),
    );
    if (facePosition !== -1) {
      const swapPosition = Math.floor(rng() * OPENING_TILE_COUNT);
      [order[swapPosition], order[facePosition]] = [
        order[facePosition],
        order[swapPosition],
      ];
    }
  }

  return order;
}

function hasYearDigits(era) {
  return /[0-9၀-၉]{4}/.test(String(era ?? ""));
}

const formatClock = (seconds) => {
  const safe = Math.max(0, Math.floor(Number(seconds) || 0));
  const minutes = Math.floor(safe / 60);
  const rest = safe % 60;
  return `${toMyanmarDigits(String(minutes).padStart(2, "0"))}:${toMyanmarDigits(
    String(rest).padStart(2, "0"),
  )}`;
};

function BriefingScreen({ roundCount, onSelectRound, onStart, onBack }) {
  return (
    <div className="relative flex h-screen supports-[height:100dvh]:h-dvh w-full flex-col overflow-hidden bg-[#020617] text-white">
      <div className="pointer-events-none absolute -top-24 left-1/4 size-72 rounded-full bg-fuchsia-500/10 blur-3xl sm:size-96" />
      <div className="pointer-events-none absolute -bottom-24 right-1/4 size-72 rounded-full bg-amber-500/10 blur-3xl sm:size-96" />

      <div className="relative z-10 min-h-0 flex-1 overflow-y-auto overscroll-contain no-scrollbar px-3 pb-[max(1rem,env(safe-area-inset-bottom))] pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-6 sm:py-6">
        <div className="mx-auto flex min-h-full w-full max-w-3xl flex-col justify-center">
          <header className="mb-3 flex items-center justify-between gap-2 sm:mb-4 sm:gap-3">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex min-h-11 shrink-0 touch-manipulation items-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-3 text-xs font-black text-slate-200 transition-all active:scale-95 sm:min-h-12 sm:px-3.5"
              aria-label="မီနူးသို့ ပြန်ရန်"
            >
              <ArrowLeft className="size-5" aria-hidden="true" />
              <span className="hidden sm:inline">မီနူးသို့ ပြန်ရန်</span>
            </button>
            <span className="inline-flex min-h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-fuchsia-300/20 bg-fuchsia-400/10 px-3 text-[10px] font-black uppercase tracking-[0.2em] text-fuchsia-200 sm:min-h-10 sm:px-3.5">
              <Fingerprint className="size-3.5" aria-hidden="true" />
              Who Am I?
            </span>
          </header>

          <section className="rounded-[1.75rem] border border-white/10 bg-white/[0.05] p-4 shadow-2xl backdrop-blur-2xl sm:rounded-[2.5rem] sm:p-8">
            <div className="flex items-center gap-3.5 sm:gap-4">
              <div className="inline-flex size-14 shrink-0 items-center justify-center rounded-[1.25rem] border border-fuchsia-200/25 bg-linear-to-br from-fuchsia-500 to-purple-700 text-white shadow-xl shadow-fuchsia-950/30 sm:size-16 sm:rounded-[1.5rem]">
                <Fingerprint className="size-7 sm:size-8" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-[9px] font-black uppercase tracking-[0.28em] text-fuchsia-300/80 sm:text-[10px] sm:tracking-[0.3em]">
                  Magway Prominent Figures
                </p>
                <h1 className="mt-1 text-2xl font-black leading-snug text-white sm:text-4xl">
                  ငါ ဘယ်သူလဲ?
                </h1>
              </div>
            </div>

            <p className="mt-3.5 text-[13px] font-bold leading-6 text-slate-300 sm:mt-4 sm:text-sm sm:leading-7">
              လျှို့ဝှက်ပုံအစိတ်အပိုင်းများနှင့် အရိပ်အမြွက်များကို ကြည့်၍
              မကွေးတိုင်း၏ ထင်ရှားပုဂ္ဂိုလ်ကို ခန့်မှန်းပါ။ အရိပ်အမြွက် နည်းလေ
              ရမှတ်များလေဖြစ်သည်။
            </p>

            <div className="mt-4 sm:mt-5">
              <p className="text-xs font-black text-slate-200">
                ကစားမည့် ပုဂ္ဂိုလ် အရေအတွက် ရွေးပါ
              </p>
              <div
                className="mt-2 grid grid-cols-2 gap-2 sm:mt-2.5 sm:gap-2.5"
                role="group"
                aria-label="ပွဲအရေအတွက် ရွေးချယ်စရာများ"
              >
                {MAGWAY_WHO_AM_I_ROUND_OPTIONS.map((option) => {
                  const isActive = roundCount === option;
                  return (
                    <button
                      key={option}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => onSelectRound(option)}
                      className={`flex min-h-20 touch-manipulation flex-col items-center justify-center gap-0.5 rounded-2xl border px-2.5 py-2.5 text-center transition-all active:scale-[0.98] sm:min-h-24 sm:gap-1 sm:px-3 sm:py-3 ${
                        isActive
                          ? "border-amber-300/60 bg-amber-400/15 text-amber-100 shadow-lg shadow-amber-950/30"
                          : "border-white/10 bg-slate-950/40 text-slate-300"
                      }`}
                    >
                      <span className="font-mono text-2xl font-black leading-none sm:text-3xl">
                        {toMyanmarDigits(option)}
                      </span>
                      <span className="text-[11px] font-black leading-snug">
                        ပတ်
                      </span>
                      <span className="text-[10px] font-bold leading-snug text-slate-400">
                        အများဆုံး {toMyanmarDigits(option * getWhoAmIScore(0))}{" "}
                        မှတ်
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-4">
              <p className="text-xs font-black text-slate-200">
                ရမှတ်စည်းမျဉ်း
              </p>
              <div className="mt-2 grid grid-cols-3 gap-1.5 sm:mt-2.5 sm:gap-2">
                {MAGWAY_WHO_AM_I_STAGES.map((stageItem, index) => (
                  <div
                    key={stageItem.stage}
                    className="rounded-2xl border border-white/10 bg-slate-950/40 px-2 py-2.5 text-center sm:p-3 sm:text-left"
                  >
                    <div className="flex flex-col items-center gap-1 sm:flex-row sm:justify-between sm:gap-2">
                      <span className="font-mono text-base font-black leading-tight text-amber-200 sm:text-lg">
                        {toMyanmarDigits(stageItem.points)}
                      </span>
                      <span className="whitespace-nowrap rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[9px] font-bold leading-snug text-slate-300">
                        ကွက် {toMyanmarDigits(stageItem.revealedTiles)}/
                        {toMyanmarDigits(TILE_INDEXES.length)}
                      </span>
                    </div>
                    <p className="mt-1 text-[10px] font-medium leading-4 text-slate-400 sm:hidden">
                      သဲလွန်စ {toMyanmarDigits(index + 1)} ခု
                    </p>
                    <p className="mt-1.5 hidden text-[11px] font-medium leading-5 text-slate-400 sm:block">
                      အရိပ်အမြွက် {toMyanmarDigits(index + 1)} ခု မြင်ရစဉ်
                      ဖြေလျှင် {toMyanmarDigits(stageItem.points)} မှတ်
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-3.5 flex items-start gap-2.5 rounded-2xl border border-amber-300/15 bg-amber-400/[0.06] px-3 py-2.5 text-[11px] font-bold leading-5 text-amber-100/85 sm:mt-4 sm:px-3.5 sm:py-3">
              <Eye
                className="mt-0.5 size-4 shrink-0 text-amber-300"
                aria-hidden="true"
              />
              <span>
                ပုံအကွက်များတွင် အမည် သို့မဟုတ် အတိုကောက် မပါဝင်ဘဲ
                လျှို့ဝှက်သရုပ်ဖော်ပုံသာ ပြသထားသည်။ အဖြေရွေးပြီးမှသာ အမည်နှင့်
                အချက်အလက်များ ပေါ်လာမည်။
              </span>
            </div>

            <button
              type="button"
              onClick={onStart}
              className="mt-4 inline-flex min-h-14 w-full touch-manipulation items-center justify-center gap-2.5 rounded-2xl bg-linear-to-r from-amber-400 to-yellow-500 px-5 py-3.5 text-base font-black text-slate-950 shadow-xl shadow-amber-950/30 transition-all active:scale-[0.98] sm:mt-6 sm:min-h-15 sm:py-4 sm:text-lg"
            >
              <Play className="size-5" aria-hidden="true" />
              {toMyanmarDigits(roundCount)} ပတ် စတင်မည်
            </button>
          </section>
        </div>
      </div>
    </div>
  );
}

function ResultScreen({
  result,
  history,
  scores,
  playerName,
  onPlayerNameChange,
  onSave,
  savedDate,
  highlightIndex,
  onReplay,
  onChangeRounds,
  onExit,
}) {
  const saved = Boolean(savedDate);
  const showSaveForm = result.topScore && !saved;

  let headline = "ထပ်ကြိုးစားကြည့်ပါ!";
  if (result.accuracy === 100) headline = "အားလုံး မှန်ကန်သည်!";
  else if (result.accuracy >= 70) headline = "ကောင်းသော ကစားပွဲဖြစ်သည်!";

  return (
    <div className="relative flex h-screen supports-[height:100dvh]:h-dvh w-full flex-col overflow-hidden bg-[#020617] text-white">
      <div className="pointer-events-none absolute -top-24 right-0 size-72 rounded-full bg-fuchsia-500/10 blur-3xl sm:size-96" />
      <div className="pointer-events-none absolute -bottom-24 left-0 size-72 rounded-full bg-amber-500/10 blur-3xl sm:size-96" />

      <div className="relative z-10 min-h-0 flex-1 overflow-y-auto overscroll-contain no-scrollbar px-3 pb-[max(1rem,env(safe-area-inset-bottom))] pt-[max(0.75rem,env(safe-area-inset-top))] sm:px-5 sm:py-6">
        <div className="mx-auto w-full max-w-3xl">
          <header className="mb-3 flex items-center justify-between gap-2 sm:mb-4 sm:gap-3">
            <button
              type="button"
              onClick={onExit}
              className="inline-flex size-11 shrink-0 touch-manipulation items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-slate-200 transition-all active:scale-95 sm:size-12"
              aria-label="မီနူးသို့ ပြန်သွားရန်"
            >
              <ArrowLeft className="size-5" aria-hidden="true" />
            </button>
            <div className="min-w-0 text-center">
              <p className="hidden text-[9px] font-black uppercase tracking-[0.3em] text-fuchsia-300/80 sm:block">
                Magway Who Am I?
              </p>
              <h1 className="truncate py-0.5 text-base font-black leading-snug text-white sm:text-xl">
                ကစားပွဲ ပြီးဆုံးပါပြီ
              </h1>
            </div>
            <div className="size-11 shrink-0 sm:size-12" aria-hidden="true" />
          </header>

          <section className="rounded-[1.75rem] border border-white/10 bg-white/[0.05] p-4 text-center shadow-2xl backdrop-blur-2xl sm:rounded-[2.5rem] sm:p-7">
            <div className="mx-auto inline-flex size-14 items-center justify-center rounded-full border border-amber-300/30 bg-linear-to-b from-amber-400 to-yellow-600 text-slate-950 shadow-[0_0_36px_rgba(245,158,11,0.32)] sm:size-20">
              <Trophy className="size-7 sm:size-10" aria-hidden="true" />
            </div>

            <p className="mt-2.5 text-[9px] font-black uppercase tracking-[0.28em] text-amber-300/80 sm:mt-3 sm:text-[10px] sm:tracking-[0.3em]">
              Who Am I? Complete
            </p>
            <h2 className="mt-1 text-xl font-black leading-snug text-white sm:text-4xl">
              {headline}
            </h2>

            <p className="mt-2.5 font-mono text-4xl font-black text-amber-300 sm:mt-3 sm:text-6xl">
              {toMyanmarDigits(result.score.toLocaleString("en-US"))}
            </p>
            <p className="mt-1 text-[10px] font-bold leading-snug text-slate-500">
              ရမှတ် ({toMyanmarDigits(result.roundCount)} ပတ်)
            </p>

            <div className="mt-4 grid grid-cols-3 gap-1.5 sm:mt-5 sm:gap-2.5">
              <div className="rounded-2xl border border-white/10 bg-slate-950/40 px-1.5 py-2.5 sm:px-2 sm:py-3.5">
                <p className="text-[10px] font-black leading-snug text-slate-500">
                  မှန်ကန်မှု
                </p>
                <p className="mt-1 font-mono text-base font-black text-emerald-300 sm:text-2xl">
                  {toMyanmarDigits(result.correctCount)}
                  <span className="text-xs text-slate-500">
                    /{toMyanmarDigits(result.total)}
                  </span>
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-slate-950/40 px-1.5 py-2.5 sm:px-2 sm:py-3.5">
                <p className="text-[10px] font-black leading-snug text-slate-500">
                  တိကျမှု
                </p>
                <p className="mt-1 font-mono text-base font-black text-amber-300 sm:text-2xl">
                  {toMyanmarDigits(result.accuracy)}%
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-slate-950/40 px-1.5 py-2.5 sm:px-2 sm:py-3.5">
                <p className="text-[10px] font-black leading-snug text-slate-500">
                  အချိန်
                </p>
                <p className="mt-1 font-mono text-base font-black text-sky-300 sm:text-2xl">
                  {formatClock(result.seconds)}
                </p>
              </div>
            </div>

            {showSaveForm ? (
              <div className="mt-4 space-y-3 text-left sm:mt-5">
                <TouchNameEntry
                  value={playerName}
                  onChange={onPlayerNameChange}
                />
                <button
                  type="button"
                  onClick={onSave}
                  disabled={!playerName.trim()}
                  className="inline-flex min-h-12 w-full touch-manipulation items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-4 py-3 text-sm font-black text-white shadow-lg shadow-emerald-950/30 transition-all active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 sm:min-h-14"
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
              title={`အကောင်းဆုံး ၁၀ ဦး — ${toMyanmarDigits(result.roundCount)} ပတ်`}
              highlightIndex={highlightIndex}
            />
          </div>

          <section className="mt-3 rounded-[1.75rem] border border-white/10 bg-slate-900/50 p-3 backdrop-blur-xl sm:rounded-[2rem] sm:p-5">
            <div className="mb-2.5 flex items-center gap-2 px-1 sm:mb-3">
              <Sparkles className="size-4 text-amber-300" aria-hidden="true" />
              <h3 className="text-xs font-black leading-snug text-slate-200">
                အဖြေများ ပြန်လည်ကြည့်ရှုခြင်း
              </h3>
            </div>
            <ol className="space-y-2">
              {history.map((entry, index) => {
                const stageItem =
                  MAGWAY_WHO_AM_I_STAGES[entry.stage] ??
                  MAGWAY_WHO_AM_I_STAGES[LAST_STAGE_INDEX];
                return (
                  <li
                    key={`${entry.figure.id}-${index}`}
                    className="flex items-start gap-2.5 rounded-2xl border border-white/5 bg-slate-950/40 p-2.5 sm:gap-3 sm:p-3"
                  >
                    <span
                      className={`mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-xl border sm:size-9 ${
                        entry.correct
                          ? "border-emerald-300/30 bg-emerald-400/15 text-emerald-300"
                          : "border-rose-300/30 bg-rose-400/15 text-rose-300"
                      }`}
                    >
                      {entry.correct ? (
                        <CheckCircle2 className="size-4" aria-hidden="true" />
                      ) : (
                        <XCircle className="size-4" aria-hidden="true" />
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="break-words text-sm font-black leading-6 text-white">
                        {entry.figure.name}
                      </p>
                      <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-bold leading-5 text-slate-400">
                        <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[9px] font-black leading-snug text-slate-300">
                          အရိပ်အမြွက် {toMyanmarDigits(entry.stage + 1)}
                        </span>
                        <span
                          className={`break-words ${
                            entry.correct ? "text-emerald-300" : "text-rose-300"
                          }`}
                        >
                          {entry.correct
                            ? `+${toMyanmarDigits(entry.points)} မှတ်`
                            : `မှားသွားသည် — ${entry.selectedName}`}
                        </span>
                      </p>
                    </div>
                    <span className="mt-1 shrink-0 font-mono text-xs font-black text-amber-200/80">
                      {toMyanmarDigits(stageItem.points)}
                    </span>
                  </li>
                );
              })}
            </ol>
          </section>

          <div className="mt-4 grid grid-cols-1 gap-2.5 pb-2 sm:grid-cols-2 sm:gap-3 sm:pb-4">
            <button
              type="button"
              onClick={onReplay}
              className="inline-flex min-h-12 touch-manipulation items-center justify-center gap-2 rounded-2xl bg-linear-to-r from-amber-400 to-yellow-500 px-4 py-3 text-sm font-black text-slate-950 shadow-lg shadow-amber-950/30 transition-all active:scale-[0.98] sm:min-h-14"
            >
              <RotateCcw className="size-4.5" aria-hidden="true" />
              ထပ်မံကစားမည် ({toMyanmarDigits(result.roundCount)} ပတ်)
            </button>
            <button
              type="button"
              onClick={onChangeRounds}
              className="inline-flex min-h-12 touch-manipulation items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-black text-slate-200 transition-all active:scale-[0.98] sm:min-h-14"
            >
              <Layers className="size-4.5" aria-hidden="true" />
              ပတ်အရေအတွက် ပြောင်းရန်
            </button>
            <button
              type="button"
              onClick={onExit}
              className="inline-flex min-h-12 touch-manipulation items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-black text-slate-200 transition-all active:scale-[0.98] sm:col-span-2 sm:min-h-14"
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

export default function MagwayWhoAmIGame({ onBack }) {
  const [phase, setPhase] = useState("briefing");
  const [roundCount, setRoundCount] = useState(
    MAGWAY_WHO_AM_I_ROUND_OPTIONS[0],
  );
  const [preparedRounds, setPreparedRounds] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [stage, setStage] = useState(0);
  const [answered, setAnswered] = useState(null);
  const [history, setHistory] = useState([]);
  const [score, setScore] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [result, setResult] = useState(null);
  const [playerName, setPlayerName] = useState(() => createGuestName());
  const [savedDate, setSavedDate] = useState(null);

  const startedAtRef = useRef(0);
  const mainScrollRef = useRef(null);
  const revealRef = useRef(null);

  const storageKey =
    MAGWAY_STORAGE_KEYS.whoAmI[String(roundCount)] ??
    MAGWAY_STORAGE_KEYS.whoAmI[String(MAGWAY_WHO_AM_I_ROUND_OPTIONS[0])];
  const { scores, addScore } = useTop10(storageKey);

  const currentRound = preparedRounds[currentIndex] ?? null;
  const currentFigure = currentRound?.figure ?? null;
  const isLastRound = currentIndex >= preparedRounds.length - 1;
  const stageConfig = MAGWAY_WHO_AM_I_STAGES[Math.min(stage, LAST_STAGE_INDEX)];
  const nextStage =
    stage < LAST_STAGE_INDEX ? MAGWAY_WHO_AM_I_STAGES[stage + 1] : null;
  const currentPoints = getWhoAmIScore(stage);

  const revealedTileCount = answered
    ? TILE_INDEXES.length
    : stageConfig.revealedTiles;
  const revealedTileSet = useMemo(
    () => new Set((currentRound?.tileOrder ?? []).slice(0, revealedTileCount)),
    [currentRound, revealedTileCount],
  );

  const artworkSrc = useMemo(
    () =>
      currentFigure
        ? getFigureArtworkSource(currentFigure, { conceal: true })
        : null,
    [currentFigure],
  );

  // Stop music when leaving the component entirely.
  useEffect(
    () => () => {
      stopSound(MAGWAY_SOUNDS.whoAmIMusic);
    },
    [],
  );

  // Elapsed time while a game is in progress.
  useEffect(() => {
    if (phase !== "playing") return undefined;
    const timer = setInterval(() => {
      setElapsedSeconds(
        Math.max(0, Math.floor((Date.now() - startedAtRef.current) / 1000)),
      );
    }, 400);
    return () => clearInterval(timer);
  }, [phase]);

  // Ensure mobile users see the revealed answer card immediately.
  useEffect(() => {
    if (phase !== "playing" || !answered) return;
    revealRef.current?.scrollIntoView?.({
      behavior: "smooth",
      block: "nearest",
    });
  }, [answered, phase]);

  // Reset mobile scroll position at the start of each new round.
  useEffect(() => {
    if (phase !== "playing") return;
    mainScrollRef.current?.scrollTo?.({ top: 0, behavior: "smooth" });
  }, [currentIndex, phase]);

  const handleExit = () => {
    stopSound(MAGWAY_SOUNDS.whoAmIMusic);
    onBack();
  };

  const startGame = () => {
    const figures = pickDistrictCoverageRound(
      MAGWAY_FIGURES,
      MAGWAY_DISTRICT_IDS,
      roundCount,
    );
    if (figures.length === 0) return;

    const prepared = figures.map((figure) => ({
      figure,
      options: buildNameOptions(figure, MAGWAY_FIGURES, 3),
      tileOrder: pickWeightedTileOrder(),
    }));

    startedAtRef.current = Date.now();
    setPreparedRounds(prepared);
    setCurrentIndex(0);
    setStage(0);
    setAnswered(null);
    setHistory([]);
    setScore(0);
    setElapsedSeconds(0);
    setResult(null);
    setPlayerName(createGuestName());
    setSavedDate(null);
    playSound(MAGWAY_SOUNDS.whoAmIMusic);
    setPhase("playing");
  };

  const revealNextClue = () => {
    if (phase !== "playing" || answered || !nextStage) return;
    setStage((previous) => Math.min(previous + 1, LAST_STAGE_INDEX));
    playSound("move");
    vibrate(10);
  };

  const handleAnswer = (optionName) => {
    if (phase !== "playing" || answered || !currentFigure) return;

    const isCorrect = optionName === currentFigure.name;
    const earned = isCorrect ? getWhoAmIScore(stage) : 0;

    if (isCorrect) {
      setScore((previous) => previous + earned);
      playSound("correct");
      vibrate(20);
    } else {
      playSound("wrong");
      vibrate([40, 60]);
    }

    setAnswered({
      selectedName: optionName,
      correct: isCorrect,
      earned,
      stage,
    });
  };

  const finishGame = (finalHistory) => {
    const total = finalHistory.length;
    const correctCount = finalHistory.filter((entry) => entry.correct).length;
    const totalScore = finalHistory.reduce(
      (sum, entry) => sum + entry.points,
      0,
    );
    const seconds = Math.max(
      1,
      Math.round((Date.now() - startedAtRef.current) / 1000),
    );
    const accuracy = total > 0 ? Math.round((correctCount / total) * 100) : 0;
    const key =
      MAGWAY_STORAGE_KEYS.whoAmI[String(roundCount)] ??
      MAGWAY_STORAGE_KEYS.whoAmI[String(MAGWAY_WHO_AM_I_ROUND_OPTIONS[0])];
    const topScore = qualifiesForTop10(readTop10(key), {
      name: createGuestName(),
      score: totalScore,
      time: seconds,
      moves: total,
      accuracy,
    });

    stopSound(MAGWAY_SOUNDS.whoAmIMusic);
    setResult({
      key,
      roundCount,
      score: totalScore,
      correctCount,
      total,
      seconds,
      accuracy,
      topScore,
    });
    setPlayerName(createGuestName());
    setSavedDate(null);
    setPhase("result");
    if (accuracy >= 80) playSound("yay");
    else playSound("levelUp");
  };

  const handleNext = () => {
    if (!answered || !currentFigure) return;

    const entry = {
      figure: currentFigure,
      stage,
      selectedName: answered.selectedName,
      correct: answered.correct,
      points: answered.earned,
    };
    const nextHistory = [...history, entry];
    setHistory(nextHistory);
    setAnswered(null);

    if (isLastRound) {
      finishGame(nextHistory);
      return;
    }

    setCurrentIndex((previous) => previous + 1);
    setStage(0);
  };

  const handleSave = () => {
    if (!result || savedDate) return;
    const name = playerName.trim();
    if (!name) return;

    const entry = {
      name,
      score: result.score,
      time: result.seconds,
      moves: result.total,
      accuracy: result.accuracy,
      date: new Date().toISOString(),
    };
    addScore(entry);
    setSavedDate(entry.date);
    playSound("levelUp");
  };

  const handleChangeRounds = () => {
    stopSound(MAGWAY_SOUNDS.whoAmIMusic);
    setAnswered(null);
    setHistory([]);
    setResult(null);
    setSavedDate(null);
    setPhase("briefing");
  };

  if (phase === "result" && result) {
    const highlightIndex = savedDate
      ? scores.findIndex((entry) => entry.date === savedDate)
      : -1;

    return (
      <ResultScreen
        result={result}
        history={history}
        scores={scores}
        playerName={playerName}
        onPlayerNameChange={setPlayerName}
        onSave={handleSave}
        savedDate={savedDate}
        highlightIndex={highlightIndex}
        onReplay={startGame}
        onChangeRounds={handleChangeRounds}
        onExit={handleExit}
      />
    );
  }

  if (phase !== "playing" || !currentRound || !currentFigure) {
    return (
      <BriefingScreen
        roundCount={roundCount}
        onSelectRound={setRoundCount}
        onStart={startGame}
        onBack={handleExit}
      />
    );
  }

  const clues = currentFigure.whoAmIClues ?? [];
  const visibleClues = answered ? clues : clues.slice(0, stage + 1);
  const hiddenClueCount = Math.max(0, clues.length - visibleClues.length);
  const totalRounds = preparedRounds.length;
  const connectionLabel =
    MAGWAY_CONNECTION_LABELS[currentFigure.connectionType] ??
    MAGWAY_CONNECTION_LABELS.associated;

  return (
    <div className="relative flex h-screen supports-[height:100dvh]:h-dvh w-full flex-col overflow-hidden bg-[#020617] text-white select-none">
      <div className="pointer-events-none absolute -top-28 left-1/3 size-72 rounded-full bg-fuchsia-500/10 blur-3xl sm:size-80" />
      <div className="pointer-events-none absolute -bottom-28 right-1/4 size-72 rounded-full bg-amber-500/10 blur-3xl sm:size-80" />

      <header className="relative z-10 mx-auto flex w-full max-w-6xl shrink-0 items-center justify-between gap-1.5 px-2.5 pb-1.5 pt-[max(0.625rem,env(safe-area-inset-top))] sm:gap-4 sm:px-5 sm:pb-2 sm:pt-4">
        <button
          type="button"
          onClick={handleExit}
          className="inline-flex size-11 shrink-0 touch-manipulation items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-slate-200 transition-all active:scale-95 sm:size-12"
          aria-label="မီနူးသို့ ပြန်သွားရန်"
        >
          <ArrowLeft className="size-5" aria-hidden="true" />
        </button>

        <div className="min-w-0 flex-1 text-center">
          <p className="hidden text-[9px] font-black uppercase tracking-[0.3em] text-fuchsia-300/80 sm:block">
            Magway Who Am I?
          </p>
          <h1 className="truncate py-0.5 text-sm font-black leading-snug text-white sm:text-base md:text-lg">
            ငါ ဘယ်သူလဲ?
          </h1>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <div
            className="inline-flex min-h-10 items-center gap-1 whitespace-nowrap rounded-xl border border-white/10 bg-slate-950/50 px-2 font-mono text-xs font-black text-slate-100 sm:min-h-12 sm:gap-1.5 sm:rounded-2xl sm:px-4 sm:text-base"
            aria-label={`ကြာချိန် ${elapsedSeconds} စက္ကန့်`}
          >
            <Timer
              className="size-3.5 text-sky-300 sm:size-4"
              aria-hidden="true"
            />
            <span>{formatClock(elapsedSeconds)}</span>
          </div>

          <div
            className="inline-flex min-h-10 items-center gap-1 whitespace-nowrap rounded-xl border border-amber-300/20 bg-amber-400/10 px-2 font-mono text-xs font-black text-amber-100 sm:min-h-12 sm:gap-1.5 sm:rounded-2xl sm:px-4 sm:text-base"
            aria-label={`ရမှတ် ${score}`}
          >
            <Sparkles
              className="size-3.5 text-amber-300 sm:size-4"
              aria-hidden="true"
            />
            <span>{toMyanmarDigits(score)}</span>
          </div>
        </div>
      </header>

      <div className="relative z-10 mx-auto flex w-full max-w-6xl shrink-0 gap-1 px-2.5 pb-2 sm:gap-1.5 sm:px-5">
        {preparedRounds.map((round, index) => {
          let segmentClass = "bg-white/10";
          if (index < currentIndex) {
            segmentClass = history[index]?.correct
              ? "bg-emerald-400"
              : "bg-rose-400";
          } else if (index === currentIndex) {
            if (answered) {
              segmentClass = answered.correct
                ? "bg-emerald-400"
                : "bg-rose-400";
            } else {
              segmentClass = "bg-amber-400";
            }
          }
          return (
            <span
              key={`${round.figure.id}-${index}`}
              className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${segmentClass}`}
            />
          );
        })}
      </div>

      <main
        ref={mainScrollRef}
        className="relative z-10 mx-auto flex min-h-0 w-full max-w-6xl flex-1 flex-col overflow-y-auto overscroll-contain no-scrollbar px-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-5 sm:pb-4 lg:overflow-hidden"
      >
        <div className="grid w-full flex-none grid-cols-1 gap-2.5 sm:gap-3 lg:min-h-0 lg:flex-1 lg:grid-cols-[minmax(300px,420px)_minmax(0,1fr)] lg:gap-4 xl:grid-cols-[minmax(360px,460px)_minmax(0,1fr)] 2xl:grid-cols-[minmax(360px,500px)_minmax(0,1fr)]">
          {/* Concealed artwork tile board */}
          <section className="flex min-h-0 flex-col rounded-[1.5rem] border border-white/10 bg-slate-900/45 p-3 shadow-2xl backdrop-blur-xl sm:rounded-[2rem] sm:p-4 lg:justify-center">
            <div className="mb-2 flex shrink-0 items-center justify-between gap-2 sm:mb-2.5">
              <p className="flex min-w-0 items-center gap-1.5 text-xs font-black leading-snug text-slate-200">
                <Layers
                  className="size-4 shrink-0 text-amber-300"
                  aria-hidden="true"
                />
                <span className="truncate">လျှို့ဝှက် ပုဂ္ဂိုလ်ပုံ</span>
              </p>
              <span className="inline-flex min-h-7 shrink-0 items-center whitespace-nowrap rounded-full border border-white/10 bg-slate-950/50 px-2.5 text-[10px] font-black leading-snug text-slate-300">
                ကွက် {toMyanmarDigits(revealedTileCount)}/
                {toMyanmarDigits(TILE_INDEXES.length)}
              </span>
            </div>

            {/* Side-by-side compact layout on phones, stacked on sm+ */}
            <div className="grid grid-cols-[minmax(0,1fr)_82px] items-center gap-2.5 sm:block">
              <div
                role="img"
                aria-label={
                  answered
                    ? `${currentFigure.era} ခေတ်မှ မကွေးတိုင်း ထင်ရှားပုဂ္ဂိုလ်၏ လျှို့ဝှက်ပုံ`
                    : "လျှို့ဝှက်ထားသော ပုဂ္ဂိုလ်ပုံ — အစိတ်အပိုင်းအချို့သာ ဖော်ပြထားသည်"
                }
                className="relative mx-auto aspect-square w-full max-w-[230px] shrink-0 sm:max-w-[280px] lg:max-w-[min(100%,calc(100dvh_-_336px))]"
              >
                <div className="grid h-full w-full grid-cols-3 grid-rows-3 gap-1 sm:gap-2">
                  {TILE_INDEXES.map((tileIndex) => {
                    const isRevealed = revealedTileSet.has(tileIndex);
                    const col = tileIndex % 3;
                    const row = Math.floor(tileIndex / 3);

                    return (
                      <div
                        key={tileIndex}
                        className={`relative min-h-0 min-w-0 overflow-hidden rounded-lg border transition-colors duration-300 sm:rounded-xl ${
                          isRevealed
                            ? "border-amber-300/25 bg-slate-950"
                            : "border-white/10 bg-slate-950/80"
                        }`}
                      >
                        {isRevealed && artworkSrc ? (
                          <img
                            src={artworkSrc}
                            alt=""
                            aria-hidden="true"
                            draggable={false}
                            className="pointer-events-none absolute max-w-none select-none"
                            style={{
                              width: "300%",
                              height: "300%",
                              left: `${-col * 100}%`,
                              top: `${-row * 100}%`,
                              objectFit: "cover",
                              objectPosition: "center 25%",
                            }}
                          />
                        ) : (
                          <div
                            aria-hidden="true"
                            className="absolute inset-0 flex items-center justify-center bg-[radial-gradient(circle_at_50%_35%,rgba(251,191,36,0.10),transparent_60%),linear-gradient(145deg,#0f172a,#020617)]"
                          >
                            <LockKeyhole className="size-4 text-slate-600 sm:size-5" />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="grid shrink-0 grid-cols-1 gap-1.5 sm:mt-3 sm:grid-cols-3 sm:gap-2">
                {MAGWAY_WHO_AM_I_STAGES.map((stageItem, index) => {
                  const isCurrent = index === stage && !answered;
                  const isUsed = index === stage && answered;
                  const isPassed = index < stage;
                  return (
                    <div
                      key={stageItem.stage}
                      className={`rounded-xl border px-1.5 py-2 text-center transition-colors sm:px-2 ${
                        isCurrent || isUsed
                          ? "border-amber-300/50 bg-amber-400/15 text-amber-100"
                          : isPassed
                            ? "border-white/5 bg-white/[0.02] text-slate-600"
                            : "border-white/10 bg-slate-950/40 text-slate-400"
                      }`}
                    >
                      <p
                        className={`font-mono text-sm font-black leading-tight sm:text-base ${
                          isCurrent || isUsed ? "text-amber-200" : ""
                        }`}
                      >
                        {toMyanmarDigits(stageItem.points)}
                      </p>
                      <p className="mt-0.5 whitespace-nowrap text-[9.5px] font-bold leading-snug sm:text-[10px]">
                        ကွက် {toMyanmarDigits(stageItem.revealedTiles)} ခု
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            <p className="mt-2.5 hidden shrink-0 text-center text-[10px] font-bold leading-5 text-slate-500 sm:block">
              အမည် သို့မဟုတ် အတိုကောက် မပါသော လျှို့ဝှက်သရုပ်ဖော်ပုံဖြင့်
              ဖုံးကွယ်ထားသည်။
            </p>
          </section>

          {/* Clues, options and answer reveal */}
          <section className="flex min-h-0 flex-col rounded-[1.5rem] border border-white/10 bg-white/[0.05] p-3.5 shadow-2xl backdrop-blur-xl sm:rounded-[2rem] sm:p-5">
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-2">
              <span className="inline-flex min-h-8 items-center whitespace-nowrap rounded-full border border-white/10 bg-slate-950/50 px-3 py-1 text-[10px] font-black leading-snug text-slate-300">
                ပုဂ္ဂိုလ် {toMyanmarDigits(currentIndex + 1)} /{" "}
                {toMyanmarDigits(totalRounds)}
              </span>
              <span className="inline-flex min-h-8 items-center gap-1.5 whitespace-nowrap rounded-full border border-amber-300/25 bg-amber-400/10 px-3 py-1 text-[11px] font-black leading-snug text-amber-100">
                <Sparkles className="size-3.5 shrink-0" aria-hidden="true" />
                {answered
                  ? answered.correct
                    ? `+${toMyanmarDigits(answered.earned)} မှတ်`
                    : "မှတ် မရပါ"
                  : `အမှတ် ${toMyanmarDigits(currentPoints)}`}
              </span>
            </div>

            {/* Single smooth scroll on mobile; inner pane scroll on desktop */}
            <div className="mt-2.5 space-y-2 sm:mt-3 lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:overscroll-contain lg:no-scrollbar lg:pr-0.5">
              {visibleClues.map((clue, index) => {
                const categoryLabel =
                  currentFigure.broadCategoryLabel?.trim() ?? "";
                const showEraBadge = hasYearDigits(currentFigure.era);
                const showContextBadges = index === 0;

                return (
                  <div
                    key={index}
                    className="flex items-start gap-2.5 rounded-2xl border border-white/10 bg-slate-950/40 p-3 text-[13px] font-medium leading-6 text-slate-200"
                  >
                    <span className="mt-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded-full border border-amber-300/20 bg-amber-400/10 text-[11px] font-black leading-none text-amber-200">
                      {toMyanmarDigits(index + 1)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <span className="block break-words">{clue}</span>
                      {showContextBadges && (categoryLabel || showEraBadge) ? (
                        <div className="mt-2 flex flex-wrap items-center gap-1.5">
                          {categoryLabel ? (
                            <span className="inline-flex min-h-7 items-center gap-1.5 rounded-full border border-fuchsia-300/20 bg-fuchsia-400/10 px-2.5 py-1 text-[10px] font-black leading-snug text-fuchsia-100">
                              <Fingerprint
                                className="size-3 shrink-0 text-fuchsia-300"
                                aria-hidden="true"
                              />
                              <span className="break-words">
                                {categoryLabel}
                              </span>
                            </span>
                          ) : null}
                          {showEraBadge ? (
                            <span className="inline-flex min-h-7 items-center gap-1.5 rounded-full border border-amber-300/20 bg-amber-400/10 px-2.5 py-1 text-[10px] font-black leading-snug text-amber-100">
                              <Timer
                                className="size-3 shrink-0 text-amber-300"
                                aria-hidden="true"
                              />
                              <span>{currentFigure.era}</span>
                            </span>
                          ) : null}
                        </div>
                      ) : null}
                    </div>
                  </div>
                );
              })}

              {!answered
                ? Array.from({ length: hiddenClueCount }, (_, index) => {
                    const clueNumber = visibleClues.length + index + 1;
                    const pendingStage =
                      MAGWAY_WHO_AM_I_STAGES[
                        Math.min(clueNumber - 1, LAST_STAGE_INDEX)
                      ];
                    return (
                      <div
                        key={`hidden-clue-${clueNumber}`}
                        className="flex items-center gap-2 rounded-2xl border border-dashed border-white/10 bg-slate-950/20 px-3 py-2 text-[11px] font-bold leading-5 text-slate-600 sm:gap-2.5 sm:py-2.5"
                      >
                        <LockKeyhole
                          className="size-3.5 shrink-0"
                          aria-hidden="true"
                        />
                        <span className="min-w-0 break-words">
                          အရိပ်အမြွက် {toMyanmarDigits(clueNumber)} —{" "}
                          {toMyanmarDigits(pendingStage.points)} မှတ်အထိ
                          ဖော်ပြရန် လိုသေးသည်
                        </span>
                      </div>
                    );
                  })
                : null}

              {answered ? (
                <div
                  ref={revealRef}
                  className={`rounded-2xl border p-3 sm:p-3.5 ${
                    answered.correct
                      ? "border-emerald-300/25 bg-emerald-500/10"
                      : "border-rose-300/25 bg-rose-500/10"
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <span
                      className={`inline-flex size-9 shrink-0 items-center justify-center rounded-2xl border sm:size-10 ${
                        answered.correct
                          ? "border-emerald-300/30 bg-emerald-400/15 text-emerald-300"
                          : "border-rose-300/30 bg-rose-400/15 text-rose-300"
                      }`}
                    >
                      {answered.correct ? (
                        <CheckCircle2 className="size-5" aria-hidden="true" />
                      ) : (
                        <XCircle className="size-5" aria-hidden="true" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <p
                        className={`text-sm font-black leading-6 ${
                          answered.correct
                            ? "text-emerald-300"
                            : "text-rose-300"
                        }`}
                      >
                        {answered.correct ? "မှန်ကန်သည်!" : "မှားသွားသည်"}
                      </p>
                      <p className="mt-0.5 break-words text-[11px] font-bold leading-5 text-slate-300">
                        {answered.correct
                          ? `+${toMyanmarDigits(answered.earned)} မှတ် ရရှိသည်`
                          : `သင်ရွေးခဲ့သည်မှာ — ${answered.selectedName}`}
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 flex items-start gap-2.5 rounded-2xl border border-white/10 bg-slate-950/45 p-2.5 sm:gap-3 sm:p-3">
                    <div className="size-16 shrink-0 overflow-hidden rounded-2xl border border-amber-200/20 sm:size-20 xl:size-24">
                      <FigureAvatar
                        figure={currentFigure}
                        objectPosition="center top"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="break-words text-sm font-black leading-6 text-white sm:text-base">
                        {currentFigure.name}
                      </p>
                      <p className="mt-0.5 break-words text-[11px] font-bold leading-5 text-amber-100/80">
                        {currentFigure.role}
                      </p>
                      <p className="mt-1 break-words text-[11px] font-medium leading-5 text-slate-300">
                        {currentFigure.achievement}
                      </p>
                    </div>
                  </div>

                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    <span className="inline-flex min-h-8 items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[10px] font-bold leading-snug text-slate-200">
                      <MapPin
                        className="size-3 shrink-0 text-amber-300/80"
                        aria-hidden="true"
                      />
                      {connectionLabel} • {currentFigure.district}
                    </span>
                    <span className="inline-flex min-h-8 items-center rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[10px] font-bold leading-snug text-slate-200">
                      {currentFigure.era}
                    </span>
                    <span className="inline-flex min-h-8 items-center rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[10px] font-bold leading-snug text-slate-200">
                      {currentFigure.township}
                    </span>
                  </div>
                </div>
              ) : null}
            </div>

            {answered ? (
              <div className="mt-3 shrink-0">
                <button
                  type="button"
                  onClick={handleNext}
                  className="inline-flex min-h-12 w-full touch-manipulation items-center justify-center gap-2 rounded-2xl bg-linear-to-r from-amber-400 to-yellow-500 px-4 py-3 text-sm font-black text-slate-950 shadow-lg shadow-amber-950/30 transition-all active:scale-[0.98] sm:min-h-14"
                >
                  {isLastRound ? "ရလဒ် ကြည့်ရန်" : "နောက်တစ်ပုဂ္ဂိုလ်"}
                  <ChevronRight className="size-4.5" aria-hidden="true" />
                </button>
              </div>
            ) : (
              <div className="mt-3 shrink-0">
                {nextStage ? (
                  <button
                    type="button"
                    onClick={revealNextClue}
                    className="mb-2 inline-flex min-h-11 w-full touch-manipulation items-center justify-center gap-2 rounded-2xl border border-sky-300/25 bg-sky-400/10 px-3 py-2 text-xs font-black leading-snug text-sky-100 transition-all active:scale-[0.98] sm:mb-2.5 sm:min-h-12 sm:py-2.5"
                  >
                    <Lightbulb className="size-4 shrink-0" aria-hidden="true" />
                    <span>
                      အရိပ်အမြွက် ထပ်ဖော်ပြမည် — ရမှတ်{" "}
                      {toMyanmarDigits(nextStage.points)}
                    </span>
                  </button>
                ) : (
                  <p className="mb-2 flex items-center justify-center gap-2 rounded-2xl border border-amber-300/15 bg-amber-400/[0.06] px-3 py-2 text-center text-[11px] font-bold leading-5 text-amber-100/80 sm:mb-2.5 sm:py-2.5">
                    <Lightbulb
                      className="size-4 shrink-0 text-amber-300"
                      aria-hidden="true"
                    />
                    <span>
                      အရိပ်အမြွက် အားလုံး ဖော်ပြပြီးပါပြီ — အဖြေရွေးပါ
                    </span>
                  </p>
                )}

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {(currentRound.options ?? []).map((option) => (
                    <button
                      key={option}
                      type="button"
                      onClick={() => handleAnswer(option)}
                      className="inline-flex min-h-12 touch-manipulation items-center justify-center break-words rounded-2xl border border-white/10 bg-slate-950/50 px-3 py-2.5 text-center text-[13px] font-black leading-6 text-slate-100 transition-all active:scale-[0.98] sm:min-h-14"
                    >
                      {option}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
