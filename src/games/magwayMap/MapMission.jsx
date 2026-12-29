import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  Landmark,
  Lightbulb,
  MapPin,
  Play,
  RotateCcw,
  Route,
  Sparkles,
  Target,
  Timer,
  Trophy,
  XCircle,
} from "lucide-react";
import FigureAvatar from "../../components/magway/FigureAvatar";
import {
  MAGWAY_CONNECTION_LABELS,
  MAGWAY_DISTRICT_IDS,
  MAGWAY_SOUNDS,
  getConnectionPrompt,
} from "../../data/magwayMeta";
import {
  MAGWAY_MAP_DISTRICTS,
  MAGWAY_MAP_LABEL_FONT_SIZE,
  MAGWAY_MAP_LABEL_HEIGHT,
  MAGWAY_MAP_MISSION,
  MAGWAY_MAP_ROUND_TIME,
  MAGWAY_MAP_VIEWBOX,
  getMagwayDistrictName,
} from "../../data/magwayMap";
import { playSound, stopSound } from "../../utils/sound";
import { vibrate } from "../../utils/haptics";
import {
  MAGWAY_FIGURES,
  pickDistrictCoverageRound,
  toMyanmarDigits,
} from "../../utils/magway";

const MYANMAR_FONT =
  "'Noto Sans Myanmar', 'Myanmar Text', 'Padauk', 'Myriad Pro', sans-serif";

const CONNECTION_STYLES = {
  native: {
    icon: Landmark,
    badge: "border-amber-300/30 bg-amber-400/15 text-amber-200",
    helper: "ဤပုဂ္ဂိုလ်၏ မွေးရပ်ခရိုင်ကို ရှာပါ။",
  },
  associated: {
    icon: Route,
    badge: "border-sky-300/30 bg-sky-400/15 text-sky-200",
    helper: "ဤပုဂ္ဂိုလ်နှင့် ဆက်စပ်နေသော ခရိုင်ကို ရှာပါ။",
  },
};

const FEEDBACK_STATUS = {
  correct: {
    icon: CheckCircle2,
    title: "မှန်ကန်သည်!",
    text: "text-emerald-300",
    iconBox: "border-emerald-300/30 bg-emerald-400/15 text-emerald-300",
    banner: "border-emerald-300/25 bg-emerald-500/10",
  },
  wrong: {
    icon: XCircle,
    title: "မှားသွားသည်",
    text: "text-rose-300",
    iconBox: "border-rose-300/30 bg-rose-400/15 text-rose-300",
    banner: "border-rose-300/25 bg-rose-500/10",
  },
  timeout: {
    icon: Timer,
    title: "အချိန် ကုန်သွားသည်",
    text: "text-amber-300",
    iconBox: "border-amber-300/30 bg-amber-400/15 text-amber-300",
    banner: "border-amber-300/25 bg-amber-500/10",
  },
};

const getPromptSentence = (connectionType) =>
  `${getConnectionPrompt(connectionType)}ကို မြေပုံပေါ်တွင် ရွေးပါ`;

const getFeedbackKey = (outcome) => {
  if (outcome?.correct) return "correct";
  if (outcome?.timedOut) return "timeout";
  return "wrong";
};

function BriefingScreen({ onStart, onBack }) {
  return (
    <div className="relative flex h-screen w-full flex-col overflow-hidden bg-[#020617] text-white">
      <div className="pointer-events-none absolute -top-24 left-1/4 size-96 rounded-full bg-amber-500/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 right-1/4 size-96 rounded-full bg-emerald-500/10 blur-3xl" />

      <div className="relative z-10 min-h-0 flex-1 overflow-y-auto no-scrollbar px-4 py-4 sm:px-6 sm:py-6">
        <div className="mx-auto flex min-h-full w-full max-w-3xl flex-col justify-center">
          <header className="mb-4 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex min-h-12 items-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-3.5 text-xs font-black text-slate-200 transition-all active:scale-95"
            >
              <ArrowLeft className="size-5" aria-hidden="true" />
              <span className="hidden sm:inline">မစ်ရှင် ရွေးရန်</span>
            </button>
            <span className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-amber-300/20 bg-amber-400/10 px-3.5 text-[10px] font-black uppercase tracking-[0.2em] text-amber-200">
              <MapPin className="size-3.5" aria-hidden="true" />
              Map Scout
            </span>
          </header>

          <section className="rounded-[2rem] border border-white/10 bg-white/[0.05] p-5 shadow-2xl backdrop-blur-2xl sm:rounded-[2.5rem] sm:p-8">
            <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
              <div className="inline-flex size-16 shrink-0 items-center justify-center rounded-[1.5rem] border border-amber-200/25 bg-linear-to-br from-amber-400 to-yellow-600 text-slate-950 shadow-xl shadow-amber-950/30">
                <Landmark className="size-8" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-black uppercase tracking-[0.3em] text-amber-300/80">
                  Magway Heritage Mission
                </p>
                <h1 className="mt-1 text-2xl font-black leading-tight text-white sm:text-4xl">
                  မကွေး အမွေအနှစ် မစ်ရှင်
                </h1>
              </div>
            </div>

            <p className="mt-4 text-sm font-bold leading-7 text-slate-300">
              မကွေးတိုင်း၏ ထင်ရှားပုဂ္ဂိုလ်များကို ခရိုင်မြေပုံပေါ်တွင် ရှာဖွေပါ။
              ခရိုင်တစ်ခုစီမှ ပုဂ္ဂိုလ်တစ်ဦးစီ ပါဝင်ပြီး စုစုပေါင်း{" "}
              {toMyanmarDigits(MAGWAY_MAP_MISSION.roundCount)} ပတ်
              ကစားရပါမည်။
            </p>

            <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <div className="rounded-2xl border border-white/10 bg-slate-950/40 p-3.5">
                <div className="flex items-center gap-2 text-amber-200">
                  <MapPin className="size-4 shrink-0" aria-hidden="true" />
                  <p className="text-xs font-black">မြေပုံပေါ်တွင် နှိပ်ပါ</p>
                </div>
                <p className="mt-1.5 text-[11px] font-medium leading-5 text-slate-400">
                  မေးခွန်းနှင့် ကိုက်ညီသော ခရိုင်ကို အမည်အညွှန်းနှင့်
                  ပုံသဏ္ဍာန်ပေါ်မှ တိုက်ရိုက်ရွေးပါ။
                </p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-slate-950/40 p-3.5">
                <div className="flex items-center gap-2 text-sky-200">
                  <Sparkles className="size-4 shrink-0" aria-hidden="true" />
                  <p className="text-xs font-black">မေးခွန်း ပြောင်းလဲသည်</p>
                </div>
                <p className="mt-1.5 text-[11px] font-medium leading-5 text-slate-400">
                  ဇာတိဖြစ်လျှင် “ဇာတိခရိုင်”၊ ဆက်နွှယ်လျှင် “ဆက်နွှယ်ရာ
                  ခရိုင်” ဟု မေးပါမည်။
                </p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-slate-950/40 p-3.5">
                <div className="flex items-center gap-2 text-rose-200">
                  <Timer className="size-4 shrink-0" aria-hidden="true" />
                  <p className="text-xs font-black">
                    အချိန် {toMyanmarDigits(MAGWAY_MAP_ROUND_TIME)} စက္ကန့်
                  </p>
                </div>
                <p className="mt-1.5 text-[11px] font-medium leading-5 text-slate-400">
                  ပုဂ္ဂိုလ်တစ်ဦးလျှင် စက္ကန့် {toMyanmarDigits(MAGWAY_MAP_ROUND_TIME)}{" "}
                  အတွင်း အဖြေရွေးပါ။
                </p>
              </div>
            </div>

            <div className="mt-5">
              <p className="text-[10px] font-black text-slate-500">
                ပါဝင်သော ခရိုင်များ
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {MAGWAY_MAP_DISTRICTS.map((district) => (
                  <span
                    key={district.id}
                    className="inline-flex min-h-9 items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-[11px] font-bold text-slate-200"
                  >
                    <span
                      aria-hidden="true"
                      className="size-2 rounded-full"
                      style={{ backgroundColor: district.accent }}
                    />
                    {district.name}
                  </span>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={onStart}
              className="mt-6 inline-flex min-h-15 w-full items-center justify-center gap-2.5 rounded-2xl bg-linear-to-r from-amber-400 to-yellow-500 px-5 py-4 text-base font-black text-slate-950 shadow-xl shadow-amber-950/30 transition-all active:scale-[0.98] sm:text-lg"
            >
              <Play className="size-5" aria-hidden="true" />
              မစ်ရှင် စတင်မည်
            </button>
          </section>
        </div>
      </div>
    </div>
  );
}

function PromptCard({ figure, index, total, outcome }) {
  const isNative = figure.connectionType === "native";
  const style = CONNECTION_STYLES[isNative ? "native" : "associated"];
  const ConnectionIcon = style.icon;
  const pickedDistrict = outcome?.pickedDistrictId
    ? getMagwayDistrictName(outcome.pickedDistrictId)
    : "";
  const correctDistrict = getMagwayDistrictName(figure.districtId);

  if (outcome) {
    const status = FEEDBACK_STATUS[getFeedbackKey(outcome)];
    const StatusIcon = status.icon;
    let summary = `သင်ရွေးခဲ့သည်မှာ ${correctDistrict}`;
    if (outcome.timedOut) {
      summary = `အချိန်မီ မရွေးလိုက်ရပါ — အဖြေမှန် ${correctDistrict}`;
    } else if (!outcome.correct) {
      summary = `သင်ရွေးခဲ့သည်မှာ ${pickedDistrict} — အဖြေမှန် ${correctDistrict}`;
    }

    return (
      <section className="shrink-0 rounded-[1.75rem] border border-white/10 bg-white/[0.06] p-3.5 shadow-2xl backdrop-blur-xl sm:p-4">
        <div className="flex items-center justify-between gap-2">
          <span
            className={`inline-flex min-h-8 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-black leading-none ${style.badge}`}
          >
            <ConnectionIcon className="size-3.5" aria-hidden="true" />
            {getConnectionPrompt(figure.connectionType)}
          </span>
          <span className="inline-flex min-h-8 items-center rounded-full border border-white/10 bg-slate-950/50 px-3 py-1.5 text-[10px] font-black leading-none text-slate-300">
            ပုဂ္ဂိုလ် {toMyanmarDigits(index + 1)} / {toMyanmarDigits(total)}
          </span>
        </div>

        <div
          className={`mt-2.5 flex items-center gap-2.5 rounded-2xl border px-3 py-2.5 ${status.banner}`}
        >
          <span
            className={`inline-flex size-9 shrink-0 items-center justify-center rounded-xl border ${status.iconBox}`}
          >
            <StatusIcon className="size-4.5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className={`text-sm font-black leading-6 ${status.text}`}>
              {status.title}
            </p>
            <p className="mt-0.5 text-[11px] font-bold leading-5 text-slate-200">
              {summary}
            </p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="shrink-0 rounded-[2rem] border border-white/10 bg-white/[0.06] p-4 shadow-2xl backdrop-blur-xl 2xl:p-5">
      <div className="flex items-center justify-between gap-2">
        <span
          className={`inline-flex min-h-8 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-black leading-none ${style.badge}`}
        >
          <ConnectionIcon className="size-3.5" aria-hidden="true" />
          {getConnectionPrompt(figure.connectionType)}
        </span>
        <span className="inline-flex min-h-8 items-center rounded-full border border-white/10 bg-slate-950/50 px-3 py-1.5 text-[10px] font-black leading-none text-slate-300">
          ပုဂ္ဂိုလ် {toMyanmarDigits(index + 1)} / {toMyanmarDigits(total)}
        </span>
      </div>

      <h2 className="mt-2 text-center text-[15px] font-black leading-[1.75] text-white sm:text-[17px]">
        {getPromptSentence(figure.connectionType)}
      </h2>

      <div className="mt-2.5 flex justify-center">
        <div className="size-36 shrink-0 overflow-hidden rounded-3xl border border-amber-200/25 shadow-2xl shadow-black/40 sm:size-40 2xl:size-48">
          <FigureAvatar figure={figure} objectPosition="center top" />
        </div>
      </div>

      <div className="mt-2 text-center">
        <p className="truncate text-base font-black leading-7 text-amber-50 sm:text-lg">
          {figure.name}
        </p>
        <p className="mt-0.5 truncate text-[10px] font-bold text-slate-400">
          {figure.era} • {figure.broadCategoryLabel || figure.category}
        </p>
      </div>

      <p className="mt-1.5 text-center text-[11px] font-bold leading-5 text-slate-400">
        {style.helper}
      </p>
    </section>
  );
}

function MapGuide() {
  return (
    <section className="flex min-h-0 w-full flex-col justify-between gap-2 overflow-y-auto no-scrollbar rounded-[2rem] border border-white/10 bg-slate-900/35 p-4 2xl:p-5">
      <div>
        <p className="text-xs font-black text-slate-300">မစ်ရှင် လမ်းညွှန်</p>
        <ul className="mt-2.5 space-y-2.5">
          <li className="flex items-start gap-3">
            <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl border border-amber-300/20 bg-amber-400/10 text-amber-200">
              <MapPin className="size-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-black leading-5 text-slate-100">
                ခရိုင်ပုံသဏ္ဍာန် သို့မဟုတ် အမည်အညွှန်းကို နှိပ်ပါ
              </p>
              <p className="text-[11px] font-medium leading-5 text-slate-400">
                မြေပုံပေါ်ရှိ ခရိုင်အမည်များသည် အမြဲမြင်နိုင်ပြီး
                နှစ်မျက်နှာစလုံးမှ တိုက်ရိုက်ရွေးချယ်နိုင်သည်။
              </p>
            </div>
          </li>

          <li className="flex items-start gap-3">
            <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl border border-sky-300/20 bg-sky-400/10 text-sky-200">
              <Sparkles className="size-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-black leading-5 text-slate-100">
                မေးခွန်းစကားလုံးကို သတိထားပါ
              </p>
              <p className="text-[11px] font-medium leading-5 text-slate-400">
                {MAGWAY_CONNECTION_LABELS.native} = မွေးရပ်ခရိုင် ·{" "}
                {MAGWAY_CONNECTION_LABELS.associated} = ဆက်စပ်ရာခရိုင်
              </p>
            </div>
          </li>

          <li className="flex items-start gap-3">
            <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl border border-rose-300/20 bg-rose-400/10 text-rose-200">
              <Timer className="size-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-black leading-5 text-slate-100">
                အချိန် {toMyanmarDigits(MAGWAY_MAP_ROUND_TIME)} စက္ကန့်
              </p>
              <p className="text-[11px] font-medium leading-5 text-slate-400">
                အချိန်ကုန်မီ ခရိုင်တစ်ခုကို ရွေးချယ်ပါ။
              </p>
            </div>
          </li>
        </ul>
      </div>

      <div className="flex items-start gap-2 rounded-2xl border border-amber-300/15 bg-amber-400/[0.06] px-3 py-2 text-[11px] font-bold leading-5 text-amber-100/80">
        <Lightbulb
          className="mt-0.5 size-4 shrink-0 text-amber-300"
          aria-hidden="true"
        />
        <span>
          မြေပုံပေါ်ရှိ ခရိုင် {toMyanmarDigits(MAGWAY_MAP_DISTRICTS.length)}{" "}
          ခုစလုံး (ဂန့်ဂေါခရိုင်အပါအဝင်) သည် အဖြေရွေးချယ်စရာများဖြစ်သည်။
        </span>
      </div>
    </section>
  );
}

function DistrictMap({
  targetDistrictId,
  pickedDistrictId,
  reveal,
  onPick,
}) {
  const [hoveredId, setHoveredId] = useState(null);
  const wrongPickId =
    reveal && pickedDistrictId && pickedDistrictId !== targetDistrictId
      ? pickedDistrictId
      : null;

  const handleKeyDown = (event, districtId) => {
    if (reveal) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onPick(districtId);
    }
  };

  const setHover = (districtId) => {
    if (!reveal) setHoveredId(districtId);
  };

  const clearHover = (districtId) => {
    if (hoveredId === districtId) setHoveredId(null);
  };

  return (
    <div className="flex h-full min-h-0 w-full items-center justify-center">
      <svg
        viewBox={MAGWAY_MAP_VIEWBOX}
        preserveAspectRatio="xMidYMid meet"
        className="magway-tap-surface h-full max-h-full w-full select-none"
        role="group"
        aria-label="မကွေးတိုင်း၏ ခရိုင်များ မြေပုံ"
      >
        <defs>
          <radialGradient id="magway-map-aura" cx="50%" cy="46%" r="60%">
            <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.15" />
            <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
          </radialGradient>
        </defs>

        <rect
          x="140"
          y="80"
          width="960"
          height="1800"
          fill="url(#magway-map-aura)"
        />

        <g
          aria-hidden="true"
          fill="none"
          stroke="#fbbf24"
          strokeOpacity="0.07"
          pointerEvents="none"
        >
          <ellipse cx="610" cy="970" rx="340" ry="790" strokeWidth="1.4" />
          <ellipse
            cx="610"
            cy="970"
            rx="300"
            ry="720"
            strokeWidth="1"
            strokeDasharray="5 12"
          />
        </g>

        {MAGWAY_MAP_DISTRICTS.map((district) => {
          const isTarget = reveal && district.id === targetDistrictId;
          const isWrongPick = district.id === wrongPickId;
          const isHovered = !reveal && hoveredId === district.id;

          let fillOpacity = 0.2;
          if (reveal) {
            if (isTarget) fillOpacity = 0.95;
            else if (isWrongPick) fillOpacity = 0.9;
            else fillOpacity = 0.08;
          } else if (isHovered) {
            fillOpacity = 0.42;
          }

          let stroke = "rgba(226, 232, 240, 0.55)";
          let strokeWidth = 2.4;
          if (reveal) {
            if (isTarget) {
              stroke = "#d1fae5";
              strokeWidth = 4;
            } else if (isWrongPick) {
              stroke = "#ffe4e6";
              strokeWidth = 4;
            } else {
              stroke = "rgba(226, 232, 240, 0.2)";
              strokeWidth = 1.4;
            }
          } else if (isHovered) {
            stroke = "#fde68a";
            strokeWidth = 3.5;
          }

          let filter;
          if (isTarget) {
            filter = "drop-shadow(0 0 16px rgba(16, 185, 129, 0.55))";
          } else if (isWrongPick) {
            filter = "drop-shadow(0 0 16px rgba(244, 63, 94, 0.55))";
          }

          return (
            <path
              key={district.id}
              d={district.path}
              fillRule="evenodd"
              role="button"
              tabIndex={reveal ? -1 : 0}
              aria-label={district.name}
              aria-disabled={reveal}
              onClick={() => onPick(district.id)}
              onKeyDown={(event) => handleKeyDown(event, district.id)}
              onPointerEnter={() => setHover(district.id)}
              onPointerLeave={() => clearHover(district.id)}
              onFocus={() => setHover(district.id)}
              onBlur={() => clearHover(district.id)}
              style={{
                fill: isTarget
                  ? "#10b981"
                  : isWrongPick
                    ? "#f43f5e"
                    : district.accent,
                fillOpacity,
                stroke,
                strokeWidth,
                strokeLinejoin: "round",
                filter,
                cursor: reveal ? "default" : "pointer",
                pointerEvents: reveal ? "none" : "auto",
                outline: "none",
                transition:
                  "fill 300ms ease, fill-opacity 300ms ease, stroke 300ms ease, stroke-width 300ms ease",
              }}
            />
          );
        })}

        {/* Always-visible district label chips; each chip is also a tap target */}
        {MAGWAY_MAP_DISTRICTS.map((district) => {
          const { label } = district;
          const isTarget = reveal && district.id === targetDistrictId;
          const isWrongPick = district.id === wrongPickId;
          const isHovered = !reveal && hoveredId === district.id;
          const isDimmed = reveal && !isTarget && !isWrongPick;
          const chipHeight = MAGWAY_MAP_LABEL_HEIGHT;
          const chipX = label.x - label.width / 2;
          const chipY = label.y - chipHeight / 2;

          return (
            <g
              key={district.id}
              role="button"
              tabIndex={reveal ? -1 : 0}
              aria-label={district.name}
              aria-disabled={reveal}
              onClick={() => onPick(district.id)}
              onKeyDown={(event) => handleKeyDown(event, district.id)}
              onPointerEnter={() => setHover(district.id)}
              onPointerLeave={() => clearHover(district.id)}
              onFocus={() => setHover(district.id)}
              onBlur={() => clearHover(district.id)}
              style={{
                cursor: reveal ? "default" : "pointer",
                pointerEvents: reveal ? "none" : "auto",
                outline: "none",
                opacity: isDimmed ? 0.45 : 1,
                transition: "opacity 300ms ease",
              }}
            >
              <rect
                x={chipX}
                y={chipY}
                width={label.width}
                height={chipHeight}
                rx="20"
                fill={
                  isTarget ? "#10b981" : isWrongPick ? "#f43f5e" : "#020617"
                }
                fillOpacity={
                  isTarget || isWrongPick ? 0.96 : isHovered ? 0.95 : 0.82
                }
                stroke={
                  isTarget
                    ? "#d1fae5"
                    : isWrongPick
                      ? "#ffe4e6"
                      : district.accent
                }
                strokeOpacity={
                  isTarget || isWrongPick ? 1 : isHovered ? 0.95 : 0.68
                }
                strokeWidth={isTarget || isWrongPick ? 3 : isHovered ? 3 : 2.2}
                style={{
                  transition:
                    "fill 300ms ease, fill-opacity 300ms ease, stroke 300ms ease, stroke-opacity 300ms ease",
                }}
              />
              <text
                x={label.x}
                y={label.y}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={MAGWAY_MAP_LABEL_FONT_SIZE}
                fontWeight="800"
                fill={isTarget ? "#022c22" : "#f8fafc"}
                pointerEvents="none"
                style={{ fontFamily: MYANMAR_FONT }}
              >
                {district.name}
              </text>
            </g>
          );
        })}

        <g
          transform="translate(1038 172)"
          opacity="0.85"
          pointerEvents="none"
          aria-hidden="true"
        >
          <circle
            r="30"
            fill="rgba(2, 6, 23, 0.45)"
            stroke="#fbbf24"
            strokeOpacity="0.28"
          />
          <path d="M 0 -19 L 7 5 L 0 1 L -7 5 Z" fill="#fbbf24" fillOpacity="0.85" />
          <text
            y="22"
            textAnchor="middle"
            fontSize="10"
            fontWeight="800"
            fill="#fde68a"
            fillOpacity="0.85"
          >
            N
          </text>
        </g>
      </svg>
    </div>
  );
}

function FeedbackPanel({ figure, isLast, onContinue, className = "" }) {
  return (
    <section
      className={`flex min-h-0 flex-col overflow-hidden rounded-[2rem] border border-white/10 bg-slate-900/80 shadow-2xl backdrop-blur-2xl ${className}`}
    >
      <div className="min-h-0 flex-1 overflow-y-auto no-scrollbar p-4 sm:p-5">
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="size-32 shrink-0 overflow-hidden rounded-[1.5rem] border border-amber-200/25 shadow-2xl shadow-black/40 ring-2 ring-amber-300/10 xl:size-40 2xl:size-48">
            <FigureAvatar figure={figure} objectPosition="center top" />
          </div>
          <div className="min-w-0">
            <p className="text-lg font-black leading-relaxed text-white sm:text-xl">
              {figure.name}
            </p>
            <p className="mt-0.5 text-xs font-bold leading-7 text-amber-100/85 sm:text-sm">
              {figure.role}
            </p>
          </div>
        </div>

        <div className="mt-3.5 rounded-2xl border border-amber-300/15 bg-amber-400/[0.06] p-3.5 text-left sm:p-4">
          <p className="flex items-center gap-2 text-[11px] font-bold text-amber-200/80">
            <Sparkles className="size-3.5 shrink-0" aria-hidden="true" />
            ထူးချွန်မှု
          </p>
          <p className="mt-1.5 text-xs font-medium leading-7 text-slate-100 sm:text-[13px]">
            {figure.achievement}
          </p>
        </div>
      </div>

      <div className="shrink-0 border-t border-white/10 bg-slate-950/50 p-3">
        <button
          type="button"
          onClick={onContinue}
          className="inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-linear-to-r from-amber-400 to-yellow-500 px-4 py-3 text-sm font-black text-slate-950 shadow-lg shadow-amber-950/30 transition-all active:scale-[0.98]"
        >
          {isLast ? "ရလဒ် ကြည့်ရန်" : "နောက်တစ်ပုဂ္ဂိုလ်"}
          <ChevronRight className="size-4.5" aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}

function ResultScreen({ history, onReplay, onExit }) {
  const total = history.length;
  const finalCorrect = history.filter((entry) => entry.outcome.correct).length;
  const accuracy = total > 0 ? Math.round((finalCorrect / total) * 100) : 0;

  let headline = "ထပ်ကြိုးစားကြည့်ပါ!";
  if (accuracy === 100) headline = "ခရိုင်အားလုံး မှန်ကန်သည်!";
  else if (accuracy >= 60) headline = "ကောင်းသော မစ်ရှင်ဖြစ်သည်!";

  return (
    <div className="relative flex h-screen w-full flex-col overflow-hidden bg-[#020617] text-white">
      <div className="pointer-events-none absolute -top-24 right-0 size-96 rounded-full bg-amber-500/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 left-0 size-96 rounded-full bg-emerald-500/10 blur-3xl" />

      <div className="relative z-10 min-h-0 flex-1 overflow-y-auto no-scrollbar px-3 py-4 sm:px-5 sm:py-6">
        <div className="mx-auto w-full max-w-3xl">
          <header className="mb-4 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={onExit}
              className="inline-flex size-12 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-slate-200 transition-all active:scale-95"
              aria-label="Map Scout မီနူးသို့ ပြန်သွားရန်"
            >
              <ArrowLeft className="size-5" aria-hidden="true" />
            </button>
            <div className="min-w-0 text-center">
              <p className="text-[9px] font-black uppercase tracking-[0.3em] text-amber-300/80">
                Magway Heritage Mission
              </p>
              <h1 className="truncate text-base font-black italic text-white sm:text-xl">
                မစ်ရှင် ပြီးဆုံးပါပြီ
              </h1>
            </div>
            <div className="size-12 shrink-0" aria-hidden="true" />
          </header>

          <section className="rounded-[2rem] border border-white/10 bg-white/[0.05] p-5 text-center shadow-2xl backdrop-blur-2xl sm:rounded-[2.5rem] sm:p-7">
            <div className="mx-auto inline-flex size-16 items-center justify-center rounded-full border border-amber-300/30 bg-linear-to-b from-amber-400 to-yellow-600 text-slate-950 shadow-[0_0_36px_rgba(245,158,11,0.32)] sm:size-20">
              <Trophy className="size-8 sm:size-10" aria-hidden="true" />
            </div>

            <p className="mt-3 text-[10px] font-black uppercase tracking-[0.3em] text-amber-300/80">
              Mission Accomplished
            </p>
            <h2 className="mt-1 text-2xl font-black leading-tight text-white sm:text-4xl">
              {headline}
            </h2>

            <div className="mt-5 grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-white/10 bg-slate-950/40 px-3 py-4">
                <p className="text-[10px] font-black text-slate-500">
                  မှန်ကန်မှု
                </p>
                <p className="mt-1 font-mono text-3xl font-black text-emerald-300 sm:text-4xl">
                  {toMyanmarDigits(finalCorrect)}
                  <span className="text-lg text-slate-500">
                    /{toMyanmarDigits(total)}
                  </span>
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-slate-950/40 px-3 py-4">
                <p className="text-[10px] font-black text-slate-500">တိကျမှု</p>
                <p className="mt-1 font-mono text-3xl font-black text-amber-300 sm:text-4xl">
                  {toMyanmarDigits(accuracy)}%
                </p>
              </div>
            </div>
          </section>

          <section className="mt-3 rounded-[2rem] border border-white/10 bg-slate-900/50 p-3.5 backdrop-blur-xl sm:p-5">
            <div className="mb-3 flex items-center gap-2 px-1">
              <MapPin className="size-4 text-amber-300" aria-hidden="true" />
              <h3 className="text-xs font-black text-slate-200">
                အဖြေများ ပြန်လည်ကြည့်ရှုခြင်း
              </h3>
            </div>

            <ol className="space-y-2">
              {history.map((entry, index) => {
                const { figure, outcome } = entry;
                const status = FEEDBACK_STATUS[getFeedbackKey(outcome)];
                const StatusIcon = status.icon;
                const pickedDistrict = outcome.pickedDistrictId
                  ? getMagwayDistrictName(outcome.pickedDistrictId)
                  : "";
                const prompt = getConnectionPrompt(figure.connectionType);

                return (
                  <li
                    key={figure.id}
                    className="flex items-start gap-3 rounded-2xl border border-white/5 bg-slate-950/40 p-3"
                  >
                    <span
                      className={`mt-0.5 inline-flex size-9 shrink-0 items-center justify-center rounded-xl border ${status.iconBox}`}
                    >
                      <StatusIcon className="size-4" aria-hidden="true" />
                    </span>

                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-black leading-6 text-white">
                        {figure.name}
                      </p>
                      <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-bold leading-5 text-slate-400">
                        <span
                          className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[9px] font-black ${
                            CONNECTION_STYLES[
                              figure.connectionType === "native"
                                ? "native"
                                : "associated"
                            ].badge
                          }`}
                        >
                          {prompt}
                        </span>
                        <span className="text-emerald-300">
                          {getMagwayDistrictName(figure.districtId)}
                        </span>
                        {!outcome.correct ? (
                          <span className="text-rose-300">
                            {outcome.timedOut
                              ? "• အချိန်ကုန်"
                              : `• ရွေးချယ်မှု — ${pickedDistrict}`}
                          </span>
                        ) : null}
                      </p>
                    </div>

                    <span className="mt-1 shrink-0 text-[10px] font-black text-slate-500">
                      #{toMyanmarDigits(index + 1)}
                    </span>
                  </li>
                );
              })}
            </ol>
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
              မစ်ရှင် ရွေးရန်
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function MapMission({ onBack }) {
  const [phase, setPhase] = useState("briefing");
  const [rounds, setRounds] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(MAGWAY_MAP_ROUND_TIME);
  const [correctCount, setCorrectCount] = useState(0);
  const [outcome, setOutcome] = useState(null);
  const [history, setHistory] = useState([]);

  const currentFigure = rounds[currentIndex] ?? null;
  const currentOutcome = outcome;
  const isLastRound = currentIndex >= rounds.length - 1;

  // Stop music when leaving the mission entirely.
  useEffect(
    () => () => {
      stopSound(MAGWAY_SOUNDS.mapMusic);
    },
    [],
  );

  // Countdown for the active round. Stops as soon as an outcome exists.
  useEffect(() => {
    if (phase !== "playing" || outcome) return undefined;

    if (timeLeft <= 0) {
      const target = rounds[currentIndex];
      if (!target) return undefined;

      setOutcome({
        figureId: target.id,
        targetDistrictId: target.districtId,
        pickedDistrictId: null,
        correct: false,
        timedOut: true,
      });
      playSound("wrong");
      vibrate([40, 60]);
      return undefined;
    }

    const timer = setTimeout(() => {
      setTimeLeft((previous) => previous - 1);
    }, 1000);

    return () => clearTimeout(timer);
  }, [phase, outcome, timeLeft, rounds, currentIndex]);

  const startMission = () => {
    const nextRounds = pickDistrictCoverageRound(
      MAGWAY_FIGURES,
      MAGWAY_DISTRICT_IDS,
      MAGWAY_MAP_MISSION.roundCount,
    );

    if (nextRounds.length === 0) return;

    playSound(MAGWAY_SOUNDS.mapMusic);
    setRounds(nextRounds);
    setCurrentIndex(0);
    setTimeLeft(MAGWAY_MAP_ROUND_TIME);
    setCorrectCount(0);
    setOutcome(null);
    setHistory([]);
    setPhase("playing");
  };

  const handleExit = () => {
    stopSound(MAGWAY_SOUNDS.mapMusic);
    onBack();
  };

  const handleDistrictPick = (districtId) => {
    if (phase !== "playing" || outcome || !currentFigure) return;

    const isCorrect = districtId === currentFigure.districtId;
    setOutcome({
      figureId: currentFigure.id,
      targetDistrictId: currentFigure.districtId,
      pickedDistrictId: districtId,
      correct: isCorrect,
      timedOut: false,
    });

    if (isCorrect) {
      setCorrectCount((previous) => previous + 1);
      playSound("correct");
      vibrate(20);
    } else {
      playSound("wrong");
      vibrate([40, 60]);
    }
  };

  const handleContinue = () => {
    if (!outcome || !currentFigure) return;

    const nextHistory = [...history, { figure: currentFigure, outcome }];
    setHistory(nextHistory);
    setOutcome(null);

    if (isLastRound) {
      stopSound(MAGWAY_SOUNDS.mapMusic);
      const finalCorrect = nextHistory.filter(
        (entry) => entry.outcome.correct,
      ).length;
      if (finalCorrect >= Math.ceil(rounds.length * 0.8)) {
        playSound("yay");
      } else {
        playSound("levelUp");
      }
      setPhase("result");
      return;
    }

    setCurrentIndex((previous) => previous + 1);
    setTimeLeft(MAGWAY_MAP_ROUND_TIME);
  };

  if (phase === "result") {
    return (
      <ResultScreen
        history={history}
        onReplay={startMission}
        onExit={handleExit}
      />
    );
  }

  if (phase === "briefing" || !currentFigure) {
    return <BriefingScreen onStart={startMission} onBack={handleExit} />;
  }

  const totalRounds = rounds.length;

  return (
    <div className="relative flex h-screen w-full flex-col overflow-hidden bg-[#020617] text-white select-none">
      <div className="pointer-events-none absolute -top-28 left-1/3 size-80 rounded-full bg-amber-500/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-28 right-1/4 size-80 rounded-full bg-emerald-500/10 blur-3xl" />

      <header className="relative z-10 flex w-full max-w-6xl shrink-0 items-center justify-between gap-2 mx-auto px-3 pb-2 pt-3 sm:gap-4 sm:px-5 sm:pt-4">
        <button
          type="button"
          onClick={handleExit}
          className="inline-flex size-12 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-slate-200 transition-all active:scale-95"
          aria-label="Map Scout မီနူးသို့ ပြန်သွားရန်"
        >
          <ArrowLeft className="size-5" aria-hidden="true" />
        </button>

        <div className="min-w-0 flex-1 text-center">
          <p className="text-[8px] font-black uppercase tracking-[0.3em] text-amber-300/80 sm:text-[9px]">
            Map Scout
          </p>
          <h1 className="truncate text-sm font-black italic text-white sm:text-base md:text-lg">
            မကွေး အမွေအနှစ် မစ်ရှင်
          </h1>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <div
            className={`inline-flex min-h-12 items-center gap-1.5 rounded-2xl border px-2.5 font-mono text-sm font-black transition-colors sm:px-4 sm:text-base ${
              timeLeft <= 5 && !outcome
                ? "animate-pulse border-rose-300/40 bg-rose-500/25 text-rose-100"
                : "border-white/10 bg-slate-950/50 text-slate-100"
            }`}
            aria-label={`ကျန်ရှိသော အချိန် ${timeLeft} စက္ကန့်`}
          >
            <Timer className="size-4 text-amber-300" aria-hidden="true" />
            <span>{toMyanmarDigits(timeLeft)}s</span>
          </div>

          <div
            className="inline-flex min-h-12 items-center gap-1.5 rounded-2xl border border-amber-300/20 bg-amber-400/10 px-2.5 text-sm font-black text-amber-100 sm:px-4 sm:text-base"
            aria-label={`မှန်ကန်မှု ${correctCount} / ${totalRounds}`}
          >
            <Target className="size-4 text-amber-300" aria-hidden="true" />
            <span>
              {toMyanmarDigits(correctCount)}/{toMyanmarDigits(totalRounds)}
            </span>
          </div>
        </div>
      </header>

      <div className="relative z-10 mx-auto flex w-full max-w-6xl shrink-0 gap-1.5 px-3 pb-2 sm:px-5">
        {rounds.map((round, index) => {
          let segmentClass = "bg-white/10";
          if (index < currentIndex) {
            segmentClass =
              history[index]?.outcome.correct === false
                ? "bg-rose-400"
                : "bg-emerald-400";
          } else if (index === currentIndex) {
            if (outcome) {
              segmentClass = outcome.correct ? "bg-emerald-400" : "bg-rose-400";
            } else {
              segmentClass = "bg-amber-400";
            }
          }

          return (
            <span
              key={round.id}
              className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${segmentClass}`}
            />
          );
        })}
      </div>

      <main className="relative z-10 mx-auto grid min-h-0 w-full max-w-6xl flex-1 grid-cols-1 grid-rows-[auto_minmax(0,1fr)] gap-3 overflow-hidden px-3 pb-3 sm:px-5 lg:grid-cols-[minmax(310px,360px)_minmax(0,1fr)] lg:grid-rows-1 lg:gap-4 lg:pb-4">
        <aside className="flex min-h-0 flex-col gap-3">
          <PromptCard
            figure={currentFigure}
            index={currentIndex}
            total={totalRounds}
            outcome={outcome}
          />

          <div className="hidden min-h-0 flex-1 lg:flex">
            <AnimatePresence mode="wait">
              {outcome ? (
                <motion.div
                  key="feedback"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 8 }}
                  className="flex min-h-0 flex-1"
                >
                  <FeedbackPanel
                    figure={currentFigure}
                    isLast={isLastRound}
                    onContinue={handleContinue}
                    className="min-h-0 flex-1"
                  />
                </motion.div>
              ) : (
                <motion.div
                  key="guide"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 8 }}
                  className="flex min-h-0 flex-1"
                >
                  <MapGuide />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </aside>

        <section className="relative min-h-0 h-full min-w-0 overflow-hidden rounded-[2rem] border border-white/10 bg-slate-900/45 shadow-2xl backdrop-blur-xl">
          <div className="pointer-events-none absolute -top-20 right-0 size-56 rounded-full bg-amber-500/10 blur-3xl" />

          <div className="pointer-events-none absolute left-1/2 top-2.5 z-10 flex -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-full border border-white/10 bg-slate-950/65 px-3 py-1.5 text-[10px] font-bold text-slate-300 backdrop-blur-md">
            {outcome ? (
              <>
                <span className="inline-flex items-center gap-1.5">
                  <span
                    aria-hidden="true"
                    className="size-2 rounded-full bg-emerald-400"
                  />
                  အဖြေမှန်
                </span>
                {outcome.pickedDistrictId &&
                outcome.pickedDistrictId !== currentFigure.districtId ? (
                  <span className="ml-1 inline-flex items-center gap-1.5">
                    <span
                      aria-hidden="true"
                      className="size-2 rounded-full bg-rose-400"
                    />
                    ရွေးချယ်မှု
                  </span>
                ) : null}
              </>
            ) : (
              <>
                <MapPin className="size-3 text-amber-300" aria-hidden="true" />
                မြေပုံပေါ်ရှိ ခရိုင်အမည် သို့မဟုတ် ပုံသဏ္ဍာန်ကို နှိပ်ပါ
              </>
            )}
          </div>

          <div className="h-full w-full p-2 pt-10 sm:p-3 sm:pt-11">
            <DistrictMap
              key={currentFigure.id}
              targetDistrictId={currentFigure.districtId}
              pickedDistrictId={outcome?.pickedDistrictId ?? null}
              reveal={Boolean(outcome)}
              onPick={handleDistrictPick}
            />
          </div>
        </section>
      </main>

      {/* Touch bottom sheet on smaller screens */}
      <AnimatePresence>
        {currentOutcome ? (
          <motion.div
            key="mobile-feedback"
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 30, opacity: 0 }}
            className="fixed inset-x-0 bottom-0 z-50 px-2 pb-2 lg:hidden"
          >
            <FeedbackPanel
              figure={currentFigure}
              isLast={isLastRound}
              onContinue={handleContinue}
              className="max-h-[62vh] shadow-[0_-20px_60px_rgba(0,0,0,0.55)]"
            />
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
