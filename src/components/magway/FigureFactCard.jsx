import { Calendar, Landmark, MapPin, Sparkles, UserRound } from "lucide-react";
import FigureAvatar from "./FigureAvatar";
import { getConnectionLabel } from "../../data/magwayMeta";

function MetaChip({ icon: Icon, children }) {
  return (
    <span className="inline-flex items-start gap-2 rounded-2xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-bold leading-5 text-slate-200">
      <Icon
        aria-hidden="true"
        size={14}
        className="mt-0.5 shrink-0 text-amber-300/80"
      />
      <span className="min-w-0">{children}</span>
    </span>
  );
}

/**
 * Reusable biography card for a Magway figure.
 * Optionally appends the three Who Am I? clues and a caller-provided footer.
 */
export default function FigureFactCard({
  figure,
  showClues = false,
  compact = false,
  className = "",
  footer = null,
}) {
  if (!figure) return null;

  const connectionLabel = getConnectionLabel(figure.connectionType);
  const categoryLabel = figure.broadCategoryLabel || figure.category;
  const clues = Array.isArray(figure.whoAmIClues) ? figure.whoAmIClues : [];

  return (
    <section
      className={`rounded-[2rem] border border-white/10 bg-white/5 p-5 text-white backdrop-blur-xl md:p-6 ${className}`}
    >
      <div className="flex flex-col gap-5 sm:flex-row">
        <div
          className={`shrink-0 self-start ${
            compact
              ? "h-24 w-24 md:h-28 md:w-28"
              : "h-28 w-28 md:h-36 md:w-36"
          }`}
        >
          <div className="h-full w-full overflow-hidden rounded-[1.5rem] border border-amber-200/20 shadow-2xl">
            <FigureAvatar figure={figure} objectPosition="center top" />
          </div>
        </div>

        <div className="min-w-0 flex-1">
          <span className="inline-flex rounded-full border border-amber-300/20 bg-amber-400/10 px-3 py-1 text-[10px] font-bold leading-none text-amber-200">
            {categoryLabel}
          </span>

          <h3 className="mt-2 text-xl font-black leading-relaxed text-white md:text-2xl">
            {figure.name}
          </h3>

          <p className="mt-1 flex items-start gap-2 text-sm font-bold leading-7 text-amber-100/90">
            <UserRound
              aria-hidden="true"
              size={16}
              className="mt-1.5 shrink-0 text-amber-300/80"
            />
            <span>{figure.role}</span>
          </p>

          <div className="mt-3 flex flex-wrap gap-2">
            <MetaChip icon={Calendar}>{figure.era}</MetaChip>
            <MetaChip icon={MapPin}>
              {connectionLabel} • {figure.district}
            </MetaChip>
            <MetaChip icon={Landmark}>{figure.township}</MetaChip>
          </div>

          <div className="mt-4 rounded-2xl border border-amber-300/15 bg-amber-400/[0.06] p-4">
            <p className="flex items-center gap-2 text-[11px] font-bold text-amber-200/80">
              <Sparkles aria-hidden="true" size={14} />
              ထူးချွန်မှု
            </p>
            <p className="mt-2 text-sm font-medium leading-7 text-slate-100">
              {figure.achievement}
            </p>
          </div>
        </div>
      </div>

      {showClues && clues.length > 0 ? (
        <div className="mt-5 space-y-2 border-t border-white/10 pt-4">
          {clues.map((clue, index) => (
            <p
              key={index}
              className="flex items-start gap-3 rounded-2xl bg-slate-950/40 px-3 py-2.5 text-sm leading-7 text-slate-200"
            >
              <span className="mt-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded-full border border-amber-300/20 bg-amber-400/10 text-[11px] font-black text-amber-200">
                {index + 1}
              </span>
              <span className="min-w-0">{clue}</span>
            </p>
          ))}
        </div>
      ) : null}

      {footer ? <div className="mt-5">{footer}</div> : null}
    </section>
  );
}
