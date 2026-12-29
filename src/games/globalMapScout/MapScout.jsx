import React, { useState, useEffect, useRef, useMemo } from "react";
import {
  ComposableMap,
  Geographies,
  Geography,
  Graticule,
  Marker,
  ZoomableGroup,
} from "react-simple-maps";
import { geoMercator } from "d3-geo";
import { locations } from "../../data/location";
import { mmLocations } from "../../data/mm-locations";
import worldData from "../../assets/world-atlas.json";
import mmData from "../../assets/myanmar-topo.json";
import { playSound, stopSound } from "../../utils/sound";
import { ArrowLeft } from "lucide-react";
import { mapImages } from "../../data/images";
import myanmarIcon from "../../assets/icons/myanmar.png";
import MagwayMapMission from "../magwayMap/MapMission";
import {
  MAGWAY_MAP_DISTRICTS,
  MAGWAY_MAP_VIEWBOX,
} from "../../data/magwayMap";

const UNION_MAP_WIDTH = 1600;
const UNION_MAP_HEIGHT = 900;
const UNION_FOCUS_ZOOM = 1.6;
const UNION_MAX_ZOOM = 4;

// Fit the whole country (Kachin to Tanintharyi) upright in the 16:9 stage
// with ~8.5% breathing room above and below.
const unionMapProjection = geoMercator().fitExtent(
  [
    [UNION_MAP_WIDTH * 0.14, UNION_MAP_HEIGHT * 0.085],
    [UNION_MAP_WIDTH * 0.86, UNION_MAP_HEIGHT * 0.915],
  ],
  mmData,
);

const UNION_MAP_CENTER = [
  ...unionMapProjection.invert([UNION_MAP_WIDTH / 2, UNION_MAP_HEIGHT / 2]),
];

const UNION_REGION_COLORS = {
  Kachin: "#0d9488",
  Sagaing: "#2563eb",
  Shan: "#d97706",
  Chin: "#0891b2",
  Mandalay: "#4f46e5",
  Magway: "#059669",
  Rakhine: "#ca8a04",
  Bago: "#7c3aed",
  Ayeyarwady: "#0ea5e9",
  Yangon: "#f59e0b",
  Mon: "#14b8a6",
  Kayin: "#3b82f6",
  Kayah: "#16a34a",
  Tanintharyi: "#c2410c",
};

const UNION_FALLBACK_COLORS = Object.values(UNION_REGION_COLORS);

const MAGWAY_ICON_SHADES = [0.98, 0.86, 0.93, 0.82, 0.96, 0.88];

const MapScout = ({ onBack }) => {
  const countryColors = [
    "#1e3a8a", // Deep Blue
    "#334155", // Cool Slate
    "#0f766e", // Teal green
    "#4338ca", // Indigo
    "#581c87", // Dark Purple
    "#024471", // Ocean Blue
  ];
  const mapContainerRef = useRef(null);
  const [gameState, setGameState] = useState("menu");
  const [magwayMissionOpen, setMagwayMissionOpen] = useState(false);
  const [missionType, setMissionType] = useState("global"); //!
  const [currentIndex, setCurrentIndex] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [currentQuestions, setCurrentQuestions] = useState([]);
  // Scoring & UI States
  const [correctCount, setCorrectCount] = useState(0);
  const [timeLeft, setTimeLeft] = useState(15);
  const [showFact, setShowFact] = useState(false);
  const [clickedCountry, setClickedCountry] = useState(null);
  // Map Position State
  const [position, setPosition] = useState({ coordinates: [0, 0], zoom: 1 });
  const [clickFeedback, setClickFeedback] = useState("");
  const timerRef = useRef(null);

  //This allows to set passive: false, which grants you permission to use preventDefault().
  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container) return;

    // This function captures and stops the events before they reach
    // the library's internal passive listeners.
    const cancelEvent = (e) => {
      if (e.ctrlKey || e.touches?.length > 1) {
        if (e.cancelable) e.preventDefault();
      }
    };

    // We set capture: true to catch the event before d3-zoom does
    container.addEventListener("wheel", cancelEvent, {
      passive: false,
      capture: true,
    });
    container.addEventListener("touchmove", cancelEvent, {
      passive: false,
      capture: true,
    });

    return () => {
      container.removeEventListener("wheel", cancelEvent, { capture: true });
      container.removeEventListener("touchmove", cancelEvent, {
        capture: true,
      });
    };
  }, []);

  // ၂။ Mission အလိုက် Questions များကို Random ရွေးခြင်း
  const questions = useMemo(() => {
    if (gameState === "playing") {
      const source = missionType === "union" ? mmLocations : locations;
      const shuffled = [...source].sort(() => 0.5 - Math.random());
      return shuffled.slice(0, 5);
    }
    return [];
  }, [gameState, missionType]);

  const isUnionMission = missionType === "union";

  // ၃။ မြေပုံ Configuration (Mission အလိုက် အချိုးအစားညှိရန်)
  const mapConfig = useMemo(() => {
    if (missionType === "union") {
      return {
        center: UNION_MAP_CENTER,
        geography: mmData,
        projection: unionMapProjection,
        width: UNION_MAP_WIDTH,
        height: UNION_MAP_HEIGHT,
        focusZoom: UNION_FOCUS_ZOOM,
        maxZoom: UNION_MAX_ZOOM,
      };
    }
    return {
      scale: 210, // ကမ္ဘာ့မြေပုံအတွက် ပုံမှန် size
      center: [0, 0],
      geography: worldData,
      projection: undefined,
      width: undefined,
      height: undefined,
      focusZoom: 4,
      maxZoom: 10,
    };
  }, [missionType]);

  // Zoom Function များ
  const handleZoomIn = () => {
    if (isUnionMission) {
      if (zoom < mapConfig.maxZoom) {
        setZoom((prev) => Math.min(prev * 1.5, mapConfig.maxZoom));
      }
      return;
    }
    if (zoom < 8) setZoom((prev) => prev * 1.5);
  };

  const handleZoomOut = () => {
    if (zoom > 1) setZoom((prev) => prev / 1.5);
  };

  useEffect(() => {
    if (gameState === "playing" && !showFact) {
      if (timeLeft > 0) {
        timerRef.current = setTimeout(
          () => setTimeLeft((prev) => prev - 1),
          1000,
        );
      } else {
        handleTimeUp();
      }
    }
    return () => clearTimeout(timerRef.current);
  }, [gameState, showFact, timeLeft]);

  const handleTimeUp = () => {
    const target = questions[currentIndex];
    setClickFeedback("TIME'S UP! ⏰");
    playSound("wrong");
    setPosition({
      coordinates: [target.coordinates[0], target.coordinates[1]],
      zoom: mapConfig.focusZoom,
    });
    setZoom(mapConfig.focusZoom);
    setShowFact(true);
  };

  const handleMapClick = (geo) => {
    if (showFact || !questions[currentIndex]) return;
    clearTimeout(timerRef.current);

    const target = questions[currentIndex];
    let isCorrect = false;

    if (geo && geo.properties) {
      const clickedName = geo.properties.name || geo.properties.NAME_1;
      setClickedCountry(clickedName);
      // နိုင်ငံအမည် တူ၊ မတူ စစ်ဆေးခြင်း
      if (clickedName === target.name || clickedName === target.country) {
        isCorrect = true;
      }
    }

    if (isCorrect) {
      setCorrectCount((prev) => prev + 1);
      setClickFeedback("CORRECT! ✨");
      playSound("correct");
    } else {
      setClickFeedback("WRONG! ❌");
      playSound("wrong");
    }

    // မှန်ကန်သော နိုင်ငံ/တိုင်းဒေသကြီးဆီသို့ ညင်သာစွာ Zoom ဆွဲခြင်း
    setPosition({
      coordinates: [target.coordinates[0], target.coordinates[1]],
      zoom: mapConfig.focusZoom,
    });
    setZoom(mapConfig.focusZoom);
    setShowFact(true);
  };

  const startGame = (type) => {
    setMissionType(type);
    playSound("mapbgmusic");
    setCorrectCount(0);
    setCurrentIndex(0);
    setTimeLeft(15);
    setShowFact(false);
    setClickedCountry(null);
    const source = type === "union" ? mmLocations : locations;
    const shuffled = [...source].sort(() => 0.5 - Math.random()).slice(0, 5);
    const startPos = type === "union" ? [...UNION_MAP_CENTER] : [0, 0];
    setCurrentQuestions(shuffled);
    setPosition({ coordinates: startPos, zoom: 1 });
    setZoom(1);
    setGameState("playing");
  };

  const nextStep = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex((prev) => prev + 1);
      setTimeLeft(15);
      setShowFact(false);
      setClickedCountry(null);
      setPosition({
        coordinates: isUnionMission
          ? [...UNION_MAP_CENTER]
          : [...mapConfig.center],
        zoom: 1,
      });
      setZoom(1);
    } else {
      setGameState("result");
    }
  };

  if (magwayMissionOpen) {
    return (
      <MagwayMapMission onBack={() => setMagwayMissionOpen(false)} />
    );
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-[#020617] text-white font-sans overflow-hidden w-full select-none">
      {/* MENU STATE */}
      {gameState === "menu" && (
        <div className="relative flex flex-col items-center justify-center min-h-screen w-full p-4">
          <button
            onClick={() => {
              stopSound("mapbgmusic");
              onBack();
            }}
            className="p-3 absolute top-10 left-10 bg-white/5 rounded-2xl border border-white/10 hover:bg-white/10 transition-all"
          >
            <ArrowLeft />
          </button>

          <div className="text-center space-y-4 mb-10">
            <h1 className="font-black italic uppercase tracking-tighter leading-none">
              <span className="text-6xl md:text-8xl bg-linear-to-b from-white to-gray-500 bg-clip-text text-transparent block">
                MAP
              </span>
              <span className="text-7xl md:text-9xl bg-linear-to-t from-blue-700 to-blue-400 bg-clip-text text-transparent drop-shadow-2xl">
                SCOUT
              </span>
            </h1>
            <p className="text-blue-400 font-bold tracking-[0.3em] uppercase text-[10px] md:text-xs">
              Select Your Recon Mission
            </p>
          </div>

          <div className="grid w-full max-w-5xl grid-cols-1 items-stretch gap-5 md:grid-cols-3 md:gap-6">
            {/* Global Mission Button */}
            <button
              type="button"
              onClick={() => startGame("global")}
              className="group relative flex h-full w-full flex-col items-center rounded-[2rem] border border-white/10 bg-slate-900/90 p-6 text-center shadow-2xl transition-all hover:border-blue-400/50 hover:bg-slate-900 active:scale-[0.98] md:p-8"
            >
              <div className="relative mb-5 flex h-20 w-24 shrink-0 items-center justify-center">
                <div className="absolute h-14 w-14 rounded-full bg-sky-500/20 blur-2xl transition-colors duration-300 group-hover:bg-sky-400/35" />
                <span
                  aria-hidden="true"
                  className="relative text-5xl transition-transform duration-300 group-hover:scale-110"
                >
                  🌎
                </span>
              </div>
              <div className="flex min-h-15 items-center justify-center">
                <h3 className="text-xl font-black uppercase leading-tight text-white md:text-2xl">
                  GLOBAL MISSION
                </h3>
              </div>
              <p className="mt-2 min-h-14 max-w-xs text-sm leading-7 text-slate-400">
                Explore countries around the world
              </p>
            </button>

            {/* Union Mission Button */}
            <button
              type="button"
              onClick={() => startGame("union")}
              className="group relative flex h-full w-full flex-col items-center rounded-[2rem] border border-emerald-400/15 bg-slate-900/90 p-6 text-center shadow-2xl transition-all hover:border-emerald-400/55 hover:bg-slate-900 active:scale-[0.98] md:p-8"
            >
              <div className="relative mb-5 flex h-20 w-24 shrink-0 items-center justify-center">
                <div className="absolute h-16 w-16 rounded-full bg-emerald-500/20 blur-2xl transition-colors duration-300 group-hover:bg-emerald-500/40" />
                <img
                  src={myanmarIcon}
                  alt=""
                  aria-hidden="true"
                  className="relative h-16 w-auto object-contain drop-shadow-[0_0_14px_rgba(16,185,129,0.5)] transition-transform duration-300 group-hover:scale-105"
                />
              </div>
              <div className="flex min-h-15 items-center justify-center">
                <h3 className="text-xl font-black uppercase leading-tight text-emerald-400 md:text-2xl">
                  UNION MISSION
                </h3>
              </div>
              <p className="mt-2 min-h-14 max-w-xs text-sm leading-7 text-slate-400">
                Explore Myanmar states &amp; culture
              </p>
            </button>

            {/* Magway Heritage Mission Button */}
            <button
              type="button"
              onClick={() => {
                stopSound("mapbgmusic");
                setMagwayMissionOpen(true);
              }}
              className="group relative flex h-full w-full flex-col items-center rounded-[2rem] border border-amber-400/20 bg-slate-900/90 p-6 text-center shadow-2xl transition-all hover:border-amber-400/60 hover:bg-slate-900 active:scale-[0.98] md:p-8"
            >
              <div className="relative mb-5 flex h-20 w-24 shrink-0 items-center justify-center">
                <div className="absolute h-16 w-16 rounded-full bg-amber-500/20 blur-2xl transition-colors duration-300 group-hover:bg-amber-400/40" />
                <svg
                  viewBox={MAGWAY_MAP_VIEWBOX}
                  aria-hidden="true"
                  className="relative h-16 w-auto overflow-visible drop-shadow-[0_0_16px_rgba(245,158,11,0.45)] transition-transform duration-300 group-hover:scale-105"
                >
                  <defs>
                    <linearGradient
                      id="magway-heritage-menu-gold"
                      x1="0%"
                      y1="0%"
                      x2="100%"
                      y2="100%"
                    >
                      <stop offset="0%" stopColor="#fef3c7" />
                      <stop offset="42%" stopColor="#fbbf24" />
                      <stop offset="100%" stopColor="#d97706" />
                    </linearGradient>
                  </defs>
                  {MAGWAY_MAP_DISTRICTS.map((district, index) => (
                    <path
                      key={district.id}
                      d={district.path}
                      fill="url(#magway-heritage-menu-gold)"
                      fillOpacity={
                        MAGWAY_ICON_SHADES[index % MAGWAY_ICON_SHADES.length]
                      }
                      stroke="#fffbeb"
                      strokeOpacity={0.72}
                      strokeWidth={18}
                      strokeLinejoin="round"
                    />
                  ))}
                </svg>
              </div>
              <div className="flex min-h-15 items-center justify-center">
                <h3 className="text-xl font-black uppercase leading-tight text-amber-300 md:text-2xl">
                  MAGWAY HERITAGE MISSION
                </h3>
              </div>
              <p className="mt-2 min-h-14 max-w-xs text-sm leading-7 text-slate-400">
                မကွေးတိုင်း၏ ထင်ရှားပုဂ္ဂိုလ်များကို ခရိုင်မြေပုံပေါ်တွင်
                စူးစမ်းပါ
              </p>
            </button>
          </div>
        </div>
      )}

      {/* PLAYING STATE */}
      {gameState === "playing" && questions[currentIndex] && (
        <div className="w-full h-screen relative">
          {/*  Zoom Controls */}
          <div className="absolute right-8 top-1/2 -translate-y-1/2 flex flex-col gap-4 z-40">
            <button
              onClick={handleZoomIn}
              className="w-14 h-14 bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl flex items-center justify-center text-2xl hover:bg-blue-600 transition-all active:scale-90"
            >
              ➕
            </button>
            <button
              onClick={handleZoomOut}
              className="w-14 h-14 bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl flex items-center justify-center text-2xl hover:bg-blue-600 transition-all active:scale-90"
            >
              ➖
            </button>
          </div>

          {/* Top Info Bar */}
          <div className="absolute top-0 inset-x-0 p-4 md:p-8 flex flex-col md:flex-row justify-between items-center md:items-start gap-4 z-20 pointer-events-none">
            {/* Country Name Card */}
            <div
              className={`backdrop-blur-xl p-4 md:p-6 rounded-2xl md:rounded-3xl border pointer-events-auto w-full md:w-auto text-center md:text-left shadow-2xl ${
                isUnionMission
                  ? "bg-[#0b1930]/90 border-cyan-300/20"
                  : "bg-[#1e293b]/90 border-white/10"
              }`}
            >
              <span
                className={`text-[10px] md:text-xs font-bold block ${
                  isUnionMission
                    ? "text-cyan-300 mb-0.5 tracking-[0.16em]"
                    : "text-blue-400 mb-1 tracking-widest"
                }`}
              >
                {isUnionMission
                  ? "FIND THIS STATE / REGION"
                  : "FIND THIS COUNTRY"}
              </span>
              {isUnionMission ? (
                <span className="mb-1 block text-[11px] md:text-xs font-bold leading-6 text-slate-300">
                  ပြည်နယ် / တိုင်းဒေသကြီး ရှာပါ
                </span>
              ) : null}
              <h2 className="text-2xl md:text-4xl font-black truncate">
                {questions[currentIndex].name}
              </h2>
            </div>

            {/* Stats & Timer Group */}
            <div className="flex gap-2 md:gap-4 pointer-events-auto font-black w-full md:w-auto justify-center md:justify-end">
              {/* Timer */}
              <div
                className={`flex-1 md:flex-none px-4 md:px-8 py-3 md:py-5 rounded-2xl md:rounded-3xl border border-white/10 backdrop-blur-md flex items-center justify-center transition-colors duration-300 ${
                  timeLeft <= 5 ? "bg-red-600 animate-pulse" : "bg-black/40"
                }`}
              >
                <span className="text-lg md:text-2xl whitespace-nowrap">
                  ⏱️ {timeLeft}s
                </span>
              </div>

              {/* Score */}
              <div className="flex-1 md:flex-none bg-blue-600 px-4 md:px-8 py-3 md:py-5 rounded-2xl md:rounded-3xl flex items-center justify-center shadow-lg shadow-blue-900/20">
                <span className="text-lg md:text-2xl whitespace-nowrap">
                  🎯 {correctCount} / {questions.length}
                </span>
              </div>
            </div>
          </div>

          {/* Back to Menu Button */}
          <button
            onClick={() => {
              stopSound("mapbgmusic");
              setGameState("menu");
              setShowFact(false);
              setPosition({ coordinates: [0, 0], zoom: 1 });
              setZoom(1);
              setTimeLeft(15);
            }}
            className="absolute top-8  md:top-32 right-4 md:right-8 pointer-events-auto group z-50"
          >
            <div className="flex items-center gap-3 bg-slate-900/60 backdrop-blur-xl border border-white/10 p-3 md:px-5 md:py-3 rounded-xl md:rounded-2xl transition-all group-hover:bg-rose-500/20 group-hover:border-rose-500/50 shadow-lg">
              {/* Icon: Always visible */}
              <span className="text-xl md:text-lg group-hover:-translate-x-1 transition-transform text-white">
                ⬅
              </span>

              {/* Text: Hidden on mobile (sm), visible on desktop (md) */}
              <span className="hidden md:block text-xs font-black tracking-widest text-slate-300 group-hover:text-white uppercase">
                Quit Mission
              </span>
            </div>
          </button>

          {/* MAP DISPLAY */}
          <div
            ref={mapContainerRef}
            className={`relative w-full h-full touch-none overflow-hidden ${
              isUnionMission ? "" : "bg-[#0f172a]"
            }`}
            style={{
              touchAction: "none",
              WebkitUserSelect: "none",
              userSelect: "none",
              ...(isUnionMission
                ? {
                    background:
                      "radial-gradient(circle at 50% 48%, #0b1930 0%, #071327 46%, #020617 100%)",
                  }
                : {}),
            }}
          >
            {isUnionMission ? (
              <>
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background:
                      "radial-gradient(ellipse 34% 48% at 50% 49%, rgba(14, 165, 233, 0.16) 0%, rgba(13, 148, 136, 0.09) 42%, transparent 72%)",
                  }}
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-linear-to-t from-slate-950/75 to-transparent"
                />
              </>
            ) : null}
            <ComposableMap
              width={mapConfig.width}
              height={mapConfig.height}
              projection={mapConfig.projection}
              projectionConfig={
                mapConfig.scale ? { scale: mapConfig.scale } : undefined
              }
              className="relative z-10 w-full h-full"
            >
              <ZoomableGroup
                zoom={zoom}
                center={position.coordinates}
                onMoveEnd={(pos) => {
                  setPosition(pos);
                  setZoom(pos.zoom);
                }}
                // transitionDuration={1000}
                minZoom={1}
                maxZoom={mapConfig.maxZoom}
                className="transition-transform duration-1000"
              >
                {isUnionMission ? (
                  <Graticule
                    stroke="rgba(125, 211, 252, 0.11)"
                    strokeWidth={0.8}
                    step={[10, 10]}
                  />
                ) : null}
                <Geographies geography={mapConfig.geography}>
                  {({ geographies }) => (
                    <g
                      style={
                        isUnionMission
                          ? {
                              filter:
                                "drop-shadow(0 0 1.3px rgba(226, 232, 240, 0.35))",
                            }
                          : undefined
                      }
                    >
                      {geographies.map((geo, index) => {
                        const geoName =
                          geo.properties?.name || geo.properties?.NAME_1 || "";
                        const colorIndex =
                          (geoName.length + (geo.id || 0)) %
                          countryColors.length;
                        const defaultFill = isUnionMission
                          ? (UNION_REGION_COLORS[geoName] ??
                            UNION_FALLBACK_COLORS[
                              index % UNION_FALLBACK_COLORS.length
                            ])
                          : countryColors[colorIndex];

                        const isTarget =
                          showFact && geoName === questions[currentIndex].name;
                        const isWrong =
                          showFact &&
                          clickedCountry === geoName &&
                          !isTarget;
                        const isRevealedState = isTarget || isWrong;
                        const revealFill = isTarget
                          ? "#10b981"
                          : isWrong
                            ? "#fb7185"
                            : defaultFill;
                        const revealStroke = isTarget
                          ? "#a7f3d0"
                          : isWrong
                            ? "#fecdd3"
                            : "#0f172a";
                        const revealFilter = isTarget
                          ? "drop-shadow(0 0 9px rgba(16, 185, 129, 0.95)) drop-shadow(0 0 18px rgba(16, 185, 129, 0.45))"
                          : isWrong
                            ? "drop-shadow(0 0 8px rgba(244, 63, 94, 0.92))"
                            : "none";

                        return (
                          <Geography
                            key={geo.rsmKey}
                            geography={geo}
                            onClick={() => handleMapClick(geo)}
                            style={
                              isUnionMission
                                ? {
                                    default: {
                                      fill: revealFill,
                                      stroke: revealStroke,
                                      strokeWidth: isRevealedState ? 1.5 : 0.9,
                                      outline: "none",
                                      filter: revealFilter,
                                      transition:
                                        "fill 260ms ease, stroke 200ms ease, stroke-width 200ms ease, filter 220ms ease",
                                    },
                                    hover: isRevealedState
                                      ? {
                                          fill: revealFill,
                                          stroke: revealStroke,
                                          strokeWidth: 1.6,
                                          outline: "none",
                                          filter: revealFilter,
                                          cursor: "default",
                                        }
                                      : {
                                          fill: "#5eead4",
                                          stroke: "#e2e8f0",
                                          strokeWidth: 1.4,
                                          outline: "none",
                                          cursor: "pointer",
                                          filter:
                                            "drop-shadow(0 0 6px rgba(45, 212, 191, 0.5))",
                                        },
                                    pressed: isRevealedState
                                      ? {
                                          fill: revealFill,
                                          stroke: revealStroke,
                                          strokeWidth: 1.6,
                                          outline: "none",
                                          filter: revealFilter,
                                        }
                                      : {
                                          fill: "#fbbf24",
                                          stroke: "#fffbeb",
                                          strokeWidth: 1.6,
                                          outline: "none",
                                          cursor: "pointer",
                                          filter:
                                            "drop-shadow(0 0 8px rgba(251, 191, 36, 0.85))",
                                        },
                                  }
                                : {
                                    default: {
                                      fill: isTarget
                                        ? "#10b981"
                                        : isWrong
                                          ? "#f43f5e"
                                          : defaultFill,
                                      stroke: "#020617",
                                      strokeWidth: 0.4,
                                      outline: "none",
                                      transition: "all 500ms ease",
                                    },
                                    hover: {
                                      fill: "#60a5fa",
                                      stroke: "#fff",
                                      strokeWidth: 1,
                                      outline: "none",
                                      cursor: "pointer",
                                    },
                                    pressed: {
                                      fill: "#3b82f6",
                                      outline: "none",
                                    },
                                  }
                            }
                          />
                        );
                      })}
                    </g>
                  )}
                </Geographies>
                {showFact && (
                  <Marker coordinates={questions[currentIndex].coordinates}>
                    <circle
                      r={isUnionMission ? 9 : 8}
                      fill="#10b981"
                      className="animate-ping opacity-75"
                    />
                    <circle
                      r={isUnionMission ? 4.5 : 4}
                      fill="#fff"
                      className="shadow-2xl"
                    />
                  </Marker>
                )}
              </ZoomableGroup>
            </ComposableMap>
          </div>

          {/* Compact compass rose */}
          {isUnionMission ? (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-5 left-5 z-30 flex flex-col items-center rounded-2xl border border-cyan-200/15 bg-slate-950/60 p-2.5 shadow-[0_8px_30px_rgba(2,6,23,0.55)] backdrop-blur-md md:bottom-7 md:left-7"
            >
              <svg viewBox="0 0 64 64" className="h-12 w-12 md:h-14 md:w-14">
                <circle
                  cx="32"
                  cy="36"
                  r="21"
                  fill="rgba(8, 47, 73, 0.55)"
                  stroke="rgba(148, 197, 255, 0.28)"
                  strokeWidth="1"
                />
                <circle
                  cx="32"
                  cy="36"
                  r="15"
                  fill="none"
                  stroke="rgba(148, 197, 255, 0.16)"
                  strokeWidth="0.75"
                  strokeDasharray="2 3"
                />
                <g
                  stroke="rgba(186, 230, 253, 0.6)"
                  strokeWidth="1"
                  strokeLinecap="round"
                >
                  <line x1="32" y1="10.5" x2="32" y2="13.5" />
                  <line x1="57.5" y1="36" x2="54.5" y2="36" />
                  <line x1="32" y1="61.5" x2="32" y2="58.5" />
                  <line x1="6.5" y1="36" x2="9.5" y2="36" />
                </g>
                <path
                  d="M32 14 L37.5 37 L32 33.5 L26.5 37 Z"
                  fill="#fbbf24"
                  stroke="#fef3c7"
                  strokeWidth="0.6"
                  strokeLinejoin="round"
                />
                <path
                  d="M32 58 L37.5 37 L32 40.5 L26.5 37 Z"
                  fill="rgba(125, 211, 252, 0.6)"
                  stroke="rgba(186, 230, 253, 0.65)"
                  strokeWidth="0.5"
                  strokeLinejoin="round"
                />
                <circle cx="32" cy="37" r="1.8" fill="#fef3c7" />
                <text
                  x="32"
                  y="8"
                  textAnchor="middle"
                  fontSize="7.5"
                  fontWeight="800"
                  fill="#fde68a"
                  fontFamily="ui-sans-serif, system-ui, sans-serif"
                >
                  N
                </text>
              </svg>
            </div>
          ) : null}

          {/* FEEDBACK & FACT CARD */}
          {showFact && (
            <>
              {/* Feedback Overlay (ဘေးစွန်းတွင် ထားရှိခြင်း) */}
              <div className="absolute top-40 left-8 pointer-events-none z-50 overflow-hidden">
                <div className="flex items-center gap-4 animate-in slide-in-from-left duration-500">
                  {/* အလှပြ မျဉ်းတိုလေး (Modern Touch) */}
                  <div
                    className={`h-12 w-1.5 rounded-full ${
                      clickFeedback.includes("CORRECT")
                        ? "bg-emerald-400"
                        : clickFeedback.includes("TIME")
                          ? "bg-amber-400"
                          : "bg-rose-500"
                    }`}
                  />

                  <h1
                    className={`text-3xl font-black italic tracking-tight drop-shadow-2xl ${
                      clickFeedback.includes("CORRECT")
                        ? "text-emerald-400"
                        : clickFeedback.includes("TIME")
                          ? "text-amber-400"
                          : "text-rose-500"
                    }`}
                  >
                    {clickFeedback}
                  </h1>
                </div>
              </div>

              {/* Modern Info Card */}
              <div className="absolute flex bottom-6 inset-x-0 px-4 z-50 animate-in slide-in-from-bottom-10 duration-700">
                {/* Flag - Ensured Visibility */}
                <div className="w-14 h-9 md:w-52 md:h-40 rounded-lg md:rounded-2xl overflow-hidden border border-white/20 shrink-0 bg-slate-800 transition-all duration-300">
                  <img
                    src={mapImages[questions[currentIndex].image]}
                    alt="flag"
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      e.target.src = "https://flagcdn.com/w160/un.png";
                    }}
                  />
                </div>
                <div className="max-w-2xl mx-auto bg-slate-900 border border-white/20 rounded-4xl md:rounded-full p-2 md:p-3 shadow-2xl">
                  <div className="flex flex-col md:flex-row items-center justify-between gap-4 px-4">
                    {/* 1. Flag & Info Section */}
                    <div className="flex p-4 items-center gap-4 w-full">
                      {/* Text Container - Added explicit white colors */}
                      <div className="flex flex-col min-w-0">
                        <span className="text-[10px] font-bold text-cyan-400 uppercase tracking-widest">
                          Intelligence Brief
                        </span>
                        <h3 className="text-xl md:text-2xl font-black text-white uppercase italic leading-none my-1">
                          {questions[currentIndex].name}
                        </h3>
                        {/* Removed 'truncate' to ensure text wraps if needed */}
                        <p className="text-xs md:text-sm text-slate-300 font-medium opacity-100">
                          {questions[currentIndex].fact}
                        </p>
                      </div>
                    </div>

                    {/* 2. Action Button */}
                    <div className="w-full md:w-auto pb-2 md:pb-0">
                      <button
                        onClick={nextStep}
                        className="w-full md:w-auto flex items-center justify-center gap-3 bg-cyan-500 text-slate-950 px-8 py-3 rounded-full font-black text-sm whitespace-nowrap transition-transform active:scale-95"
                      >
                        CONTINUE <span>▶</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* RESULT STATE */}
      {gameState === "result" && (
        <div className="fixed inset-0 z-100 flex items-center justify-center p-4 md:p-6 bg-slate-950/95 backdrop-blur-md overflow-y-auto">
          {/* Background Decorative Glows - Scaled down for mobile */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-62.5 md:w-125 h-62.5 md:h-125 bg-blue-600/20 rounded-full blur-[80px] md:blur-[120px] pointer-events-none" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-37.5 md:w-75 h-37.5 md:h-75 bg-emerald-500/10 rounded-full blur-[50px] md:blur-[80px] pointer-events-none" />

          <div className="relative w-full max-w-2xl bg-slate-900/40 border border-white/10 backdrop-blur-2xl rounded-[2.5rem] md:rounded-[4rem] p-6 md:p-12 text-center shadow-[0_30px_100px_rgba(0,0,0,0.8)] animate-in zoom-in-95 fade-in duration-500">
            {/* Badge/Icon Section */}
            <div className="inline-flex items-center justify-center w-16 h-16 md:w-24 md:h-24 rounded-full bg-linear-to-b from-blue-500 to-indigo-600 shadow-[0_0_40px_rgba(37,99,235,0.4)] mb-4 md:mb-8 animate-bounce">
              <span className="text-3xl md:text-5xl">🏆</span>
            </div>

            <h2 className="text-xs md:text-xl font-black text-blue-400 uppercase tracking-[0.2em] md:tracking-[0.3em] mb-2 drop-shadow-md">
              Mission Accomplished
            </h2>

            <h1 className="text-4xl md:text-7xl font-black text-white mb-6 md:mb-8 tracking-tighter italic leading-tight">
              EXCELLENT WORK
            </h1>

            {/* Score Display Section - Responsive Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 md:gap-6 mb-8 md:mb-12">
              <div className="bg-white/5 rounded-2xl md:rounded-3xl p-4 md:p-6 border border-white/5 transition-transform hover:scale-105">
                <span className="text-[10px] md:text-sm font-bold text-slate-400 uppercase tracking-widest block mb-1 md:mb-2">
                  Final Score
                </span>
                <div className="text-4xl md:text-6xl font-black text-emerald-400">
                  {correctCount}
                  <span className="text-xl md:text-2xl text-slate-500">
                    /{currentQuestions.length}
                  </span>
                </div>
              </div>

              <div className="bg-white/5 rounded-2xl md:rounded-3xl p-4 md:p-6 border border-white/5 transition-transform hover:scale-105">
                <span className="text-[10px] md:text-sm font-bold text-slate-400 uppercase tracking-widest block mb-1 md:mb-2">
                  Accuracy
                </span>
                <div className="text-2xl md:text-6xl font-black text-blue-400">
                  {Math.round((correctCount / currentQuestions.length) * 100)}%
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col gap-4">
              <button
                onClick={() => {
                  setGameState("menu");
                  setCurrentIndex(0);
                  setCorrectCount(0);
                }}
                className="group relative w-full bg-white text-slate-950 py-4 md:py-6 rounded-2xl md:rounded-3xl font-black text-lg md:text-2xl overflow-hidden transition-all active:scale-95 hover:shadow-[0_0_30px_rgba(255,255,255,0.3)]"
              >
                <div className="absolute inset-0 bg-linear-to-r from-blue-400 to-indigo-400 opacity-0 group-hover:opacity-10 transition-opacity" />
                ထပ်မံကစားမည်
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default MapScout;
