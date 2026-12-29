import { useMemo, useState } from "react";
import {
  BookOpen,
  FlaskConical,
  Landmark,
  Palette,
  Shield,
  Sparkles,
  Trophy,
  UserRound,
} from "lucide-react";
import {
  createMysteryArtwork,
  getFigureInitial,
  resolveMagwayImage,
} from "../../utils/magway";

const CATEGORY_ICONS = {
  military: Shield,
  civil: Landmark,
  literature: BookOpen,
  religion: Sparkles,
  science: FlaskConical,
  arts: Palette,
  sports: Trophy,
};

const PLACEHOLDER_RAYS = Array.from({ length: 16 }, (_, index) => {
  const angle = (index * 360) / 16;
  const radians = (angle * Math.PI) / 180;
  const inner = 64;
  const outer = 73;

  return {
    x1: 100 + Math.cos(radians) * inner,
    y1: 100 + Math.sin(radians) * inner,
    x2: 100 + Math.cos(radians) * outer,
    y2: 100 + Math.sin(radians) * outer,
  };
});

function IllustrationBadge() {
  return (
    <span
      className="pointer-events-none absolute bottom-[4%] left-[4%] z-10 inline-flex max-w-[92%] items-center rounded-full border border-amber-200/25 bg-slate-950/80 font-bold leading-none text-amber-100 shadow-lg backdrop-blur-md"
      style={{
        gap: "0.35em",
        padding: "0.45em 0.65em",
        fontSize: "clamp(8px, 3.8cqw, 10px)",
      }}
    >
      <span
        aria-hidden="true"
        className="inline-block shrink-0 rounded-full bg-amber-300"
        style={{ width: "0.42em", height: "0.42em" }}
      />
      <span className="whitespace-nowrap">သရုပ်ဖော်ပုံ</span>
    </span>
  );
}

function PortraitPlaceholder({ name, initial, CategoryIcon }) {
  return (
    <div
      role="img"
      aria-label={`${name} - သရုပ်ဖော်ပုံ မရှိသေးပါ`}
      className="absolute inset-0"
      style={{
        background:
          "radial-gradient(circle at 50% 30%, rgba(251, 191, 36, 0.28), transparent 48%), linear-gradient(145deg, #0f172a 0%, #1f1a0d 52%, #020617 100%)",
      }}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 200 200"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 h-full w-full"
      >
        <rect
          x="8"
          y="8"
          width="184"
          height="184"
          rx="30"
          fill="none"
          stroke="#fbbf24"
          strokeOpacity="0.4"
          strokeWidth="1"
        />
        <rect
          x="15"
          y="15"
          width="170"
          height="170"
          rx="24"
          fill="none"
          stroke="#fde68a"
          strokeOpacity="0.2"
          strokeWidth="0.7"
        />
        {PLACEHOLDER_RAYS.map((ray, index) => (
          <line
            key={index}
            x1={ray.x1}
            y1={ray.y1}
            x2={ray.x2}
            y2={ray.y2}
            stroke="#fbbf24"
            strokeOpacity="0.28"
            strokeWidth="0.8"
          />
        ))}
        <circle
          cx="100"
          cy="100"
          r="76"
          fill="none"
          stroke="#fbbf24"
          strokeOpacity="0.3"
          strokeWidth="0.9"
        />
        <circle
          cx="100"
          cy="100"
          r="68"
          fill="none"
          stroke="#fde68a"
          strokeOpacity="0.26"
          strokeWidth="0.7"
          strokeDasharray="2 6"
        />
        <path
          d="M100 18 L107 28 L100 38 L93 28 Z"
          fill="#fbbf24"
          fillOpacity="0.2"
          stroke="#fde68a"
          strokeOpacity="0.5"
          strokeWidth="0.7"
        />
        <path
          d="M100 162 L107 172 L100 182 L93 172 Z"
          fill="#fbbf24"
          fillOpacity="0.2"
          stroke="#fde68a"
          strokeOpacity="0.5"
          strokeWidth="0.7"
        />
      </svg>

      <div
        className="absolute inset-0 flex flex-col items-center justify-center"
        style={{ gap: "2cqw" }}
      >
        <CategoryIcon
          aria-hidden="true"
          strokeWidth={1.5}
          className="text-amber-200/85"
          style={{ width: "15cqw", height: "15cqw" }}
        />
        <span
          aria-hidden="true"
          className="font-bold leading-none text-amber-100"
          style={{
            fontSize: "34cqw",
            lineHeight: 1,
            textShadow: "0 2px 18px rgba(251, 191, 36, 0.38)",
          }}
        >
          {initial}
        </span>
      </div>
    </div>
  );
}

/**
 * Displays a Magway figure portrait with graceful fallbacks.
 *
 * - Real file: renders the bundled image from src/assets/images/magway.
 * - Missing/failed file: gold "Myanmar" placeholder card with initial/category.
 * - concealIdentity: identity-free mystery artwork instead of the initial, so
 *   guessing games and puzzle pieces do not reveal the figure's name.
 * - illustration figures always get a subtle "သရုပ်ဖော်ပုံ" badge.
 */
export default function FigureAvatar({
  figure,
  className = "",
  imgClassName = "",
  objectPosition = "center 25%",
  showBadge = true,
  concealIdentity = false,
}) {
  const [failedSrc, setFailedSrc] = useState(null);
  const imageSrc = resolveMagwayImage(figure);
  const usableImageSrc = imageSrc && failedSrc !== imageSrc ? imageSrc : null;
  const mysterySrc = useMemo(
    () => (concealIdentity ? createMysteryArtwork(figure) : null),
    [concealIdentity, figure],
  );

  if (!figure) return null;

  const displayName =
    typeof figure.name === "string" && figure.name.trim()
      ? figure.name.trim()
      : "မကွေး ထင်ရှားပုဂ္ဂိုလ်";
  const initial = getFigureInitial(displayName);
  const CategoryIcon = CATEGORY_ICONS[figure.broadCategory] ?? UserRound;
  const showIllustrationBadge =
    showBadge && figure.imageType === "illustration";
  const shownSrc = usableImageSrc ?? mysterySrc;
  const altText = concealIdentity
    ? "လျှို့ဝှက်ထားသော ပုဂ္ဂိုလ်ပုံ"
    : `${displayName}၏ ပုံ`;

  return (
    <div
      className={`relative isolate h-full w-full overflow-hidden bg-slate-950 ${className}`}
      style={{ containerType: "inline-size" }}
    >
      {shownSrc ? (
        <>
          <img
            src={shownSrc}
            alt={altText}
            draggable={false}
            className={`h-full w-full object-cover ${imgClassName}`}
            style={{ objectPosition }}
            onError={
              usableImageSrc ? () => setFailedSrc(usableImageSrc) : undefined
            }
          />
          {usableImageSrc ? (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-linear-to-t from-slate-950/35 via-transparent to-transparent"
            />
          ) : null}
        </>
      ) : (
        <PortraitPlaceholder
          name={displayName}
          initial={initial}
          CategoryIcon={CategoryIcon}
        />
      )}

      {showIllustrationBadge ? <IllustrationBadge /> : null}
    </div>
  );
}
