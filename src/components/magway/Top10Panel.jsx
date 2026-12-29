import { Trophy } from "lucide-react";

const RANK_STYLES = [
  "border-amber-300/30 bg-amber-400/20 text-amber-200",
  "border-slate-300/20 bg-slate-300/10 text-slate-200",
  "border-orange-400/25 bg-orange-500/15 text-orange-300",
];

function getDetails(entry) {
  const details = [];

  if (Number.isFinite(Number(entry?.time))) {
    details.push(`${Number(entry.time)} စက္ကန့်`);
  }
  if (Number.isFinite(Number(entry?.moves))) {
    details.push(`${Number(entry.moves)} ကြိမ်`);
  }
  if (Number.isFinite(Number(entry?.accuracy))) {
    details.push(`${Math.round(Number(entry.accuracy))}%`);
  }

  return details.join(" • ");
}

/**
 * Compact Top 10 list shared by result screens.
 * Pass `highlightIndex` when an entry was just saved in this session.
 */
export default function Top10Panel({
  scores = [],
  title = "အကောင်းဆုံး ၁၀ ဦး",
  emptyText = "မှတ်တမ်း မရှိသေးပါ။ ပထမဆုံး စံချိန်တင်သူ ဖြစ်လာပါ။",
  highlightIndex = -1,
  showHeader = true,
  className = "",
}) {
  const list = Array.isArray(scores) ? scores.slice(0, 10) : [];

  return (
    <section
      className={`rounded-3xl border border-white/10 bg-white/5 p-4 backdrop-blur-xl ${className}`}
    >
      {showHeader ? (
        <header className="mb-3 flex items-center gap-2">
          <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-2xl border border-amber-300/20 bg-amber-400/10 text-amber-300">
            <Trophy aria-hidden="true" size={17} />
          </span>
          <h3 className="text-sm font-black leading-snug text-white">
            {title}
          </h3>
        </header>
      ) : null}

      {list.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/10 bg-slate-950/30 px-4 py-6 text-center">
          <Trophy
            aria-hidden="true"
            size={26}
            className="mx-auto mb-2 text-slate-700"
          />
          <p className="text-xs font-bold leading-6 text-slate-400">
            {emptyText}
          </p>
        </div>
      ) : (
        <ol className="space-y-2">
          {list.map((entry, index) => {
            const details = getDetails(entry);
            const isHighlighted = highlightIndex === index;

            return (
              <li
                key={`${entry?.date || "entry"}-${index}`}
                className={`flex min-h-14 items-center gap-3 rounded-2xl border px-3 py-2 ${
                  isHighlighted
                    ? "border-amber-300/45 bg-amber-400/10"
                    : "border-white/5 bg-slate-950/35"
                }`}
              >
                <span
                  className={`inline-flex size-9 shrink-0 items-center justify-center rounded-xl border text-xs font-black ${
                    RANK_STYLES[index] ||
                    "border-white/5 bg-white/5 text-slate-400"
                  }`}
                >
                  {index + 1}
                </span>

                <div className="min-w-0 flex-1">
                  <p
                    className="truncate text-sm font-black leading-6 text-slate-100"
                    title={entry?.name || ""}
                  >
                    {entry?.name || "ဧည့်သည်"}
                  </p>
                  {details ? (
                    <p className="mt-0.5 text-[10px] font-bold leading-4 text-slate-500">
                      {details}
                    </p>
                  ) : null}
                </div>

                <span className="shrink-0 font-mono text-base font-black text-amber-200">
                  {(Number(entry?.score) || 0).toLocaleString()}
                </span>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
