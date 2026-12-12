"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Briefcase,
  GraduationCap,
  ArrowRight,
  FileText,
  Presentation,
  Radio,
  Radar,
  ShieldCheck,
  Sparkles,
  User,
  Scissors,
  Volume2,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Cpu,
  Award,
  BookOpenCheck,
  Landmark,
  Globe2,
} from "lucide-react";
import {
  useFlowStage,
  WORKFLOW_TRACK_LIST,
  type WorkflowTrack,
} from "@/lib/flowstage-store";
import { LightRays } from "@/components/ui/react-bits/LightRays";
import { FlowStageMark } from "@/components/ui/flowstage-mark";

type KeynoteSlideId = "tracks" | "resume" | "ppt" | "studio" | "copilot" | "tech";
type LightPhase = "dark" | "flicker" | "ignited" | "revealed";

const KEYNOTE_SLIDES: {
  id: KeynoteSlideId;
  num: string;
  label: string;
  en: string;
  route: string;
  track: WorkflowTrack | null;
}[] = [
  {
    id: "tracks",
    num: "01",
    label: "六大去向决策",
    en: "SIX-TRACK CAREER & ACADEMIC HUB",
    route: "/baoyan",
    track: "baoyan",
  },
  {
    id: "resume",
    num: "02",
    label: "三态高定简历",
    en: "TRI-MODE RESUME & CV ENGINE",
    route: "/resume",
    track: "career",
  },
  {
    id: "ppt",
    num: "03",
    label: "共创 PPT",
    en: "ADAPTIVE PPTX & JUDGE X-RAY",
    route: "/ppt",
    track: "defense",
  },
  {
    id: "studio",
    num: "04",
    label: "全场景演练",
    en: "MULTI-PERSONA LIVE STAGE",
    route: "/studio",
    track: null,
  },
  {
    id: "copilot",
    num: "05",
    label: "AI 领航与 RAG",
    en: "SSE AGENT · MCP · LOCAL RAG",
    route: "/workspace",
    track: null,
  },
  {
    id: "tech",
    num: "06",
    label: "技术原理",
    en: "CORE RESEARCH & ARCHITECTURE",
    route: "/workspace",
    track: null,
  },
];

const MINI_RESUME_COLORS = [
  { id: "slate", name: "黛青", primary: "#335c67", tint: "#eef5f7" },
  { id: "blue", name: "商务蓝", primary: "#1d4ed8", tint: "#eff6ff" },
  { id: "black", name: "曜石黑", primary: "#18181b", tint: "#f4f4f5" },
  { id: "red", name: "学术红", primary: "#991b1b", tint: "#fef2f2" },
  { id: "emerald", name: "翡翠绿", primary: "#047857", tint: "#ecfdf5" },
];

const MINI_RESUME_LAYOUTS = [
  { id: "ribbon", label: "丝带栏" },
  { id: "sidebar", label: "左侧栏" },
  { id: "table", label: "公文表格" },
] as const;

const WAVE_BARS = [
  32, 56, 78, 45, 92, 68, 84, 40, 74, 96, 58, 88, 62, 48, 82, 94, 52, 70, 86,
  44, 66, 76, 48, 36,
];

export function PortalLandingPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, openAuthModal, setWorkflowTrack } = useFlowStage();

  // Theatrical "Lights Off -> Lamp Ignition -> Title Reveal" sequence
  const [lightPhase, setLightPhase] = useState<LightPhase>("dark");
  const [replayKey, setReplayKey] = useState(0);

  // Full-page snap viewport: 0 = Cinema Hero Opening, 1 = Core Feature Keynote Showcase
  const [activeScreen, setActiveScreen] = useState<0 | 1>(0);
  const wheelLockRef = useRef(0);
  const touchStartYRef = useRef<number | null>(null);

  // 16:9 Keynote PPT deck state
  const [slideIdx, setSlideIdx] = useState(0);
  const [slideDir, setSlideDir] = useState<1 | -1>(1);
  const [miniColorIdx, setMiniColorIdx] = useState(0);
  const [miniLayout, setMiniLayout] = useState<"ribbon" | "sidebar" | "table">(
    "ribbon"
  );

  const activeMiniColor = MINI_RESUME_COLORS[miniColorIdx];
  const currentSlide = KEYNOTE_SLIDES[slideIdx];

  useEffect(() => {
    document.title = "FlowStage · 心流演练场";
  }, []);

  // Realistic stage spotlight power-on sequence:
  // 0.00s: dark (pitch black theater)
  // 0.55s: flicker (overhead ballast warm flash)
  // 0.90s: ignited (full theatrical spotlight pours downward)
  // 1.75s: revealed (headline & symmetrical buttons smoothly appear under the light)
  useEffect(() => {
    setLightPhase("dark");
    const t1 = window.setTimeout(() => setLightPhase("flicker"), 550);
    const t2 = window.setTimeout(() => setLightPhase("ignited"), 900);
    const t3 = window.setTimeout(() => setLightPhase("revealed"), 1750);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [replayKey]);

  const rayIntensity =
    lightPhase === "dark"
      ? 0.0
      : lightPhase === "flicker"
      ? 0.24
      : lightPhase === "ignited"
      ? 1.15
      : 0.92;

  const isRevealed = lightPhase === "revealed";

  const stepForward = useCallback(() => {
    if (activeScreen === 0) {
      setLightPhase("revealed");
      setActiveScreen(1);
    } else {
      setSlideDir(1);
      setSlideIdx((i) => Math.min(KEYNOTE_SLIDES.length - 1, i + 1));
    }
  }, [activeScreen]);

  const stepBackward = useCallback(() => {
    if (activeScreen === 1) {
      if (slideIdx > 0) {
        setSlideDir(-1);
        setSlideIdx((i) => i - 1);
      } else {
        setActiveScreen(0);
      }
    }
  }, [activeScreen, slideIdx]);

  // Single-flick wheel snap: one gentle wheel movement jumps directly to next full screen or next PPT slide!
  useEffect(() => {
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) < 18) return;
      e.preventDefault();
      const now = Date.now();
      if (now - wheelLockRef.current < 720) return;
      wheelLockRef.current = now;
      if (e.deltaY > 0) {
        stepForward();
      } else {
        stepBackward();
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowDown" || e.key === "PageDown") {
        e.preventDefault();
        stepForward();
      } else if (e.key === "ArrowUp" || e.key === "PageUp") {
        e.preventDefault();
        stepBackward();
      } else if (activeScreen === 1 && e.key === "ArrowRight") {
        setSlideDir(1);
        setSlideIdx((i) => (i + 1) % KEYNOTE_SLIDES.length);
      } else if (activeScreen === 1 && e.key === "ArrowLeft") {
        setSlideDir(-1);
        setSlideIdx(
          (i) => (i - 1 + KEYNOTE_SLIDES.length) % KEYNOTE_SLIDES.length
        );
      }
    };

    const onTouchStart = (e: TouchEvent) => {
      touchStartYRef.current = e.touches[0]?.clientY ?? null;
    };
    const onTouchEnd = (e: TouchEvent) => {
      if (touchStartYRef.current === null) return;
      const endY = e.changedTouches[0]?.clientY ?? touchStartYRef.current;
      const diff = touchStartYRef.current - endY;
      touchStartYRef.current = null;
      if (Math.abs(diff) < 40) return;
      if (diff > 0) stepForward();
      else stepBackward();
    };

    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchend", onTouchEnd);
    };
  }, [activeScreen, stepForward, stepBackward]);

  useEffect(() => {
    const authQuery = searchParams.get("auth");
    if (authQuery === "signin") {
      openAuthModal("signin", "/workspace");
    } else if (authQuery === "signup") {
      openAuthModal("signup", "/workspace");
    }
  }, [searchParams, openAuthModal]);

  const handleEnterRoute = (
    targetRoute: string,
    defaultMode: "signin" | "signup" = "signin"
  ) => {
    if (user) {
      router.push(targetRoute);
    } else {
      openAuthModal(defaultMode, targetRoute);
    }
  };

  const goSlide = (nextIdx: number) => {
    setSlideDir(nextIdx >= slideIdx ? 1 : -1);
    setSlideIdx(nextIdx);
  };

  const prevSlide = () => {
    setSlideDir(-1);
    setSlideIdx((i) => (i - 1 + KEYNOTE_SLIDES.length) % KEYNOTE_SLIDES.length);
  };

  const nextSlide = () => {
    setSlideDir(1);
    setSlideIdx((i) => (i + 1) % KEYNOTE_SLIDES.length);
  };

  return (
    <div className="fixed inset-0 z-20 h-screen w-screen overflow-hidden bg-[#050408] text-white font-sans select-none">
      {/* Vertical Full-Page Snap Deck Container (Screen 0 <-> Screen 1 in one smooth glide) */}
      <motion.div
        animate={{ y: activeScreen === 0 ? "0%" : "-100%" }}
        transition={{ duration: 0.78, ease: [0.22, 1, 0.36, 1] }}
        className="h-full w-full"
      >
        {/* ===================================================================
            SCREEN 0: 100vh DARK STAGE -> SPOTLIGHT IGNITION OPENING
            =================================================================== */}
        <section className="relative h-screen w-full flex flex-col justify-between overflow-hidden">
          {/* Live WebGL2 Volumetric Spotlight Rays (Smoothly powers on from 0.0 -> 1.15 -> 0.92!) */}
          <div className="pointer-events-none absolute inset-0 z-0" aria-hidden="true">
            <LightRays intensity={rayIntensity} />
          </div>

          {/* Dual Top-Left & Top-Right Lamp Ignition Flares */}
          <motion.div
            key={`lamp-flare-l-${replayKey}`}
            aria-hidden="true"
            initial={{ opacity: 0, scale: 0.4 }}
            animate={
              lightPhase === "dark"
                ? { opacity: 0, scale: 0.4 }
                : lightPhase === "flicker"
                ? { opacity: 0.4, scale: 0.8 }
                : lightPhase === "ignited"
                ? { opacity: 0.9, scale: 1.15 }
                : { opacity: 0.55, scale: 1.0 }
            }
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-none absolute -top-12 left-[2%] z-[1] h-28 w-44 rounded-full bg-[#fff1e6] blur-[46px]"
          />
          <motion.div
            key={`lamp-flare-r-${replayKey}`}
            aria-hidden="true"
            initial={{ opacity: 0, scale: 0.4 }}
            animate={
              lightPhase === "dark"
                ? { opacity: 0, scale: 0.4 }
                : lightPhase === "flicker"
                ? { opacity: 0.4, scale: 0.8 }
                : lightPhase === "ignited"
                ? { opacity: 0.9, scale: 1.15 }
                : { opacity: 0.55, scale: 1.0 }
            }
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-none absolute -top-12 right-[2%] z-[1] h-28 w-44 rounded-full bg-[#fff1e6] blur-[46px]"
          />

          {/* Tiny Back-Facing Silhouette Standing Inside the Converging Stage Spotlight Circle (With Dual Cast Shadows!) */}
          <motion.div
            key={`stage-figure-${replayKey}`}
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={{
              opacity:
                lightPhase === "dark"
                  ? 0
                  : lightPhase === "flicker"
                  ? 0.25
                  : 1,
            }}
            transition={{ duration: 0.95, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-none absolute bottom-[14.2%] left-1/2 -translate-x-1/2 z-[4] flex flex-col items-center"
          >
            <svg
              width="210"
              height="104"
              viewBox="0 0 210 104"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="overflow-visible"
            >
              <defs>
                <radialGradient id="stage-pool-ring" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#fff3eb" stopOpacity="0.34" />
                  <stop offset="68%" stopColor="#e8d5ce" stopOpacity="0.16" />
                  <stop offset="100%" stopColor="#e8d5ce" stopOpacity="0" />
                </radialGradient>
                <linearGradient id="rim-l" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#f8e8df" stopOpacity="0.85" />
                  <stop offset="22%" stopColor="#120f17" stopOpacity="1" />
                  <stop offset="78%" stopColor="#120f17" stopOpacity="1" />
                  <stop offset="100%" stopColor="#f8e8df" stopOpacity="0.85" />
                </linearGradient>
                <linearGradient id="shadow-left" x1="100%" y1="50%" x2="0%" y2="50%">
                  <stop offset="0%" stopColor="#040307" stopOpacity="0.72" />
                  <stop offset="100%" stopColor="#040307" stopOpacity="0" />
                </linearGradient>
                <linearGradient id="shadow-right" x1="0%" y1="50%" x2="100%" y2="50%">
                  <stop offset="0%" stopColor="#040307" stopOpacity="0.72" />
                  <stop offset="100%" stopColor="#040307" stopOpacity="0" />
                </linearGradient>
                <filter id="soft-shadow" x="-30%" y="-30%" width="160%" height="160%">
                  <feGaussianBlur stdDeviation="2.6" />
                </filter>
              </defs>

              {/* Crisp Subtle Glowing Spotlight Floor Ellipse Border */}
              <ellipse
                cx="105"
                cy="84"
                rx="98"
                ry="16"
                fill="url(#stage-pool-ring)"
                stroke="#f5e4da"
                strokeOpacity="0.28"
                strokeWidth="0.9"
              />

              {/* Dual Realistic Diverging Floor Shadows Cast by Top-Left & Top-Right Spotlights */}
              <g filter="url(#soft-shadow)">
                {/* Shadow cast slightly right-back by left spotlight */}
                <polygon
                  points="103,84 111,84 152,92 140,94"
                  fill="url(#shadow-right)"
                />
                {/* Shadow cast slightly left-back by right spotlight */}
                <polygon
                  points="99,84 107,84 70,94 58,92"
                  fill="url(#shadow-left)"
                />
                {/* Grounded contact shadow directly beneath shoes */}
                <ellipse cx="105" cy="84.5" rx="13" ry="3.2" fill="#030205" fillOpacity="0.88" />
              </g>

              {/* Tiny Back-Facing Silhouette Figure (Facing Away Into the Stage, ~70px Tall) */}
              <g>
                {/* Head (back view, subtle dual rim glow on crown & temples) */}
                <ellipse
                  cx="105"
                  cy="20.5"
                  rx="5.4"
                  ry="6.3"
                  fill="url(#rim-l)"
                  stroke="#f5e3d8"
                  strokeOpacity="0.45"
                  strokeWidth="0.6"
                />
                {/* Neck */}
                <rect x="102.8" y="25.5" width="4.4" height="4" rx="1.5" fill="#0d0b11" />
                {/* Tailored Blazer / Shoulders & Torso (Back View) */}
                <path
                  d="M93.5 31.5 C95.5 28.8 100 28.2 105 28.2 C110 28.2 114.5 28.8 116.5 31.5 L118.4 51.5 C118.5 53 116.8 53.8 115.6 53.4 L114.2 52.8 L113.5 56.5 L96.5 56.5 L95.8 52.8 L94.4 53.4 C93.2 53.8 91.5 53 91.6 51.5 Z"
                  fill="url(#rim-l)"
                  stroke="#f5e3d8"
                  strokeOpacity="0.38"
                  strokeWidth="0.55"
                />
                {/* Subtle Back Jacket Center Seam */}
                <line
                  x1="105"
                  y1="31"
                  x2="105"
                  y2="55"
                  stroke="#ffffff"
                  strokeOpacity="0.06"
                  strokeWidth="0.6"
                />
                {/* Left Leg + Shoe */}
                <path
                  d="M97.4 56 L104.2 56 L103.2 82.5 L98.5 82.5 Z"
                  fill="url(#rim-l)"
                />
                <ellipse cx="100.6" cy="83.4" rx="3.4" ry="1.6" fill="#07050a" />
                {/* Right Leg + Shoe */}
                <path
                  d="M105.8 56 L112.6 56 L111.5 82.5 L106.8 82.5 Z"
                  fill="url(#rim-l)"
                />
                <ellipse cx="109.4" cy="83.4" rx="3.4" ry="1.6" fill="#07050a" />
              </g>
            </svg>
          </motion.div>

          {/* Minimal Top Bar — Only Brand Mark + Enter Workspace */}
          <motion.header
            animate={{ opacity: isRevealed ? 1 : 0, y: isRevealed ? 0 : -10 }}
            transition={{ duration: 0.7 }}
            className="relative z-20 mx-auto w-full max-w-[1480px] px-6 sm:px-10 pt-6 flex items-center justify-between gap-4"
          >
            <button
              type="button"
              onClick={() => setActiveScreen(0)}
              className="flex items-center gap-3 cursor-pointer group"
              aria-label="FlowStage 首页"
            >
              <span className="grid h-10 w-10 place-items-center rounded-full bg-white shadow-[0_0_24px_rgba(255,255,255,0.28)] transition-transform group-hover:scale-105">
                <FlowStageMark />
              </span>
              <span className="text-sm font-semibold tracking-wide text-white">
                FlowStage
              </span>
            </button>
          </motion.header>

          {/* DEAD-CENTER CINEMA TITLE (Slightly elevated above the spotlight circle & figure below) */}
          <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 text-center pb-28 sm:pb-32">
            <motion.div
              key={`title-reveal-${replayKey}`}
              initial={{ opacity: 0, y: 12 }}
              animate={isRevealed ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
              transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
              className="mb-6 inline-flex items-center gap-2.5 rounded-full bg-white/[0.06] border border-[#e8d5ce]/25 backdrop-blur-xl px-4 py-1.5 text-xs tracking-[0.18em] text-[#e8d5ce]"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-[#e8d5ce] animate-pulse" />
              <span>FLOWSTAGE · 心流演练场</span>
            </motion.div>

            <motion.h1
              key={`h1-reveal-${replayKey}`}
              initial={{ opacity: 0, filter: "blur(16px)", y: 24 }}
              animate={
                isRevealed
                  ? { opacity: 1, filter: "blur(0px)", y: 0 }
                  : { opacity: 0, filter: "blur(16px)", y: 24 }
              }
              transition={{ duration: 0.95, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
              className="text-5xl sm:text-7xl xl:text-[86px] font-black leading-[1.08] tracking-[-0.03em] text-white max-w-5xl drop-shadow-[0_14px_45px_rgba(0,0,0,0.75)]"
              style={{ fontFamily: "'Noto Sans SC', 'Inter', sans-serif" }}
            >
              聚光灯已就位
              <motion.span
                animate={{
                  backgroundPosition: ["0% 50%", "100% 50%", "0% 50%"],
                }}
                transition={{ duration: 7, repeat: Infinity, ease: "linear" }}
                style={{
                  backgroundSize: "220% 100%",
                  backgroundImage:
                    "linear-gradient(105deg, #ffffff 15%, #e8d5ce 42%, #d4969e 58%, #ffffff 85%)",
                }}
                className="block mt-2.5 bg-clip-text text-transparent"
              >
                照亮每一次人生登台
              </motion.span>
            </motion.h1>

            <motion.p
              key={`p-reveal-${replayKey}`}
              initial={{ opacity: 0, y: 14 }}
              animate={isRevealed ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }}
              transition={{ duration: 0.75, delay: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="mt-5 max-w-2xl text-sm sm:text-base font-normal tracking-[0.08em] text-white/65"
            >
              覆盖求职 · 答辩 · 保研 · 考研 · 考公 · 留学的高校全周期 AI 实训与决策中枢
            </motion.p>

            {/* Direct 6-Track Selection Entry (Guides user to choose their future direction first) */}
            <motion.div
              key={`cta-reveal-${replayKey}`}
              initial={{ opacity: 0, y: 18 }}
              animate={isRevealed ? { opacity: 1, y: 0 } : { opacity: 0, y: 18 }}
              transition={{ duration: 0.8, delay: 0.38, ease: [0.22, 1, 0.36, 1] }}
              className="mt-8 flex flex-col items-center gap-3.5"
            >
              <div className="inline-flex items-center gap-1.5 text-[11px] tracking-[0.16em] text-[#e8d5ce]/85 uppercase">
                <Sparkles className="w-3.5 h-3.5" />
                <span>选择你的未来方向 · 进入专属备战空间</span>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2.5 max-w-2xl">
                {WORKFLOW_TRACK_LIST.map((t) => {
                  const Icon =
                    t.id === "career"
                      ? Briefcase
                      : t.id === "defense"
                      ? GraduationCap
                      : t.id === "baoyan"
                      ? Award
                      : t.id === "kaoyan"
                      ? BookOpenCheck
                      : t.id === "kaogong"
                      ? Landmark
                      : Globe2;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        try {
                          window.sessionStorage.setItem(
                            "flowstage-pending-track",
                            t.id
                          );
                        } catch {
                          // ignore
                        }
                        setWorkflowTrack(t.id);
                        handleEnterRoute(`/workspace?pickTrack=${t.id}`, "signin");
                      }}
                      className="group inline-flex items-center gap-2 rounded-full bg-white/[0.08] hover:bg-white text-white/90 hover:text-[#09080c] border border-white/18 hover:border-white backdrop-blur-xl px-5 py-2.5 text-xs sm:text-sm font-medium shadow-[0_0_24px_rgba(232,213,206,0.12)] transition-all duration-200 hover:scale-[1.03] cursor-pointer"
                    >
                      <Icon className="w-3.5 h-3.5 text-[#e8d5ce] group-hover:text-[#09080c] transition-colors" />
                      <span>{t.shortLabel}</span>
                      <ArrowRight className="w-3 h-3 opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all" />
                    </button>
                  );
                })}
              </div>
            </motion.div>
          </div>

          {/* Bottom Cue: 核心功能展示 (Click or single wheel down jumps directly to Screen 1!) */}
          <div className="relative z-20 pb-8 px-6 sm:px-10 flex items-center justify-center">
            <motion.button
              type="button"
              animate={{ opacity: isRevealed ? 1 : 0 }}
              transition={{ duration: 0.75 }}
              onClick={() => setActiveScreen(1)}
              className="group inline-flex flex-col items-center gap-1.5 text-xs tracking-[0.22em] text-white/55 hover:text-[#e8d5ce] transition-colors cursor-pointer"
            >
              <span>核心功能展示</span>
              <motion.span
                animate={{ y: [0, 5, 0] }}
                transition={{ duration: 2.0, repeat: Infinity, ease: "easeInOut" }}
              >
                <ChevronDown className="w-4 h-4" />
              </motion.span>
            </motion.button>

            {isRevealed && (
              <button
                type="button"
                onClick={() => setReplayKey((k) => k + 1)}
                title="重播开灯开场"
                className="hidden sm:inline-flex absolute right-8 bottom-8 items-center gap-1.5 rounded-full bg-white/[0.05] hover:bg-white/[0.12] border border-white/10 px-3 py-1.5 text-[11px] text-white/45 hover:text-white/85 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>重播开场</span>
              </button>
            )}
          </div>
        </section>

        {/* ===================================================================
            SCREEN 1: 100vh IMMERSIVE 16:9 KEYNOTE PPT THEATER (1 SLIDE = 1 FEATURE)
            =================================================================== */}
        <section className="relative h-screen w-full bg-gradient-to-b from-[#07060b] via-[#0d0a14] to-[#07060b] px-5 sm:px-8 py-6 sm:py-8 flex flex-col justify-between overflow-hidden">
          {/* Top Bar inside Screen 1: Return to Opening + Chapter Pills + Enter Workspace */}
          <div className="mx-auto w-full max-w-[1320px] flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setActiveScreen(0)}
              className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.06] hover:bg-white/[0.14] border border-white/12 px-3.5 py-1.5 text-xs text-white/75 hover:text-white transition-colors cursor-pointer"
            >
              <ChevronUp className="w-3.5 h-3.5 text-[#e8d5ce]" />
              <span>返回开场首屏</span>
            </button>

            <div className="flex flex-wrap items-center gap-1.5 rounded-full bg-white/[0.05] border border-white/10 p-1">
              {KEYNOTE_SLIDES.map((s, idx) => {
                const active = idx === slideIdx;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => goSlide(idx)}
                    className={`relative rounded-full px-3.5 py-1.5 text-xs transition-colors cursor-pointer ${
                      active
                        ? "text-black font-semibold"
                        : "text-white/60 hover:text-white"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="keynote-pill-bg"
                        transition={{ type: "spring", stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-full bg-white shadow-sm"
                      />
                    )}
                    <span className="relative z-10 font-mono mr-1.5 opacity-65">
                      {s.num}
                    </span>
                    <span className="relative z-10">{s.label}</span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setActiveScreen(0)}
              className="inline-flex items-center gap-1.5 rounded-full bg-white text-[#0b0a0f] hover:bg-[#e8d5ce] px-4 py-2 text-xs font-semibold transition-colors cursor-pointer"
            >
              <span>选择未来方向</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Centered Widescreen 16:9 Keynote Slide Stage */}
          <div className="mx-auto w-full max-w-[1240px] flex-1 flex items-center py-4 min-h-0">
            <div className="w-full relative rounded-[28px] p-[1px] bg-gradient-to-b from-[#e8d5ce]/40 via-white/15 to-white/[0.05] shadow-[0_36px_110px_rgba(0,0,0,0.85)]">
              <div className="relative rounded-[27px] bg-[#110e17] overflow-hidden h-[calc(100vh-180px)] max-h-[680px] min-h-[480px] flex flex-col justify-between p-6 sm:p-9 lg:p-11">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-28 -right-28 h-80 w-80 rounded-full bg-[#e8d5ce]/10 blur-3xl"
                />

                {/* Slide Top Header */}
                <div className="relative z-10 flex items-center justify-between text-xs border-b border-white/10 pb-3.5">
                  <div className="flex items-center gap-2.5">
                    <span className="h-2 w-2 rounded-full bg-[#e8d5ce]" />
                    <span className="font-mono tracking-[0.18em] text-[#e8d5ce]">
                      SLIDE {currentSlide.num} / 0{KEYNOTE_SLIDES.length} ·{" "}
                      {currentSlide.en}
                    </span>
                  </div>
                  <span className="hidden sm:inline font-mono text-[11px] text-white/40">
                    滚轮 / 方向键自由翻页
                  </span>
                </div>

                {/* Slide Dynamic Body */}
                <div className="relative z-10 flex-1 flex items-center py-4 min-h-0 overflow-hidden">
                  <AnimatePresence mode="wait" custom={slideDir}>
                    {currentSlide.id === "tracks" && (
                      <motion.div
                        key="slide-tracks"
                        initial={{ opacity: 0, x: slideDir * 36 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: slideDir * -36 }}
                        transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                        className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-center"
                      >
                        <div className="lg:col-span-5 space-y-5">
                          <div className="inline-flex items-center gap-2 text-xs text-[#e8d5ce]">
                            <Radar className="w-4 h-4" />
                            <span>功能示例 01 · 六大毕业去向智能决策</span>
                          </div>
                          <h3 className="text-3xl sm:text-4xl font-bold tracking-tight text-white leading-tight">
                            全周期人生分流
                            <span className="block text-[#e8d5ce] mt-1">
                              一处掌控六大主线
                            </span>
                          </h3>
                          <p className="text-sm text-white/60 leading-relaxed">
                            内置 64 所 985/211 保研生源与近 5 年考研线、国省选调事业编进面分、美英欧港澳新 6 大留学对比与多平台岗位雷达，切换目标自动适配全站工作流。
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              setWorkflowTrack("baoyan");
                              handleEnterRoute("/baoyan", "signin");
                            }}
                            className="inline-flex items-center gap-2 rounded-full bg-white text-black hover:bg-[#e8d5ce] px-5 py-2.5 text-xs font-semibold transition-colors cursor-pointer"
                          >
                            <span>立即体验智能定校与选岗</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-3">
                          {[
                            { id: "career" as const, title: "求职冲刺", stat: "多平台 JD", desc: "BM25+语义 RRF 排序与简历对齐", href: "/career" },
                            { id: "defense" as const, title: "竞赛答辩", stat: "10×15 页", desc: "所见即所得 PPT + 评委 X 光体检", href: "/ppt" },
                            { id: "baoyan" as const, title: "保研推免", stat: "64 所 985/211", desc: "历年生源占比 + 4 维差距诊断", href: "/baoyan" },
                            { id: "kaoyan" as const, title: "考研择校", stat: "5 年复试线", desc: "估分自动划分冲稳保与 408 筛选", href: "/kaoyan" },
                            { id: "kaogong" as const, title: "考公考编", stat: "4 大通道", desc: "身份精准选岗 + 结构化面试库", href: "/kaogong" },
                            { id: "abroad" as const, title: "出国留学", stat: "6 国 29 名校", desc: "花销学制对比 + QS 智能定校", href: "/abroad" },
                          ].map((item) => (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => {
                                setWorkflowTrack(item.id);
                                handleEnterRoute(item.href, "signin");
                              }}
                              className="rounded-2xl bg-[#181421]/95 hover:bg-[#221c2e] border border-white/12 hover:border-[#e8d5ce]/45 p-4 text-left space-y-2 transition-all cursor-pointer shadow-xl"
                            >
                              <div className="flex items-center justify-between">
                                <span className="text-sm font-bold text-white">{item.title}</span>
                                <span className="font-mono text-[10px] text-[#e8d5ce] bg-[#e8d5ce]/12 px-2 py-0.5 rounded-full">
                                  {item.stat}
                                </span>
                              </div>
                              <p className="text-[11px] text-white/60 leading-relaxed">
                                {item.desc}
                              </p>
                            </button>
                          ))}
                        </div>
                      </motion.div>
                    )}

                    {currentSlide.id === "copilot" && (
                      <motion.div
                        key="slide-copilot"
                        initial={{ opacity: 0, x: slideDir * 36 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: slideDir * -36 }}
                        transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                        className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-center"
                      >
                        <div className="lg:col-span-5 space-y-5">
                          <div className="inline-flex items-center gap-2 text-xs text-[#e8d5ce]">
                            <Sparkles className="w-4 h-4" />
                            <span>功能示例 05 · 全站 AI 领航官</span>
                          </div>
                          <h3 className="text-3xl sm:text-4xl font-bold tracking-tight text-white leading-tight">
                            SSE 流式 Agent
                            <span className="block text-[#e8d5ce] mt-1">
                              MCP 工具链 × 本地 RAG
                            </span>
                          </h3>
                          <p className="text-sm text-white/60 leading-relaxed">
                            全局 Ctrl+J 随叫随到：实时流式展示自主规划步骤、调用 6 大标准 JSON-RPC MCP 工具、检索浏览器 IndexedDB 个人知识库，并通过 PII 脱敏网关守护隐私。
                          </p>
                        </div>
                        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {[
                            { tag: "SSE STREAM", title: "逐字流式推理 & 思考链路可视化", desc: "实时呈现规划步骤、工具调用参数与耗时，拒绝干等黑盒。" },
                            { tag: "MCP 2.0", title: "标准 /api/mcp 六大原子工具", desc: "人岗匹配、RAG 召回、防穿帮核验、PPT 质检、技能写入与上台配置。" },
                            { tag: "INDEXEDDB RAG", title: "端侧个人项目知识库溯源", desc: "上传实验报告与 README 自动切片检索，每句回答强制附带来源编号。" },
                            { tag: "PII GUARD", title: "出站自动脱敏 + 账号独立隔离", desc: "手机/邮箱/身份证出站自动掩码、回包还原，多账号数据与密钥严格隔离。" },
                          ].map((c) => (
                            <div
                              key={c.tag}
                              className="rounded-2xl bg-[#181421]/95 border border-white/12 p-4 space-y-2 shadow-xl"
                            >
                              <span className="inline-block rounded-full bg-[#e8d5ce]/12 border border-[#e8d5ce]/30 px-2.5 py-0.5 font-mono text-[10px] text-[#e8d5ce]">
                                {c.tag}
                              </span>
                              <div className="text-sm font-semibold text-white">{c.title}</div>
                              <p className="text-[11.5px] text-white/60 leading-relaxed">{c.desc}</p>
                            </div>
                          ))}
                        </div>
                      </motion.div>
                    )}

                    {false && (
                      <motion.div
                        key="slide-radar"
                        initial={{ opacity: 0, x: slideDir * 36 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: slideDir * -36 }}
                        transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                        className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-center"
                      >
                        <div className="lg:col-span-5 space-y-5">
                          <div className="inline-flex items-center gap-2 text-xs text-[#e8d5ce]">
                            <Radar className="w-4 h-4" />
                            <span>功能示例 01 · 精准锁定目标岗位</span>
                          </div>
                          <h3 className="text-3xl sm:text-4xl font-bold tracking-tight text-white leading-tight">
                            多平台岗位雷达
                            <span className="block text-[#e8d5ce] mt-1">
                              直击面试官隐性考点
                            </span>
                          </h3>
                          <p className="text-sm text-white/60 leading-relaxed">
                            横向对比多个真实在招岗位 JD，自动拆解硬性关键词与工程隐性素养缺口，一键联动简历精修与投递看板。
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              setWorkflowTrack("career");
                              handleEnterRoute("/career", "signin");
                            }}
                            className="inline-flex items-center gap-2 rounded-full bg-white text-black hover:bg-[#e8d5ce] px-6 py-3 text-xs font-semibold transition-colors cursor-pointer"
                          >
                            <span>体验岗位雷达</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
                          {[
                            {
                              company: "字节跳动 · 飞书前端",
                              score: 91,
                              tag: "主攻推荐",
                              gaps: ["WebAssembly 性能调优", "协同 CRDT 冲突处理"],
                            },
                            {
                              company: "腾讯 · 微信事业群",
                              score: 84,
                              tag: "高契合",
                              gaps: ["弱网缓存降级策略", "端到端监控埋点"],
                            },
                          ].map((job) => (
                            <div
                              key={job.company}
                              className="rounded-2xl bg-white/[0.04] border border-white/12 p-5 space-y-4"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <div className="text-sm font-bold text-white">
                                    {job.company}
                                  </div>
                                  <span className="inline-block mt-1 rounded-full bg-[#e8d5ce]/15 text-[#e8d5ce] px-2.5 py-0.5 text-[10.5px]">
                                    {job.tag}
                                  </span>
                                </div>
                                <div className="text-right">
                                  <div className="font-mono text-2xl font-bold text-white">
                                    {job.score}%
                                  </div>
                                  <div className="text-[10px] text-white/45">
                                    语义契合度
                                  </div>
                                </div>
                              </div>
                              <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                                <div
                                  style={{ width: `${job.score}%` }}
                                  className="h-full rounded-full bg-gradient-to-r from-[#e8d5ce] to-[#d4969e]"
                                />
                              </div>
                              <div className="space-y-1.5 pt-1">
                                <div className="text-[11px] text-white/50">
                                  AI 洞察隐性加分项：
                                </div>
                                {job.gaps.map((g) => (
                                  <div
                                    key={g}
                                    className="flex items-center gap-2 text-xs text-white/85"
                                  >
                                    <CheckCircle2 className="w-3.5 h-3.5 text-[#e8d5ce] shrink-0" />
                                    <span>{g}</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          ))}
                          <div className="sm:col-span-2 rounded-2xl bg-white/[0.03] border border-white/10 px-5 py-3.5 flex items-center justify-between text-xs text-white/75">
                            <span>已打通投递进度 4 栏看板 · 保研套磁信生成 · 高频面试翻牌</span>
                            <span className="font-mono text-[#e8d5ce]">SYNCED</span>
                          </div>
                        </div>
                      </motion.div>
                    )}

                    {currentSlide.id === "resume" && (
                      <motion.div
                        key="slide-resume"
                        initial={{ opacity: 0, x: slideDir * 36 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: slideDir * -36 }}
                        transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                        className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-center"
                      >
                        <div className="lg:col-span-5 space-y-5">
                          <div className="inline-flex items-center gap-2 text-xs text-[#e8d5ce]">
                            <FileText className="w-4 h-4" />
                            <span>功能示例 02 · 所见即所得高定简历</span>
                          </div>
                          <h3 className="text-3xl sm:text-4xl font-bold tracking-tight text-white leading-tight">
                            10 版式 × 10 配色
                            <span className="block text-[#e8d5ce] mt-1">
                              Word 导出
                            </span>
                          </h3>
                          <p className="text-sm text-white/60 leading-relaxed">
                            全部版式原生支持证件照，支持 AI STAR 润色与三档密度调节，毫秒级导出零浮动框标准 `.docx` 与矢量 PDF。
                          </p>

                          <div className="space-y-3 pt-1">
                            <div className="flex flex-wrap gap-2">
                              {MINI_RESUME_LAYOUTS.map((l) => (
                                <button
                                  key={l.id}
                                  type="button"
                                  onClick={() => setMiniLayout(l.id)}
                                  className={`rounded-full px-3.5 py-1.5 text-xs transition-all cursor-pointer border ${
                                    miniLayout === l.id
                                      ? "bg-white text-black font-semibold border-white"
                                      : "bg-white/[0.05] text-white/75 border-white/15 hover:border-white/35"
                                  }`}
                                >
                                  {l.label}
                                </button>
                              ))}
                            </div>
                            <div className="flex items-center gap-2.5">
                              {MINI_RESUME_COLORS.map((col, idx) => (
                                <button
                                  key={col.id}
                                  type="button"
                                  onClick={() => setMiniColorIdx(idx)}
                                  title={col.name}
                                  className={`h-7 w-7 rounded-full transition-transform cursor-pointer border-2 ${
                                    miniColorIdx === idx
                                      ? "scale-115 border-white shadow-lg"
                                      : "border-white/25 hover:scale-105"
                                  }`}
                                  style={{ backgroundColor: col.primary }}
                                />
                              ))}
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              setWorkflowTrack("career");
                              handleEnterRoute("/resume", "signin");
                            }}
                            className="inline-flex items-center gap-2 rounded-full bg-white text-black hover:bg-[#e8d5ce] px-6 py-3 text-xs font-semibold transition-colors cursor-pointer"
                          >
                            <span>进入简历工坊</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="lg:col-span-7 flex justify-center">
                          <div className="w-full max-w-[540px] rounded-xl bg-white text-zinc-900 shadow-[0_24px_65px_rgba(0,0,0,0.6)] overflow-hidden border border-white/20">
                            {miniLayout === "sidebar" ? (
                              <div className="grid grid-cols-12 min-h-[330px]">
                                <div
                                  className="col-span-4 p-5 text-white space-y-4 transition-colors duration-300"
                                  style={{ backgroundColor: activeMiniColor.primary }}
                                >
                                  <div className="mx-auto h-14 w-14 rounded-full bg-white/20 border-2 border-white/80 flex items-center justify-center">
                                    <User className="w-6 h-6 text-white/90" />
                                  </div>
                                  <div className="text-center">
                                    <div className="text-sm font-bold">陈思远</div>
                                    <div className="text-[10px] text-white/75 mt-0.5">
                                      前端开发工程师
                                    </div>
                                  </div>
                                  <div className="space-y-1.5 pt-2 border-t border-white/20 text-[10px] text-white/85">
                                    <div>杭州 · 浙江大学</div>
                                    <div>React / TypeScript</div>
                                    <div>Next.js / Node.js</div>
                                  </div>
                                </div>
                                <div className="col-span-8 p-5 space-y-3.5 text-[11px]">
                                  <div>
                                    <div
                                      className="font-bold pb-1 mb-1.5 border-b"
                                      style={{
                                        color: activeMiniColor.primary,
                                        borderColor: `${activeMiniColor.primary}40`,
                                      }}
                                    >
                                      教育背景
                                    </div>
                                    <div className="font-semibold text-zinc-900">
                                      计算机科学与技术 · 本科（GPA 3.88 / 4.0）
                                    </div>
                                  </div>
                                  <div>
                                    <div
                                      className="font-bold pb-1 mb-1.5 border-b"
                                      style={{
                                        color: activeMiniColor.primary,
                                        borderColor: `${activeMiniColor.primary}40`,
                                      }}
                                    >
                                      核心项目经历
                                    </div>
                                    <div className="space-y-1 text-zinc-600">
                                      <div className="font-semibold text-zinc-900">
                                        FlowStage 智能演练平台 · 核心研发
                                      </div>
                                      <div>• 负责简历的 Word 导出功能</div>
                                      <div>• 构建端侧隐私演练舱，实现 0 帧视频上传实时追踪</div>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            ) : miniLayout === "table" ? (
                              <div className="p-5 space-y-3 min-h-[330px]">
                                <div
                                  className="text-center text-base font-bold tracking-[0.25em] transition-colors duration-300"
                                  style={{ color: activeMiniColor.primary }}
                                >
                                  个人简历
                                </div>
                                <table className="w-full border-collapse text-[10.5px]">
                                  <tbody>
                                    <tr>
                                      <td
                                        className="border px-2.5 py-1.5 font-semibold"
                                        style={{
                                          backgroundColor: activeMiniColor.tint,
                                          borderColor: `${activeMiniColor.primary}45`,
                                          color: activeMiniColor.primary,
                                        }}
                                      >
                                        姓名
                                      </td>
                                      <td
                                        className="border px-2.5 py-1.5 font-semibold"
                                        style={{ borderColor: `${activeMiniColor.primary}45` }}
                                      >
                                        陈思远
                                      </td>
                                      <td
                                        className="border px-2.5 py-1.5 font-semibold"
                                        style={{
                                          backgroundColor: activeMiniColor.tint,
                                          borderColor: `${activeMiniColor.primary}45`,
                                          color: activeMiniColor.primary,
                                        }}
                                      >
                                        意向岗位
                                      </td>
                                      <td
                                        className="border px-2.5 py-1.5"
                                        style={{ borderColor: `${activeMiniColor.primary}45` }}
                                      >
                                        前端开发
                                      </td>
                                      <td
                                        rowSpan={2}
                                        className="border p-2 w-16 text-center align-middle"
                                        style={{ borderColor: `${activeMiniColor.primary}45` }}
                                      >
                                        <div className="mx-auto h-12 w-10 rounded bg-zinc-100 border border-zinc-300 flex items-center justify-center">
                                          <User className="w-4 h-4 text-zinc-400" />
                                        </div>
                                      </td>
                                    </tr>
                                    <tr>
                                      <td
                                        className="border px-2.5 py-1.5 font-semibold"
                                        style={{
                                          backgroundColor: activeMiniColor.tint,
                                          borderColor: `${activeMiniColor.primary}45`,
                                          color: activeMiniColor.primary,
                                        }}
                                      >
                                        院校
                                      </td>
                                      <td
                                        colSpan={3}
                                        className="border px-2.5 py-1.5"
                                        style={{ borderColor: `${activeMiniColor.primary}45` }}
                                      >
                                        浙江大学 · 计算机科学与技术（本科）
                                      </td>
                                    </tr>
                                    <tr>
                                      <td
                                        colSpan={5}
                                        className="border px-2.5 py-1 text-center font-bold"
                                        style={{
                                          backgroundColor: activeMiniColor.tint,
                                          borderColor: `${activeMiniColor.primary}45`,
                                          color: activeMiniColor.primary,
                                        }}
                                      >
                                        核 心 项 目 经 历
                                      </td>
                                    </tr>
                                    <tr>
                                      <td
                                        colSpan={5}
                                        className="border px-3 py-2.5 space-y-1 text-zinc-700"
                                        style={{ borderColor: `${activeMiniColor.primary}45` }}
                                      >
                                        <div className="font-bold text-zinc-900">
                                          FlowStage 全栈求职与答辩演练系统
                                        </div>
                                        <div>• 设计纯流式文档渲染内核与离线蓝图解析管线</div>
                                        <div>• 集成 STAR 语义润色与多维量化复盘报表</div>
                                      </td>
                                    </tr>
                                  </tbody>
                                </table>
                              </div>
                            ) : (
                              <div className="min-h-[330px]">
                                <div
                                  className="px-6 py-4 flex items-center justify-between border-b-4 transition-colors duration-300"
                                  style={{ borderColor: activeMiniColor.primary }}
                                >
                                  <div className="space-y-1">
                                    <div className="flex items-baseline gap-2.5">
                                      <span
                                        className="text-lg font-bold"
                                        style={{ color: activeMiniColor.primary }}
                                      >
                                        陈思远
                                      </span>
                                      <span className="text-[11px] font-medium text-zinc-500">
                                        前端开发工程师
                                      </span>
                                    </div>
                                    <div className="text-[10.5px] text-zinc-500">
                                      杭州 · 138****8888 · zhiyao@flowstage.ai
                                    </div>
                                  </div>
                                  <div className="h-14 w-11 rounded bg-zinc-100 border border-zinc-200 flex items-center justify-center shrink-0">
                                    <User className="w-5 h-5 text-zinc-400" />
                                  </div>
                                </div>
                                <div className="p-6 space-y-4 text-[11px]">
                                  <div>
                                    <div
                                      className="mb-2 border-b"
                                      style={{ borderColor: activeMiniColor.primary }}
                                    >
                                      <span
                                        className="inline-block px-3 py-0.5 text-white text-[10.5px] font-bold transition-colors duration-300"
                                        style={{ backgroundColor: activeMiniColor.primary }}
                                      >
                                        教育背景
                                      </span>
                                    </div>
                                    <div className="flex justify-between font-semibold text-zinc-900">
                                      <span>浙江大学 · 计算机科学与技术（本科）</span>
                                      <span className="text-zinc-400 font-mono text-[10px]">
                                        2023.09 - 2027.06
                                      </span>
                                    </div>
                                  </div>
                                  <div>
                                    <div
                                      className="mb-2 border-b"
                                      style={{ borderColor: activeMiniColor.primary }}
                                    >
                                      <span
                                        className="inline-block px-3 py-0.5 text-white text-[10.5px] font-bold transition-colors duration-300"
                                        style={{ backgroundColor: activeMiniColor.primary }}
                                      >
                                        核心项目经历
                                      </span>
                                    </div>
                                    <div className="space-y-1 text-zinc-600">
                                      <div className="font-semibold text-zinc-900">
                                        FlowStage 心流演练场 · 架构负责人
                                      </div>
                                      <div>• 设计 10 种简历版式和配色，支持导出 Word</div>
                                      <div>• 设计离线 PPT 坐标蓝图系统，实现大模型精准填槽与废页自动裁剪</div>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      </motion.div>
                    )}

                    {currentSlide.id === "ppt" && (
                      <motion.div
                        key="slide-ppt"
                        initial={{ opacity: 0, x: slideDir * 36 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: slideDir * -36 }}
                        transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                        className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-center"
                      >
                        <div className="lg:col-span-5 space-y-5">
                          <div className="inline-flex items-center gap-2 text-xs text-[#e8d5ce]">
                            <Presentation className="w-4 h-4" />
                            <span>答辩演练</span>
                          </div>
                          <h3 className="text-3xl sm:text-4xl font-bold tracking-tight text-white leading-tight">
                            离线坐标蓝图剖析
                            <span className="block text-[#e8d5ce] mt-1">
                              精准填槽，自动裁废页
                            </span>
                          </h3>
                          <div className="space-y-2.5 text-xs sm:text-sm text-white/75">
                            {[
                              { icon: Scissors, text: "智能精简 30 页膨胀模板，自动删除多余废页" },
                              { icon: Sparkles, text: "按原框字号上限精准填入，防爆框不挡图形" },
                              { icon: CheckCircle2, text: "逐页写入真实演讲者备注，一键导出原生 .pptx" },
                            ].map((row) => {
                              const Icon = row.icon;
                              return (
                                <div key={row.text} className="flex items-center gap-2.5">
                                  <Icon className="w-4 h-4 text-[#e8d5ce] shrink-0" />
                                  <span>{row.text}</span>
                                </div>
                              );
                            })}
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setWorkflowTrack("defense");
                              handleEnterRoute("/ppt", "signin");
                            }}
                            className="inline-flex items-center gap-2 rounded-full bg-white text-black hover:bg-[#e8d5ce] px-6 py-3 text-xs font-semibold transition-colors cursor-pointer"
                          >
                            <span>进入 PPT 工坊</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="lg:col-span-7">
                          <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-white/15 bg-black shadow-2xl">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src="/ppt-templates/thumbs/grad-15.png"
                              alt="PPT 蓝图示例"
                              className="h-full w-full object-cover opacity-90"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/30" />
                            <div className="absolute top-4 left-4 flex flex-wrap gap-1.5">
                              {["P01 封面", "P02 目录", "P04 架构", "P08 实验数据", "P10 致谢"].map(
                                (pill, idx) => (
                                  <span
                                    key={pill}
                                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-mono backdrop-blur-md border ${
                                      idx === 0
                                        ? "bg-white text-black font-semibold border-white"
                                        : "bg-black/60 text-white/85 border-white/20"
                                    }`}
                                  >
                                    {pill}
                                  </span>
                                )
                              )}
                            </div>
                            <div className="absolute bottom-4 left-4 right-4 rounded-xl bg-black/75 backdrop-blur-xl border border-white/15 px-4 py-3 flex items-center justify-between gap-3">
                              <div className="min-w-0">
                                <div className="text-[10.5px] text-[#e8d5ce] font-medium">
                                  自动写入 .pptx 备注 · 第 1 页答辩逐字稿
                                </div>
                                <div className="text-xs text-white/90 truncate mt-0.5">
                                  各位评委老师好，本次汇报围绕核心痛点拆解、系统架构设计与量化实验验证展开……
                                </div>
                              </div>
                              <span className="shrink-0 rounded-full bg-emerald-400/20 text-emerald-300 border border-emerald-400/30 px-2.5 py-0.5 text-[10px] font-mono">
                                已裁废页
                              </span>
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    )}

                    {currentSlide.id === "studio" && (
                      <motion.div
                        key="slide-studio"
                        initial={{ opacity: 0, x: slideDir * 36 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: slideDir * -36 }}
                        transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                        className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-center"
                      >
                        <div className="lg:col-span-5 space-y-5">
                          <div className="inline-flex items-center gap-2 text-xs text-[#e8d5ce]">
                            <Radio className="w-4 h-4" />
                            <span>功能示例 04 · 沉浸式实战演练与复盘</span>
                          </div>
                          <h3 className="text-3xl sm:text-4xl font-bold tracking-tight text-white leading-tight">
                            真人神经语音考官
                            <span className="block text-[#e8d5ce] mt-1">
                              端侧隐私 0 帧上传
                            </span>
                          </h3>
                          <p className="text-sm text-white/60 leading-relaxed">
                            携带精修简历与答辩 PPT 上台试讲，AI 考官结合您的真实内容连环追问，实时追踪视线、语速与控时节奏并归档复盘报告。
                          </p>
                          <div className="inline-flex items-center gap-2 rounded-full bg-white/[0.06] border border-white/12 px-3.5 py-1.5 text-xs text-white/80">
                            <ShieldCheck className="w-4 h-4 text-emerald-400" />
                            <span>浏览器端侧实时分析 · 视频零离开本机</span>
                          </div>
                          <div>
                            <button
                              type="button"
                              onClick={() => handleEnterRoute("/studio", "signin")}
                              className="inline-flex items-center gap-2 rounded-full bg-white text-black hover:bg-[#e8d5ce] px-6 py-3 text-xs font-semibold transition-colors cursor-pointer"
                            >
                              <span>进入演练舞台</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="lg:col-span-7 rounded-2xl bg-[#181421] border border-white/12 p-6 space-y-5 shadow-2xl">
                          <div className="flex items-center justify-between">
                            <div className="inline-flex items-center gap-2 text-xs text-[#e8d5ce]">
                              <Volume2 className="w-4 h-4" />
                              <span>AI 考官 / 评委 · 语音深度追问中</span>
                            </div>
                            <span className="font-mono text-[11px] text-emerald-300">
                              LIVE · 00:42
                            </span>
                          </div>

                          <div className="h-24 rounded-xl bg-black/45 border border-white/10 px-5 flex items-center justify-between gap-1.5">
                            {WAVE_BARS.map((h, i) => (
                              <motion.span
                                key={i}
                                animate={{
                                  height: [
                                    `${Math.max(18, h * 0.45)}%`,
                                    `${h}%`,
                                    `${Math.max(20, h * 0.5)}%`,
                                  ],
                                }}
                                transition={{
                                  repeat: Infinity,
                                  duration: 1.2 + (i % 5) * 0.18,
                                  ease: "easeInOut",
                                }}
                                className="w-1.5 rounded-full bg-gradient-to-t from-[#d4969e] to-[#e8d5ce]"
                              />
                            ))}
                          </div>

                          <div className="rounded-xl bg-white/[0.04] border border-white/10 p-4 text-xs sm:text-sm text-white/90 leading-relaxed">
                            “你提到在核心模块中降低了响应延迟，如果面对高并发突发流量，你的限流降级与实验对比基线是如何验证的？”
                          </div>

                          <div className="grid grid-cols-3 gap-3">
                            {[
                              { label: "眼神专注度", val: "92%" },
                              { label: "表达流畅度", val: "89 分" },
                              { label: "视频上传量", val: "0 Bytes" },
                            ].map((m) => (
                              <div
                                key={m.label}
                                className="rounded-xl bg-white/[0.04] border border-white/10 px-4 py-3"
                              >
                                <div className="text-[11px] text-white/50">{m.label}</div>
                                <div className="font-mono text-base font-bold text-white mt-0.5">
                                  {m.val}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </motion.div>
                    )}

                    {/* SLIDE 05: CORE RESEARCH & ARCHITECTURE */}
                    {currentSlide.id === "tech" && (
                      <motion.div
                        key="slide-tech"
                        initial={{ opacity: 0, x: slideDir * 36 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: slideDir * -36 }}
                        transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                        className="w-full grid grid-cols-1 lg:grid-cols-12 gap-7 items-center"
                      >
                        <div className="lg:col-span-4 space-y-5">
                          <div className="inline-flex items-center gap-2 text-xs text-[#e8d5ce]">
                            <Cpu className="w-4 h-4" />
                            <span>技术架构</span>
                          </div>
                          <h3 className="text-3xl sm:text-4xl font-bold tracking-tight text-white leading-tight">
                            FlowStage 如何工作
                            <span className="block text-[#e8d5ce] mt-1">
                              全链路工程落地
                            </span>
                          </h3>
                          <p className="text-sm text-white/60 leading-relaxed">
                            从个人资料中检索证据，辅助核对简历内容和整理课件。演练时，视线和声学分析在浏览器中运行。
                          </p>
                          <div className="grid grid-cols-3 gap-2 pt-1">
                            {[
                              { val: "478 点", label: "端侧人脸虹膜" },
                              { val: "21,497", label: "离线 PPT 槽位" },
                              { val: "0 帧", label: "视频云端上传" },
                            ].map((stat) => (
                              <div
                                key={stat.label}
                                className="rounded-xl bg-white/[0.04] border border-white/10 px-2.5 py-2.5 text-center"
                              >
                                <div className="font-mono text-sm font-bold text-white">
                                  {stat.val}
                                </div>
                                <div className="text-[10px] text-white/50 mt-0.5">
                                  {stat.label}
                                </div>
                              </div>
                            ))}
                          </div>
                          <div>
                            <button
                              type="button"
                              onClick={() => handleEnterRoute("/workspace", "signin")}
                              className="inline-flex items-center gap-2 rounded-full bg-white text-black hover:bg-[#e8d5ce] px-6 py-3 text-xs font-semibold transition-colors cursor-pointer"
                            >
                              <span>进入心流工作台</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-6 gap-3">
                          {[
                            {
                              span: "sm:col-span-3",
                              venue: "SIGIR · EMNLP 2025",
                              title: "BM25 + 语义向量 + RRF 混合人岗排序",
                              desc: "融合稀疏词法精准命中与 12 维岗位能力语义余弦，通过倒数排名融合消除多岗位打分偏置。",
                            },
                            {
                              span: "sm:col-span-3",
                              venue: "EMNLP 2023 · NeurIPS 2023",
                              title: "FActScore 原子核验 & Self-Refine 精修",
                              desc: "将 AI 润色拆解为原子事实与原始经历比对，精准标识新增量化口径，从源头杜绝面试穿帮。",
                            },
                            {
                              span: "sm:col-span-2",
                              venue: "EMNLP 2025 · CVPR 2025",
                              title: "PPTAgent 两阶段蓝图 & PPTEval 质检",
                              desc: "107 套原版模板离线坐标剖析，内容/防溢字/逻辑三维自动质检。",
                            },
                            {
                              span: "sm:col-span-2",
                              venue: "CVPR · IEEE TVCG 2024",
                              title: "本地 MediaPipe 视线 & F0 声学韵律",
                              desc: "纯本地 WASM 478 点 3D 偏航角追踪 + Web Audio 自相关基频波动计算。",
                            },
                            {
                              span: "sm:col-span-2",
                              venue: "EMNLP 2023",
                              title: "G-Eval 结构化量表复盘",
                              desc: "基于 1–5 级显式 Rubric 量表与原话证据锚点归因，告别黑盒打分。",
                            },
                          ].map((tech) => (
                            <div
                              key={tech.title}
                              className={`${tech.span} rounded-2xl bg-[#181421]/95 border border-white/12 p-4 flex flex-col justify-between gap-2.5 shadow-xl`}
                            >
                              <div className="inline-flex items-center self-start rounded-full bg-[#e8d5ce]/12 border border-[#e8d5ce]/30 px-2.5 py-0.5 font-mono text-[10px] text-[#e8d5ce]">
                                {tech.venue}
                              </div>
                              <div className="space-y-1.5">
                                <div className="text-sm font-semibold text-white leading-snug">
                                  {tech.title}
                                </div>
                                <p className="text-[11.5px] text-white/60 leading-relaxed">
                                  {tech.desc}
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Slide Bottom Controls */}
                <div className="relative z-10 pt-3.5 border-t border-white/10 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2">
                    {KEYNOTE_SLIDES.map((s, idx) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => goSlide(idx)}
                        aria-label={`切换到第 ${idx + 1} 页`}
                        className={`h-1.5 rounded-full transition-all cursor-pointer ${
                          idx === slideIdx
                            ? "w-8 bg-[#e8d5ce]"
                            : "w-2 bg-white/20 hover:bg-white/45"
                        }`}
                      />
                    ))}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={prevSlide}
                      className="inline-flex h-9 items-center gap-1 rounded-full bg-white/[0.06] hover:bg-white/[0.15] border border-white/12 px-4 text-xs text-white transition-colors cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                      <span>上一页</span>
                    </button>
                    <button
                      type="button"
                      onClick={nextSlide}
                      className="inline-flex h-9 items-center gap-1 rounded-full bg-white text-black hover:bg-[#e8d5ce] px-4 text-xs font-semibold transition-colors cursor-pointer"
                    >
                      <span>下一页</span>
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Minimal Bottom Footer Strip inside Screen 1 */}
          <div className="mx-auto w-full max-w-[1320px] flex items-center justify-between text-[11px] text-white/40">
            <span>FlowStage · 心流演练场</span>
            <span>滚轮向上返回首屏 · 滚轮向下切换演示页</span>
          </div>
        </section>
      </motion.div>
    </div>
  );
}
