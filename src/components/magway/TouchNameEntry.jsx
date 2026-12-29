import { useState } from "react";
import { Keyboard, RefreshCw, UserRound } from "lucide-react";
import { createGuestName } from "../../utils/magway";

const NAME_PRESETS = [
  "ဧည့်သည်",
  "မကွေးသူရဲကောင်း",
  "ဉာဏ်ရှင်",
  "ရွှေတံခါးစောင့်",
  "သမိုင်းစူးစမ်းသူ",
  "အနုပညာရှင်",
];

/**
 * Touch-first name selector for leaderboard records.
 * A non-empty guest name is supplied by the parent, so saving never requires
 * typing. Preset chips are always available; an optional keyboard input can be
 * opened for machines that have a physical keyboard.
 */
export default function TouchNameEntry({
  value = "",
  onChange,
  label = "ကစားသမားအမည်",
  disabled = false,
  className = "",
}) {
  const [showInput, setShowInput] = useState(false);

  const handleChange = (nextValue) => {
    if (disabled || typeof onChange !== "function") return;
    onChange(nextValue);
  };

  return (
    <div
      className={`rounded-3xl border border-white/10 bg-slate-950/70 p-4 text-white ${className}`}
    >
      <div className="mb-3 flex items-center gap-2">
        <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-2xl border border-amber-300/20 bg-amber-400/10 text-amber-300">
          <UserRound aria-hidden="true" size={17} />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-black leading-6">{label}</p>
          <p className="text-[10px] font-bold leading-4 text-slate-400">
            အောက်က အမည်တစ်ခုကို နှိပ်ရွေးပါ — စာရိုက်ရန် မလိုပါ။
          </p>
        </div>
      </div>

      <div
        className="grid grid-cols-2 gap-2 sm:grid-cols-3"
        role="group"
        aria-label="အမည် ရွေးချယ်စရာများ"
      >
        {NAME_PRESETS.map((name) => {
          const isActive = value === name;

          return (
            <button
              key={name}
              type="button"
              disabled={disabled}
              aria-pressed={isActive}
              onClick={() => handleChange(name)}
              className={`min-h-12 rounded-2xl border px-2 py-2 text-xs font-bold leading-snug transition-all active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-40 sm:text-[13px] ${
                isActive
                  ? "border-amber-300/60 bg-amber-400/20 text-amber-100 shadow-lg shadow-amber-950/30"
                  : "border-white/10 bg-white/5 text-slate-200"
              }`}
            >
              {name}
            </button>
          );
        })}
      </div>

      <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
        <button
          type="button"
          disabled={disabled}
          onClick={() => handleChange(createGuestName())}
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-bold text-slate-200 transition-all active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <RefreshCw aria-hidden="true" size={14} />
          ဧည့်သည်အမည် အသစ်
        </button>

        <button
          type="button"
          disabled={disabled}
          aria-expanded={showInput}
          onClick={() => setShowInput((previous) => !previous)}
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-bold text-slate-200 transition-all active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Keyboard aria-hidden="true" size={15} />
          {showInput ? "ရိုက်ခြင်း ပိတ်ရန်" : "အမည် ရိုက်ရန်"}
        </button>
      </div>

      {showInput ? (
        <label className="mt-3 block">
          <span className="mb-1.5 block text-[11px] font-bold text-slate-400">
            ကီးဘုတ်ဖြင့် အမည်ရိုက်ပါ (မဖြစ်မနေ မဟုတ်ပါ)
          </span>
          <input
            type="text"
            value={value}
            maxLength={30}
            disabled={disabled}
            autoComplete="off"
            onChange={(event) => handleChange(event.target.value)}
            placeholder="ကစားသမားအမည်"
            className="min-h-12 w-full rounded-2xl border border-white/10 bg-white/5 px-4 text-sm font-bold text-white outline-none transition-colors placeholder:text-slate-500 focus:border-amber-300/50 disabled:cursor-not-allowed disabled:opacity-40"
          />
        </label>
      ) : null}

      <p className="sr-only" aria-live="polite">
        ရွေးထားသော အမည် — {value}
      </p>
    </div>
  );
}
