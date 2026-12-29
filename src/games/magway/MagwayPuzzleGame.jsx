import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ArrowLeft,
  CheckCircle2,
  Grid3X3,
  Layers,
  MousePointer2,
  Play,
  Puzzle,
  RotateCcw,
  Sparkles,
  Target,
  Timer,
  Trophy,
  XCircle,
} from "lucide-react";
import FigureFactCard from "../../components/magway/FigureFactCard";
import Top10Panel from "../../components/magway/Top10Panel";
import TouchNameEntry from "../../components/magway/TouchNameEntry";
import { useTop10 } from "../../hooks/useTop10";
import {
  MAGWAY_PUZZLE_MODES,
  MAGWAY_PUZZLE_MODE_IDS,
  MAGWAY_SOUNDS,
} from "../../data/magwayMeta";
import {
  MAGWAY_FIGURES,
  buildNameOptions,
  calculatePuzzleScore,
  createGuestName,
  getFigureArtworkSource,
  pickPuzzleFigure,
  shuffle,
  toMyanmarDigits,
} from "../../utils/magway";
import { qualifiesForTop10, readTop10 } from "../../utils/top10";
import { vibrate } from "../../utils/haptics";
import { playSound, stopSound } from "../../utils/sound";

const SNAP_DISTANCE_FACTOR = 0.72;
const TARGET_HIGHLIGHT_FACTOR = 0.78;
const DRAG_THRESHOLD = 4;

const MODE_DESCRIPTIONS = {
  kid: "၃×၃ ကွက် — ပုံရိပ်ဖျော့ဖျော့ လမ်းညွှန်ချက်ဖြင့်",
  normal: "၃×၃ ကွက် — ပုံရိပ်ဖျော့ ghost outline ကွက်များ",
  challenge: "၄×၃ ကွက် — ပုံရိပ်ဖျော့ ghost outline ကွက်များ",
};

const JIGSAW_BLEED_RATIO = 0.3;

function createJigsawSeededRandom(seed) {
  let state = seed >>> 0;

  return () => {
    state += 0x6d2b79f5;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value ^= value + Math.imul(value ^ (value >>> 7), 61 | value);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

// Deterministic per-grid edge signs. Outer borders stay flat (0); shared
// interior edges receive opposite signs (+1 tab / -1 matching notch).
function createJigsawEdgeMap(cols, rows) {
  if (cols <= 0 || rows <= 0) {
    return { horizontal: [], vertical: [] };
  }

  const random = createJigsawSeededRandom(
    (cols * 73856093) ^ (rows * 19349663) ^ 0x9e3779b9,
  );
  const nextSign = () => (random() < 0.5 ? 1 : -1);

  const horizontal = Array.from(
    { length: Math.max(0, rows - 1) },
    () => Array.from({ length: cols }, nextSign),
  );
  const vertical = Array.from({ length: rows }, () =>
    Array.from({ length: Math.max(0, cols - 1) }, nextSign),
  );

  return { horizontal, vertical };
}

function getJigsawEdgeSigns(edgeMap, pieceId, cols, rows) {
  const col = pieceId % cols;
  const row = Math.floor(pieceId / cols);

  return {
    top:
      row === 0
        ? 0
        : -(edgeMap.horizontal?.[row - 1]?.[col] ?? 0),
    right:
      col === cols - 1
        ? 0
        : (edgeMap.vertical?.[row]?.[col] ?? 0),
    bottom:
      row === rows - 1
        ? 0
        : (edgeMap.horizontal?.[row]?.[col] ?? 0),
    left:
      col === 0
        ? 0
        : -(edgeMap.vertical?.[row]?.[col - 1] ?? 0),
  };
}

// Shared cubic-Bezier jigsaw path generator. All board ghosts, tray pieces,
// snapped pieces and the floating drag piece use this exact geometry.
function buildJigsawPath(signs, cell) {
  if (!Number.isFinite(cell) || cell <= 0) return "";

  const round = (value) => Number(value.toFixed(2));
  const edges = [
    { sign: signs.top, sx: 0, sy: 0, tx: 1, ty: 0 },
    { sign: signs.right, sx: 1, sy: 0, tx: 0, ty: 1 },
    { sign: signs.bottom, sx: 1, sy: 1, tx: -1, ty: 0 },
    { sign: signs.left, sx: 0, sy: 1, tx: 0, ty: -1 },
  ];

  let path = "M 0 0";

  edges.forEach(({ sign, sx, sy, tx, ty }) => {
    const endX = (sx + tx) * cell;
    const endY = (sy + ty) * cell;

    if (!sign) {
      path += ` L ${round(endX)} ${round(endY)}`;
      return;
    }

    const outwardX = ty;
    const outwardY = -tx;
    const point = (t, n) => {
      const depth = sign * n;
      return `${round((sx + tx * t + outwardX * depth) * cell)} ${round(
        (sy + ty * t + outwardY * depth) * cell,
      )}`;
    };
    const curve = (cp1t, cp1n, cp2t, cp2n, endT, endN) =>
      ` C ${point(cp1t, cp1n)} ${point(cp2t, cp2n)} ${point(endT, endN)}`;

    path += ` L ${point(0.36, 0)}`;
    path += curve(0.43, 0, 0.39, 0.06, 0.415, 0.14);
    path += curve(0.435, 0.27, 0.565, 0.27, 0.585, 0.14);
    path += curve(0.61, 0.06, 0.57, 0, 0.64, 0);
    path += ` L ${round(endX)} ${round(endY)}`;
  });

  return `${path} Z`;
}

const formatClock = (seconds) => {
  const safe = Math.max(0, Math.floor(Number(seconds) || 0));
  const minutes = Math.floor(safe / 60);
  const rest = safe % 60;
  return `${toMyanmarDigits(String(minutes).padStart(2, "0"))}:${toMyanmarDigits(
    String(rest).padStart(2, "0"),
  )}`;
};

function computeLayout(width, height, cols, rows) {
  if (
    !Number.isFinite(width) ||
    !Number.isFinite(height) ||
    width <= 0 ||
    height <= 0 ||
    cols <= 0 ||
    rows <= 0
  ) {
    return null;
  }

  const minDimension = Math.min(width, height);
  const pad = Math.max(8, Math.round(minDimension * 0.04));
  const gap = Math.max(16, Math.round(minDimension * 0.08));
  const availW = width - pad * 2;
  const availH = height - pad * 2;
  if (availW <= 0 || availH <= 0) return null;

  const horizontal = availW > availH * 1.12;
  const rawCell = horizontal
    ? Math.min((availW - gap) / (cols * 2), availH / rows)
    : Math.min(availW / cols, (availH - gap) / (rows * 2));
  const cell = Math.floor(rawCell);
  if (!Number.isFinite(cell) || cell < 1) return null;

  const boardWidth = cell * cols;
  const boardHeight = cell * rows;
  let boardX;
  let boardY;
  let trayX;
  let trayY;

  if (horizontal) {
    const totalWidth = boardWidth * 2 + gap;
    const totalHeight = boardHeight;
    boardX = Math.round((width - totalWidth) / 2);
    boardY = Math.round((height - totalHeight) / 2);
    trayX = boardX + boardWidth + gap;
    trayY = boardY;
  } else {
    const totalWidth = boardWidth;
    const totalHeight = boardHeight * 2 + gap;
    boardX = Math.round((width - totalWidth) / 2);
    boardY = Math.round((height - totalHeight) / 2);
    trayX = boardX;
    trayY = boardY + boardHeight + gap;
  }

  return {
    cell,
    pad,
    gap,
    horizontal,
    board: {
      x: boardX,
      y: boardY,
      width: boardWidth,
      height: boardHeight,
    },
    tray: {
      x: trayX,
      y: trayY,
      width: boardWidth,
      height: boardHeight,
    },
  };
}

function getPiecePosition(pieceId, layout, roundData, placed) {
  if (placed.has(pieceId)) {
    const col = pieceId % roundData.cols;
    const row = Math.floor(pieceId / roundData.cols);
    return {
      x: layout.board.x + col * layout.cell,
      y: layout.board.y + row * layout.cell,
    };
  }

  const trayIndex = roundData.trayIndexByPiece.get(pieceId) ?? pieceId;
  const col = trayIndex % roundData.cols;
  const row = Math.floor(trayIndex / roundData.cols);
  return {
    x: layout.tray.x + col * layout.cell,
    y: layout.tray.y + row * layout.cell,
  };
}

function findNearestSlot(centerX, centerY, layout, cols, rows) {
  if (!layout) return null;
  const { board, cell } = layout;
  const fx = (centerX - board.x) / cell;
  const fy = (centerY - board.y) / cell;
  if (!Number.isFinite(fx) || !Number.isFinite(fy)) return null;

  const col = Math.max(0, Math.min(cols - 1, Math.round(fx - 0.5)));
  const row = Math.max(0, Math.min(rows - 1, Math.round(fy - 0.5)));
  const slotCenterX = board.x + (col + 0.5) * cell;
  const slotCenterY = board.y + (row + 0.5) * cell;
  const distance = Math.hypot(centerX - slotCenterX, centerY - slotCenterY);

  if (distance > cell * TARGET_HIGHLIGHT_FACTOR) return null;
  return { index: row * cols + col, distance };
}

function JigsawArtworkImage({ src, col, row, cols, rows, cell }) {
  if (!src) return null;

  return (
    <image
      href={src}
      x={-col * cell}
      y={-row * cell}
      width={cols * cell}
      height={rows * cell}
      preserveAspectRatio="xMidYMid slice"
    />
  );
}

function JigsawSlotShape({
  clipId,
  path,
  artwork,
  col,
  row,
  cols,
  rows,
  cell,
  bleed,
  stroke,
  strokeWidth,
  strokeDasharray,
  fill = "transparent",
  guideOpacity = 0,
  guideClassName = "",
  guideFilter,
}) {
  const size = cell + bleed * 2;
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox={`${-bleed} ${-bleed} ${size} ${size}`}
      className="pointer-events-none absolute overflow-visible"
      style={{ left: -bleed, top: -bleed, width: size, height: size }}
    >
      {artwork && guideOpacity > 0 ? (
        <defs>
          <clipPath id={clipId} clipPathUnits="userSpaceOnUse">
            <path d={path} />
          </clipPath>
        </defs>
      ) : null}
      {fill !== "transparent" ? <path d={path} fill={fill} /> : null}
      {artwork && guideOpacity > 0 ? (
        <g
          clipPath={`url(#${clipId})`}
          opacity={guideOpacity}
          className={guideClassName}
          style={guideFilter ? { filter: guideFilter } : undefined}
        >
          <JigsawArtworkImage
            src={artwork}
            col={col}
            row={row}
            cols={cols}
            rows={rows}
            cell={cell}
          />
        </g>
      ) : null}
      <path
        d={path}
        fill="none"
        stroke={stroke}
        strokeWidth={strokeWidth}
        strokeLinejoin="round"
        strokeLinecap="round"
        strokeDasharray={strokeDasharray}
      />
    </svg>
  );
}

function JigsawPiece({
  pieceId,
  path,
  artwork,
  col,
  row,
  cols,
  rows,
  cell,
  bleed,
  isDragging,
  isPlaced,
  isWrong,
}) {
  const clipId = `jigsaw-piece-clip-${pieceId}`;
  const size = cell + bleed * 2;
  const strokeWidth = Math.max(
    1.15,
    cell * (isDragging ? 0.022 : 0.016),
  );
  const stroke = isWrong
    ? "rgba(253, 164, 175, 0.98)"
    : isDragging
      ? "rgba(254, 243, 199, 1)"
      : isPlaced
        ? "rgba(253, 230, 138, 0.7)"
        : "rgba(253, 230, 138, 0.9)";
  const shadow = isDragging
    ? "drop-shadow(0 10px 12px rgba(0, 0, 0, 0.66))"
    : isPlaced
      ? "drop-shadow(0 2px 2px rgba(0, 0, 0, 0.32))"
      : "drop-shadow(0 5px 6px rgba(0, 0, 0, 0.52))";

  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox={`${-bleed} ${-bleed} ${size} ${size}`}
      className="pointer-events-none absolute overflow-visible"
      style={{ left: -bleed, top: -bleed, width: size, height: size }}
    >
      <defs>
        <clipPath id={clipId} clipPathUnits="userSpaceOnUse">
          <path d={path} />
        </clipPath>
      </defs>
      <g style={{ filter: shadow }}>
        <g clipPath={`url(#${clipId})`}>
          {artwork ? (
            <JigsawArtworkImage
              src={artwork}
              col={col}
              row={row}
              cols={cols}
              rows={rows}
              cell={cell}
            />
          ) : (
            <path d={path} fill="rgba(15, 23, 42, 0.95)" />
          )}
          <path
            d={path}
            fill="none"
            stroke="rgba(255, 255, 255, 0.5)"
            strokeWidth={Math.max(0.7, strokeWidth * 0.42)}
            strokeLinejoin="round"
          />
        </g>
        <path
          d={path}
          fill="none"
          stroke={stroke}
          strokeWidth={strokeWidth}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}

function BriefingScreen({ modeId, onSelectMode, onStart, onBack }) {
  return (
    <div className="relative flex h-screen w-full flex-col overflow-hidden bg-[#020617] text-white">
      <div className="pointer-events-none absolute -top-24 left-1/4 size-96 rounded-full bg-rose-500/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 right-1/4 size-96 rounded-full bg-amber-500/10 blur-3xl" />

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
            <span className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-rose-300/20 bg-rose-400/10 px-3.5 text-[10px] font-black uppercase tracking-[0.2em] text-rose-200">
              <Puzzle className="size-3.5" aria-hidden="true" />
              Jigsaw Puzzle
            </span>
          </header>

          <section className="rounded-[2rem] border border-white/10 bg-white/[0.05] p-5 shadow-2xl backdrop-blur-2xl sm:rounded-[2.5rem] sm:p-8">
            <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
              <div className="inline-flex size-16 shrink-0 items-center justify-center rounded-[1.5rem] border border-rose-200/25 bg-linear-to-br from-rose-500 to-pink-700 text-white shadow-xl shadow-rose-950/30">
                <Puzzle className="size-8" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-black uppercase tracking-[0.3em] text-rose-300/80">
                  Magway Prominent Figures
                </p>
                <h1 className="mt-1 text-2xl font-black leading-tight text-white sm:text-4xl">
                  မကွေး ပုံစံပြား ပဟေဋ္ဌိ
                </h1>
              </div>
            </div>

            <p className="mt-4 text-sm font-bold leading-7 text-slate-300">
              မကွေးတိုင်း ထင်ရှားပုဂ္ဂိုလ်တစ်ဦး၏ ပုံကို ပြားများဖြင့် ပြန်လည်
              တပ်ဆင်ပါ။ ပြီးဆုံးလျှင် ပုဂ္ဂိုလ်အမည် ခန့်မှန်းမေးခွန်းတစ်ခုဖြင့်{" "}
              {toMyanmarDigits(MAGWAY_PUZZLE_MODES.kid.score.correctBonus)}{" "}
              မှတ် ထပ်ရနိုင်သည်။
            </p>

            <div className="mt-5">
              <p className="text-xs font-black text-slate-200">
                အခက်အလွယ် ရွေးပါ
              </p>
              <div
                className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-3"
                role="group"
                aria-label="ပဟေဋ္ဌိ အခက်အလွယ် ရွေးချယ်စရာများ"
              >
                {MAGWAY_PUZZLE_MODE_IDS.map((id) => {
                  const config = MAGWAY_PUZZLE_MODES[id];
                  const isActive = modeId === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => onSelectMode(id)}
                      className={`flex min-h-28 flex-col items-start justify-between gap-1.5 rounded-2xl border px-3.5 py-3 text-left transition-all active:scale-[0.98] ${
                        isActive
                          ? "border-amber-300/60 bg-amber-400/15 text-amber-50 shadow-lg shadow-amber-950/30"
                          : "border-white/10 bg-slate-950/40 text-slate-300"
                      }`}
                    >
                      <div className="flex w-full items-center justify-between gap-2">
                        <span className="text-sm font-black text-white">
                          {config.nameMy}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-slate-300">
                          <Grid3X3 className="size-3" aria-hidden="true" />
                          {toMyanmarDigits(config.cols)}×
                          {toMyanmarDigits(config.rows)}
                        </span>
                      </div>
                      <span className="text-[10px] font-black uppercase tracking-[0.2em] text-amber-200/70">
                        {config.label}
                      </span>
                      <p className="text-[11px] font-medium leading-5 text-slate-400">
                        {MODE_DESCRIPTIONS[id]}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <div className="rounded-2xl border border-white/10 bg-slate-950/40 p-3.5">
                <div className="flex items-center gap-2 text-amber-200">
                  <MousePointer2 className="size-4 shrink-0" aria-hidden="true" />
                  <p className="text-xs font-black">ဆွဲယူပါ</p>
                </div>
                <p className="mt-1.5 text-[11px] font-medium leading-5 text-slate-400">
                  ဘောင်အောက်ရှိ ပြားတစ်ခုကို အပေါ်ကွက်သို့ ဖျာဖြင့် ဆွဲယူပါ။
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-slate-950/40 p-3.5">
                <div className="flex items-center gap-2 text-emerald-200">
                  <Target className="size-4 shrink-0" aria-hidden="true" />
                  <p className="text-xs font-black">ကွက်မန်းသို့ ချပါ</p>
                </div>
                <p className="mt-1.5 text-[11px] font-medium leading-5 text-slate-400">
                  နေရာမှန်အနီးတွင် လွှတ်လိုက်လျှင် အလိုအလျောက် ကပ်ဝင်သွားမည်။
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-slate-950/40 p-3.5">
                <div className="flex items-center gap-2 text-rose-200">
                  <Sparkles className="size-4 shrink-0" aria-hidden="true" />
                  <p className="text-xs font-black">အပိုမေးခွန်း</p>
                </div>
                <p className="mt-1.5 text-[11px] font-medium leading-5 text-slate-400">
                  ပြီးဆုံးလျှင် ပုဂ္ဂိုလ်အမည်ကို ခန့်မှန်း၍ အမှတ်{" "}
                  {toMyanmarDigits(MAGWAY_PUZZLE_MODES.kid.score.correctBonus)}{" "}
                  ထပ်ရယူပါ။
                </p>
              </div>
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

function BonusScreen({
  roundData,
  bonusChoice,
  onSelect,
  onContinue,
  onSkip,
  onExit,
}) {
  const { figure, options, config, artwork, cols, rows } = roundData;
  const answered = Boolean(bonusChoice);

  return (
    <div className="relative flex h-screen w-full flex-col overflow-hidden bg-[#020617] text-white">
      <div className="pointer-events-none absolute -top-24 right-0 size-96 rounded-full bg-rose-500/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 left-0 size-96 rounded-full bg-amber-500/10 blur-3xl" />

      <div className="relative z-10 min-h-0 flex-1 overflow-y-auto no-scrollbar px-3 py-4 sm:px-5 sm:py-6">
        <div className="mx-auto w-full max-w-2xl">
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
              <p className="text-[9px] font-black uppercase tracking-[0.3em] text-rose-300/80">
                Magway Jigsaw Puzzle
              </p>
              <h1 className="truncate text-base font-black text-white sm:text-xl">
                ပဟေဋ္ဌိ ပြီးဆုံးပါပြီ
              </h1>
            </div>
            <div className="size-12 shrink-0" aria-hidden="true" />
          </header>

          <section className="rounded-[2rem] border border-white/10 bg-white/[0.05] p-4 text-center shadow-2xl backdrop-blur-2xl sm:rounded-[2.5rem] sm:p-6">
            <div className="mx-auto mb-4 w-full max-w-[min(72vw,300px)] overflow-hidden rounded-[1.5rem] border border-amber-200/25 shadow-2xl">
              <div
                className="relative w-full"
                style={{ aspectRatio: `${cols} / ${rows}` }}
              >
                <img
                  src={artwork}
                  alt="ပြီးစီးသော ပဟေဋ္ဌာပုံ"
                  draggable={false}
                  className="absolute inset-0 h-full w-full object-cover"
                  style={{ objectPosition: "center 25%" }}
                />
              </div>
            </div>

            <div className="inline-flex items-center gap-2 rounded-full border border-amber-300/25 bg-amber-400/10 px-3.5 py-1.5 text-[11px] font-black text-amber-200">
              <Sparkles className="size-3.5" aria-hidden="true" />
              အပိုမေးခွန်း • +{toMyanmarDigits(config.score.correctBonus)} မှတ်
            </div>

            <h2 className="mt-3 text-xl font-black leading-relaxed text-white sm:text-2xl">
              ဒီပုံထဲက ပုဂ္ဂိုလ်က ဘယ်သူလဲ?
            </h2>

            <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {options.map((option) => {
                const isCorrectOption = option === figure.name;
                const isSelected = bonusChoice?.selectedName === option;

                let optionClass =
                  "border-white/10 bg-slate-950/50 text-slate-100 active:scale-[0.98]";
                if (answered) {
                  if (isCorrectOption) {
                    optionClass =
                      "border-emerald-300/50 bg-emerald-500/15 text-emerald-100";
                  } else if (isSelected) {
                    optionClass =
                      "border-rose-300/50 bg-rose-500/15 text-rose-100";
                  } else {
                    optionClass =
                      "border-white/5 bg-slate-950/30 text-slate-500 opacity-70";
                  }
                }

                return (
                  <button
                    key={option}
                    type="button"
                    disabled={answered}
                    onClick={() => onSelect(option)}
                    className={`inline-flex min-h-14 items-center justify-center rounded-2xl border px-3 py-2.5 text-center text-[12px] font-black leading-5 transition-all disabled:cursor-default sm:text-[13px] ${optionClass}`}
                  >
                    {option}
                  </button>
                );
              })}
            </div>

            {answered ? (
              <div className="mt-4 space-y-3">
                <div
                  className={`rounded-2xl border p-3.5 text-left ${
                    bonusChoice.correct
                      ? "border-emerald-300/25 bg-emerald-500/10"
                      : "border-rose-300/25 bg-rose-500/10"
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <span
                      className={`inline-flex size-10 shrink-0 items-center justify-center rounded-2xl border ${
                        bonusChoice.correct
                          ? "border-emerald-300/30 bg-emerald-400/15 text-emerald-300"
                          : "border-rose-300/30 bg-rose-400/15 text-rose-300"
                      }`}
                    >
                      {bonusChoice.correct ? (
                        <CheckCircle2 className="size-5" aria-hidden="true" />
                      ) : (
                        <XCircle className="size-5" aria-hidden="true" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <p
                        className={`text-sm font-black leading-6 ${
                          bonusChoice.correct
                            ? "text-emerald-300"
                            : "text-rose-300"
                        }`}
                      >
                        {bonusChoice.correct
                          ? "မှန်ကန်သည်!"
                          : bonusChoice.skipped
                            ? "အဖြေ မရွေးခဲ့ပါ"
                            : "မှားသွားသည်"}
                      </p>
                      <p className="mt-0.5 text-[11px] font-bold leading-5 text-slate-300">
                        {bonusChoice.correct
                          ? `+${toMyanmarDigits(bonusChoice.earned)} မှတ် ရရှိသည်`
                          : `အဖြေမှန် — ${figure.name}`}
                      </p>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onContinue}
                  className="inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-linear-to-r from-amber-400 to-yellow-500 px-4 py-3 text-sm font-black text-slate-950 shadow-lg shadow-amber-950/30 transition-all active:scale-[0.98]"
                >
                  အတ္ထုပ္ပတ္တိနှင့် ရမှတ် ကြည့်ရန်
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onSkip}
                className="mt-4 inline-flex min-h-12 w-full items-center justify-center rounded-2xl border border-white/10 bg-white/5 px-4 py-2.5 text-xs font-black text-slate-300 transition-all active:scale-[0.98]"
              >
                မဖြေဘဲ ရလဒ်ကြည့်ရန်
              </button>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

function ResultScreen({
  result,
  scores,
  playerName,
  onPlayerNameChange,
  onSave,
  savedDate,
  highlightIndex,
  onReplay,
  onChangeMode,
  onExit,
}) {
  const config = result.config ?? MAGWAY_PUZZLE_MODES[result.modeId];
  const saved = Boolean(savedDate);
  const showSaveForm = result.topScore && !saved;

  let headline = "ထပ်ကြိုးစားကြည့်ပါ!";
  if (result.bonusCorrect && result.accuracy === 100) {
    headline = "အမှတ်ပြည့် အနိုင်ရသည်!";
  } else if (result.bonusCorrect) {
    headline = "ပုံစံပြားနှင့် အဖြေ မှန်ကန်သည်!";
  } else if (result.accuracy === 100) {
    headline = "ပုံစံပြား ပြီးစီးသည်!";
  } else if (result.accuracy >= 70) {
    headline = "ကောင်းသော ကစားပွဲဖြစ်သည်!";
  }

  return (
    <div className="relative flex h-screen w-full flex-col overflow-hidden bg-[#020617] text-white">
      <div className="pointer-events-none absolute -top-24 right-0 size-96 rounded-full bg-amber-500/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 left-0 size-96 rounded-full bg-rose-500/10 blur-3xl" />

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
              <p className="text-[9px] font-black uppercase tracking-[0.3em] text-rose-300/80">
                Magway Jigsaw Puzzle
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
              Puzzle Complete • {config.nameMy}
            </p>
            <h2 className="mt-1 text-2xl font-black leading-tight text-white sm:text-4xl">
              {headline}
            </h2>

            <p className="mt-3 font-mono text-5xl font-black text-amber-300 sm:text-6xl">
              {toMyanmarDigits(result.score.toLocaleString("en-US"))}
            </p>
            <p className="mt-1 text-[10px] font-bold text-slate-500">
              ရမှတ် ({toMyanmarDigits(config.cols)}×
              {toMyanmarDigits(config.rows)} ပြားများ
              {result.bonusCorrect
                ? ` • အပိုမေးခွန်း +${toMyanmarDigits(result.bonusEarned)}`
                : ""}
              )
            </p>

            <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              <div className="rounded-2xl border border-white/10 bg-slate-950/40 px-2 py-3.5">
                <p className="text-[10px] font-black text-slate-500">အချိန်</p>
                <p className="mt-1 font-mono text-lg font-black text-sky-300 sm:text-2xl">
                  {formatClock(result.seconds)}
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-slate-950/40 px-2 py-3.5">
                <p className="text-[10px] font-black text-slate-500">မှားမှု</p>
                <p className="mt-1 font-mono text-lg font-black text-rose-300 sm:text-2xl">
                  {toMyanmarDigits(result.misses)}
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-slate-950/40 px-2 py-3.5">
                <p className="text-[10px] font-black text-slate-500">
                  အပိုမေးခွန်း
                </p>
                <p className="mt-1 font-mono text-lg font-black text-amber-300 sm:text-2xl">
                  {result.bonusCorrect
                    ? `+${toMyanmarDigits(result.bonusEarned)}`
                    : "၀"}
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-slate-950/40 px-2 py-3.5">
                <p className="text-[10px] font-black text-slate-500">တိကျမှု</p>
                <p className="mt-1 font-mono text-lg font-black text-emerald-300 sm:text-2xl">
                  {toMyanmarDigits(result.accuracy)}%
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
              title={`အကောင်းဆုံး ၁၀ ဦး — ${config.label}`}
              highlightIndex={highlightIndex}
            />
          </div>

          <div className="mt-3">
            <FigureFactCard figure={result.figure} showClues />
          </div>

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
              onClick={onChangeMode}
              className="inline-flex min-h-14 items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-black text-slate-200 transition-all active:scale-[0.98]"
            >
              <Layers className="size-4.5" aria-hidden="true" />
              အခက်အလွယ် ပြောင်းရန်
            </button>
            <button
              type="button"
              onClick={onExit}
              className="inline-flex min-h-14 items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-black text-slate-200 transition-all active:scale-[0.98] sm:col-span-2"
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

export default function MagwayPuzzleGame({ onBack }) {
  const [phase, setPhase] = useState("briefing");
  const [modeId, setModeId] = useState(
    MAGWAY_PUZZLE_MODE_IDS[0] ?? "kid",
  );
  const [roundData, setRoundData] = useState(null);
  const [placed, setPlaced] = useState(() => new Set());
  const [misses, setMisses] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [puzzleSeconds, setPuzzleSeconds] = useState(0);
  const [dragState, setDragState] = useState(null);
  const [wrongPieceId, setWrongPieceId] = useState(null);
  const [finishing, setFinishing] = useState(false);
  const [bonusChoice, setBonusChoice] = useState(null);
  const [result, setResult] = useState(null);
  const [playerName, setPlayerName] = useState(() => createGuestName());
  const [savedDate, setSavedDate] = useState(null);
  const [stageSize, setStageSize] = useState({ width: 0, height: 0 });

  const fallbackModeId = MAGWAY_PUZZLE_MODE_IDS[0] ?? "kid";
  const modeConfig =
    MAGWAY_PUZZLE_MODES[modeId] ?? MAGWAY_PUZZLE_MODES[fallbackModeId];
  const activeStorageKey = result?.storageKey ?? modeConfig.storageKey;
  const { scores, addScore } = useTop10(activeStorageKey);

  const stageRef = useRef(null);
  const dragSessionRef = useRef(null);
  const dragCleanupRef = useRef(null);
  const startedAtRef = useRef(0);
  const placedRef = useRef(new Set());
  const missesRef = useRef(0);
  const geometryRef = useRef(null);
  const finishTimerRef = useRef(null);
  const wrongFlashTimerRef = useRef(null);
  const mountedRef = useRef(true);
  const finishingRef = useRef(false);

  const layout = useMemo(
    () =>
      roundData
        ? computeLayout(
            stageSize.width,
            stageSize.height,
            roundData.cols,
            roundData.rows,
          )
        : null,
    [roundData, stageSize],
  );

  const jigsawEdgeMap = useMemo(
    () =>
      roundData
        ? createJigsawEdgeMap(roundData.cols, roundData.rows)
        : null,
    [roundData],
  );

  geometryRef.current = { layout, roundData, placed };

  const cleanupDragListeners = useCallback(() => {
    if (dragCleanupRef.current) {
      dragCleanupRef.current();
      dragCleanupRef.current = null;
    }
  }, []);

  // Stop music and release any drag listeners when leaving the component.
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      cleanupDragListeners();
      clearTimeout(finishTimerRef.current);
      clearTimeout(wrongFlashTimerRef.current);
      stopSound(MAGWAY_SOUNDS.puzzleMusic);
    };
  }, [cleanupDragListeners]);

  // Never leave a drag session dangling when the phase changes.
  useEffect(() => {
    if (phase !== "playing") {
      cleanupDragListeners();
      dragSessionRef.current = null;
      setDragState(null);
    }
  }, [phase, cleanupDragListeners]);

  // ResizeObserver keeps the board + tray fitted to the viewport without
  // creating any page scroll.
  useLayoutEffect(() => {
    if (phase !== "playing") return undefined;
    const node = stageRef.current;
    if (!node) return undefined;

    const measure = () => {
      if (!mountedRef.current) return;
      const rect = node.getBoundingClientRect();
      const nextWidth = Math.round(rect.width * 100) / 100;
      const nextHeight = Math.round(rect.height * 100) / 100;
      setStageSize((previous) => {
        if (
          Math.abs(previous.width - nextWidth) < 0.5 &&
          Math.abs(previous.height - nextHeight) < 0.5
        ) {
          return previous;
        }
        return { width: nextWidth, height: nextHeight };
      });
    };

    measure();
    let observer = null;
    if (typeof ResizeObserver === "function") {
      observer = new ResizeObserver(measure);
      observer.observe(node);
    }
    window.addEventListener("resize", measure);

    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [phase]);

  useEffect(() => {
    if (phase !== "playing") return undefined;
    const timer = setInterval(() => {
      setElapsedSeconds(
        Math.max(0, Math.floor((Date.now() - startedAtRef.current) / 1000)),
      );
    }, 400);
    return () => clearInterval(timer);
  }, [phase]);

  const handleExit = () => {
    stopSound(MAGWAY_SOUNDS.puzzleMusic);
    cleanupDragListeners();
    onBack();
  };

  const startGame = (targetModeId) => {
    const nextModeId = MAGWAY_PUZZLE_MODES[targetModeId]
      ? targetModeId
      : fallbackModeId;
    const config = MAGWAY_PUZZLE_MODES[nextModeId];
    const figure = pickPuzzleFigure(MAGWAY_FIGURES);
    if (!figure) return;

    const pieceCount = config.cols * config.rows;
    const trayOrder = shuffle(
      Array.from({ length: pieceCount }, (_, index) => index),
    );
    const trayIndexByPiece = new Map(
      trayOrder.map((pieceId, trayIndex) => [pieceId, trayIndex]),
    );

    const nextRound = {
      modeId: nextModeId,
      config,
      figure,
      artwork: getFigureArtworkSource(figure, { conceal: true }),
      cols: config.cols,
      rows: config.rows,
      pieceCount,
      trayOrder,
      trayIndexByPiece,
      options: buildNameOptions(figure, MAGWAY_FIGURES, 3),
      storageKey: config.storageKey,
    };

    cleanupDragListeners();
    dragSessionRef.current = null;
    clearTimeout(finishTimerRef.current);
    clearTimeout(wrongFlashTimerRef.current);
    finishingRef.current = false;
    placedRef.current = new Set();
    missesRef.current = 0;
    startedAtRef.current = Date.now();

    setModeId(nextModeId);
    setRoundData(nextRound);
    setPlaced(new Set());
    setMisses(0);
    setElapsedSeconds(0);
    setPuzzleSeconds(0);
    setDragState(null);
    setWrongPieceId(null);
    setFinishing(false);
    setBonusChoice(null);
    setResult(null);
    setPlayerName(createGuestName());
    setSavedDate(null);
    playSound(MAGWAY_SOUNDS.puzzleMusic);
    setPhase("playing");
  };

  const handlePiecePointerDown = (pieceId, event) => {
    if (phase !== "playing" || finishingRef.current) return;
    if (placedRef.current.has(pieceId)) return;
    if (dragSessionRef.current) return;
    if (event.pointerType === "mouse" && event.button !== 0) return;
    if (event.isPrimary === false) return;

    const geometry = geometryRef.current;
    if (!geometry?.layout || !geometry.roundData) return;

    event.preventDefault();
    event.stopPropagation();

    const startPos = getPiecePosition(
      pieceId,
      geometry.layout,
      geometry.roundData,
      geometry.placed,
    );
    const session = {
      pointerId: event.pointerId,
      pieceId,
      startX: event.clientX,
      startY: event.clientY,
      originX: startPos.x,
      originY: startPos.y,
      lastX: startPos.x,
      lastY: startPos.y,
      moved: false,
      targetSlot: null,
    };
    dragSessionRef.current = session;
    setDragState({
      pieceId,
      x: startPos.x,
      y: startPos.y,
      targetSlot: null,
    });

    const finishDrag = (cancelled) => {
      cleanupDragListeners();
      if (dragSessionRef.current !== session) return;
      dragSessionRef.current = null;

      if (cancelled || !session.moved) {
        setDragState(null);
        return;
      }

      const currentGeometry = geometryRef.current;
      if (!currentGeometry?.layout || !currentGeometry.roundData) {
        setDragState(null);
        return;
      }

      const currentLayout = currentGeometry.layout;
      const currentRound = currentGeometry.roundData;
      const cell = currentLayout.cell;
      const nearest = findNearestSlot(
        session.lastX + cell / 2,
        session.lastY + cell / 2,
        currentLayout,
        currentRound.cols,
        currentRound.rows,
      );
      const isCorrect = Boolean(
        nearest &&
          nearest.index === pieceId &&
          nearest.distance <= cell * SNAP_DISTANCE_FACTOR &&
          !placedRef.current.has(pieceId),
      );

      setDragState(null);

      if (!isCorrect) {
        missesRef.current += 1;
        setMisses(missesRef.current);
        playSound("wrong");
        vibrate([35, 55]);
        setWrongPieceId(pieceId);
        clearTimeout(wrongFlashTimerRef.current);
        wrongFlashTimerRef.current = setTimeout(() => {
          if (mountedRef.current) {
            setWrongPieceId((current) =>
              current === pieceId ? null : current,
            );
          }
        }, 420);
        return;
      }

      const nextPlaced = new Set(placedRef.current);
      nextPlaced.add(pieceId);
      placedRef.current = nextPlaced;
      setPlaced(nextPlaced);
      playSound("correct");
      vibrate(20);

      if (nextPlaced.size >= currentRound.pieceCount) {
        finishingRef.current = true;
        setFinishing(true);
        clearTimeout(finishTimerRef.current);
        finishTimerRef.current = setTimeout(() => {
          if (!mountedRef.current) return;
          const seconds = Math.max(
            1,
            Math.round((Date.now() - startedAtRef.current) / 1000),
          );
          setPuzzleSeconds(seconds);
          setElapsedSeconds(seconds);
          setBonusChoice(null);
          finishingRef.current = false;
          setFinishing(false);
          setPhase("bonus");
        }, 680);
      }
    };

    const handleMove = (moveEvent) => {
      if (moveEvent.pointerId !== session.pointerId) return;
      if (dragSessionRef.current !== session) return;
      if (moveEvent.cancelable) moveEvent.preventDefault();

      const dx = moveEvent.clientX - session.startX;
      const dy = moveEvent.clientY - session.startY;
      if (!session.moved && Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
      session.moved = true;

      const x = session.originX + dx;
      const y = session.originY + dy;
      session.lastX = x;
      session.lastY = y;

      const currentGeometry = geometryRef.current;
      if (!currentGeometry?.layout || !currentGeometry.roundData) return;
      const currentLayout = currentGeometry.layout;
      const currentRound = currentGeometry.roundData;
      const nearest = findNearestSlot(
        x + currentLayout.cell / 2,
        y + currentLayout.cell / 2,
        currentLayout,
        currentRound.cols,
        currentRound.rows,
      );
      const targetSlot =
        nearest && nearest.distance <= currentLayout.cell * TARGET_HIGHLIGHT_FACTOR
          ? nearest.index
          : null;
      session.targetSlot = targetSlot;

      setDragState((previous) => {
        if (!previous || previous.pieceId !== pieceId) return previous;
        if (
          previous.x === x &&
          previous.y === y &&
          previous.targetSlot === targetSlot
        ) {
          return previous;
        }
        return { pieceId, x, y, targetSlot };
      });
    };

    const handleUp = (upEvent) => {
      if (upEvent.pointerId !== session.pointerId) return;
      finishDrag(false);
    };
    const handleCancel = (cancelEvent) => {
      if (cancelEvent.pointerId !== session.pointerId) return;
      finishDrag(true);
    };
    const handleBlur = () => finishDrag(true);

    window.addEventListener("pointermove", handleMove, { passive: false });
    window.addEventListener("pointerup", handleUp);
    window.addEventListener("pointercancel", handleCancel);
    window.addEventListener("blur", handleBlur);

    dragCleanupRef.current = () => {
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerup", handleUp);
      window.removeEventListener("pointercancel", handleCancel);
      window.removeEventListener("blur", handleBlur);
    };
  };

  const finalizeResult = (choice) => {
    if (!roundData) return;
    const bonusCorrect = Boolean(choice?.correct);
    const bonusEarned = bonusCorrect
      ? roundData.config.score.correctBonus
      : 0;
    const finalScore = calculatePuzzleScore({
      mode: roundData.modeId,
      misses: missesRef.current,
      seconds: puzzleSeconds,
      bonusCorrect,
    });
    const baseScore = calculatePuzzleScore({
      mode: roundData.modeId,
      misses: missesRef.current,
      seconds: puzzleSeconds,
      bonusCorrect: false,
    });
    const accuracy =
      roundData.pieceCount > 0
        ? Math.round(
            (roundData.pieceCount /
              (roundData.pieceCount + missesRef.current)) *
              100,
          )
        : 0;
    const candidate = {
      name: createGuestName(),
      score: finalScore,
      time: puzzleSeconds,
      moves: missesRef.current,
      accuracy,
    };
    const topScore = qualifiesForTop10(
      readTop10(roundData.storageKey),
      candidate,
    );

    stopSound(MAGWAY_SOUNDS.puzzleMusic);
    setResult({
      modeId: roundData.modeId,
      config: roundData.config,
      storageKey: roundData.storageKey,
      figure: roundData.figure,
      artwork: roundData.artwork,
      cols: roundData.cols,
      rows: roundData.rows,
      score: finalScore,
      baseScore,
      bonusEarned,
      bonusCorrect,
      selectedName: choice?.selectedName ?? null,
      skipped: Boolean(choice?.skipped),
      seconds: puzzleSeconds,
      misses: missesRef.current,
      accuracy,
      topScore,
    });
    setPlayerName(createGuestName());
    setSavedDate(null);
    setPhase("result");
    if (bonusCorrect) playSound("yay");
    else playSound("levelUp");
  };

  const handleBonusSelect = (optionName) => {
    if (phase !== "bonus" || bonusChoice || !roundData) return;
    const isCorrect = optionName === roundData.figure.name;
    const earned = isCorrect
      ? roundData.config.score.correctBonus
      : 0;
    setBonusChoice({
      selectedName: optionName,
      correct: isCorrect,
      earned,
      skipped: false,
    });
    if (isCorrect) {
      playSound("correct");
      vibrate(20);
    } else {
      playSound("wrong");
      vibrate([35, 55]);
    }
  };

  const handleSave = () => {
    if (!result || savedDate) return;
    const name = playerName.trim();
    if (!name) return;

    const entry = {
      name,
      score: result.score,
      time: result.seconds,
      moves: result.misses,
      accuracy: result.accuracy,
      date: new Date().toISOString(),
    };
    addScore(entry);
    setSavedDate(entry.date);
    playSound("levelUp");
  };

  const handleChangeMode = () => {
    stopSound(MAGWAY_SOUNDS.puzzleMusic);
    cleanupDragListeners();
    setBonusChoice(null);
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
        scores={scores}
        playerName={playerName}
        onPlayerNameChange={setPlayerName}
        onSave={handleSave}
        savedDate={savedDate}
        highlightIndex={highlightIndex}
        onReplay={() => startGame(result.modeId)}
        onChangeMode={handleChangeMode}
        onExit={handleExit}
      />
    );
  }

  if (phase === "bonus" && roundData) {
    return (
      <BonusScreen
        roundData={roundData}
        bonusChoice={bonusChoice}
        onSelect={handleBonusSelect}
        onContinue={() => finalizeResult(bonusChoice)}
        onSkip={() =>
          finalizeResult({
            selectedName: null,
            correct: false,
            earned: 0,
            skipped: true,
          })
        }
        onExit={handleExit}
      />
    );
  }

  if (phase !== "playing" || !roundData) {
    return (
      <BriefingScreen
        modeId={modeId}
        onSelectMode={setModeId}
        onStart={() => startGame(modeId)}
        onBack={handleExit}
      />
    );
  }

  const { cols, rows, pieceCount, config, artwork } = roundData;
  const cell = layout?.cell ?? 0;
  const bleed = Math.ceil(cell * JIGSAW_BLEED_RATIO);
  const pieceIds = Array.from({ length: pieceCount }, (_, index) => index);
  const traySlots = pieceIds;

  return (
    <div className="relative flex h-screen w-full flex-col overflow-hidden overscroll-none bg-[#020617] text-white select-none">
      <div className="pointer-events-none absolute -top-28 left-1/3 size-80 rounded-full bg-rose-500/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-28 right-1/4 size-80 rounded-full bg-amber-500/10 blur-3xl" />

      <header className="relative z-10 mx-auto flex w-full max-w-7xl shrink-0 items-center justify-between gap-2 px-3 pb-2 pt-3 sm:gap-4 sm:px-5 sm:pt-4">
        <button
          type="button"
          onClick={handleExit}
          className="inline-flex size-12 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-white/5 text-slate-200 transition-all active:scale-95"
          aria-label="မီနူးသို့ ပြန်သွားရန်"
        >
          <ArrowLeft className="size-5" aria-hidden="true" />
        </button>

        <div className="min-w-0 flex-1 text-center">
          <p className="text-[8px] font-black uppercase tracking-[0.3em] text-rose-300/80 sm:text-[9px]">
            Magway Jigsaw Puzzle
          </p>
          <h1 className="truncate text-sm font-black text-white sm:text-base md:text-lg">
            မကွေး ပုံစံပြား ပဟေဋ္ဌိ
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
            aria-label={`ပြီးစီးသော ပြား ${placed.size} / ${pieceCount}`}
          >
            <Puzzle className="size-4 text-amber-300" aria-hidden="true" />
            <span>
              {toMyanmarDigits(placed.size)}/{toMyanmarDigits(pieceCount)}
            </span>
          </div>
        </div>
      </header>

      <div className="relative z-10 mx-auto flex w-full max-w-7xl shrink-0 items-center justify-between gap-2 px-3 pb-1.5 sm:px-5">
        <p className="min-w-0 truncate text-[10px] font-bold text-slate-400 sm:text-xs">
          ပုံအစိတ်အပိုင်းများကို နေရာမှန်သို့ ဆွဲယူတပ်ဆင်ပါ
        </p>
        <div className="flex shrink-0 items-center gap-1.5">
          {misses > 0 ? (
            <span className="rounded-full border border-rose-300/20 bg-rose-400/10 px-2.5 py-1 text-[10px] font-black text-rose-200">
              မှားမှု {toMyanmarDigits(misses)}
            </span>
          ) : null}
          <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[10px] font-black text-slate-300">
            {config.nameMy} • {toMyanmarDigits(cols)}×{toMyanmarDigits(rows)}
          </span>
        </div>
      </div>

      <main className="relative z-10 mx-auto flex min-h-0 w-full max-w-7xl flex-1 flex-col px-2 pb-2 sm:px-4 sm:pb-3">
        <div
          ref={stageRef}
          className="magway-drag-surface relative min-h-0 w-full flex-1 overflow-hidden rounded-[1.75rem] border border-white/10 bg-slate-900/35 shadow-2xl backdrop-blur-xl"
        >
          {layout && jigsawEdgeMap ? (
            <>
              <div
                aria-hidden="true"
                className="pointer-events-none absolute rounded-[14px] border border-amber-300/25 bg-slate-950/40"
                style={{
                  left: layout.board.x - 4,
                  top: layout.board.y - 4,
                  width: layout.board.width + 8,
                  height: layout.board.height + 8,
                }}
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute rounded-[14px] border border-dashed border-white/10 bg-slate-950/30"
                style={{
                  left: layout.tray.x - 4,
                  top: layout.tray.y - 4,
                  width: layout.tray.width + 8,
                  height: layout.tray.height + 8,
                }}
              />

              <div className="magway-drag-surface pointer-events-none absolute inset-0 overflow-visible">
                {traySlots.map((_, slotIndex) => {
                  if (placed.has(slotIndex)) return null;

                  const col = slotIndex % cols;
                  const row = Math.floor(slotIndex / cols);
                  const isTarget = dragState?.targetSlot === slotIndex;
                  const targetCorrect =
                    isTarget && dragState?.pieceId === slotIndex;
                  const showGuide = Boolean(config.showGuide);
                  const guideStyle = config.guideStyle ?? "reference";
                  const signs = getJigsawEdgeSigns(
                    jigsawEdgeMap,
                    slotIndex,
                    cols,
                    rows,
                  );
                  const path = buildJigsawPath(signs, cell);
                  const stroke = isTarget
                    ? targetCorrect
                      ? "rgba(110, 231, 183, 0.98)"
                      : "rgba(253, 164, 175, 0.95)"
                    : guideStyle === "ghost"
                      ? "rgba(255, 255, 255, 0.26)"
                      : "rgba(255, 255, 255, 0.22)";
                  const fill = isTarget
                    ? targetCorrect
                      ? "rgba(52, 211, 153, 0.16)"
                      : "rgba(251, 113, 133, 0.14)"
                    : guideStyle === "ghost"
                      ? "rgba(2, 6, 23, 0.22)"
                      : "rgba(2, 6, 23, 0.34)";
                  const dash =
                    !isTarget && guideStyle === "ghost"
                      ? `${Math.max(4, cell * 0.055)} ${Math.max(
                          3,
                          cell * 0.04,
                        )}`
                      : undefined;

                  return (
                    <div
                      key={`slot-${slotIndex}`}
                      aria-hidden="true"
                      className="pointer-events-none absolute"
                      style={{
                        left: layout.board.x + col * cell,
                        top: layout.board.y + row * cell,
                        width: cell,
                        height: cell,
                      }}
                    >
                      <JigsawSlotShape
                        clipId={`jigsaw-board-clip-${slotIndex}`}
                        path={path}
                        artwork={showGuide ? artwork : null}
                        col={col}
                        row={row}
                        cols={cols}
                        rows={rows}
                        cell={cell}
                        bleed={bleed}
                        stroke={stroke}
                        strokeWidth={Math.max(
                          1,
                          cell * (isTarget ? 0.028 : 0.016),
                        )}
                        strokeDasharray={dash}
                        fill={fill}
                        guideOpacity={
                          showGuide
                            ? guideStyle === "ghost"
                              ? 0.16
                              : 0.25
                            : 0
                        }
                        guideFilter={
                          guideStyle === "ghost" ? "grayscale(1)" : undefined
                        }
                      />
                    </div>
                  );
                })}

                {traySlots.map((_, trayIndex) => {
                  const col = trayIndex % cols;
                  const row = Math.floor(trayIndex / cols);
                  const occupantId = roundData.trayOrder[trayIndex];
                  const isOccupied =
                    !placed.has(occupantId) &&
                    dragState?.pieceId !== occupantId;
                  const signs = getJigsawEdgeSigns(
                    jigsawEdgeMap,
                    occupantId,
                    cols,
                    rows,
                  );
                  const path = buildJigsawPath(signs, cell);

                  return (
                    <div
                      key={`tray-${trayIndex}`}
                      aria-hidden="true"
                      className="pointer-events-none absolute"
                      style={{
                        left: layout.tray.x + col * cell,
                        top: layout.tray.y + row * cell,
                        width: cell,
                        height: cell,
                      }}
                    >
                      <JigsawSlotShape
                        clipId={`jigsaw-tray-clip-${trayIndex}`}
                        path={path}
                        col={col}
                        row={row}
                        cols={cols}
                        rows={rows}
                        cell={cell}
                        bleed={bleed}
                        stroke={
                          isOccupied
                            ? "rgba(252, 211, 77, 0.24)"
                            : "rgba(255, 255, 255, 0.16)"
                        }
                        strokeWidth={Math.max(1, cell * 0.014)}
                        strokeDasharray={`${Math.max(4, cell * 0.06)} ${Math.max(
                          3,
                          cell * 0.045,
                        )}`}
                        fill={
                          isOccupied
                            ? "rgba(251, 191, 36, 0.035)"
                            : "rgba(255, 255, 255, 0.02)"
                        }
                      />
                    </div>
                  );
                })}

                {pieceIds.map((pieceId) => {
                  const isPlaced = placed.has(pieceId);
                  const isDragging = dragState?.pieceId === pieceId;
                  const isWrong = wrongPieceId === pieceId;
                  const col = pieceId % cols;
                  const row = Math.floor(pieceId / cols);
                  const defaultPosition = getPiecePosition(
                    pieceId,
                    layout,
                    roundData,
                    placed,
                  );
                  const x = isDragging ? dragState.x : defaultPosition.x;
                  const y = isDragging ? dragState.y : defaultPosition.y;
                  const signs = getJigsawEdgeSigns(
                    jigsawEdgeMap,
                    pieceId,
                    cols,
                    rows,
                  );
                  const path = buildJigsawPath(signs, cell);

                  return (
                    <div
                      key={`piece-${pieceId}`}
                      onPointerDown={(event) => {
                        if (!finishing) {
                          handlePiecePointerDown(pieceId, event);
                        }
                      }}
                      aria-label="ပုံစံပြား"
                      className={`magway-drag-surface pointer-events-auto absolute left-0 top-0 touch-none select-none overflow-visible ${
                        isPlaced
                          ? "cursor-default"
                          : "cursor-grab active:cursor-grabbing"
                      }`}
                      style={{
                        width: cell,
                        height: cell,
                        transform: `translate3d(${x}px, ${y}px, 0)${
                          isDragging ? " scale(1.06)" : ""
                        }`,
                        transition: isDragging
                          ? "none"
                          : "transform 200ms cubic-bezier(0.22, 1, 0.36, 1)",
                        zIndex: isDragging ? 50 : isPlaced ? 20 : 10,
                        opacity: isDragging ? 0.96 : 1,
                        touchAction: "none",
                      }}
                    >
                      <JigsawPiece
                        pieceId={pieceId}
                        path={path}
                        artwork={artwork}
                        col={col}
                        row={row}
                        cols={cols}
                        rows={rows}
                        cell={cell}
                        bleed={bleed}
                        isDragging={isDragging}
                        isPlaced={isPlaced}
                        isWrong={isWrong}
                      />
                    </div>
                  );
                })}
              </div>
            </>
          ) : null}
        </div>
      </main>
    </div>
  );
}
