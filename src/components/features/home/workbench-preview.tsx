"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  motion,
  AnimatePresence,
  useScroll,
  useTransform,
  useMotionValue,
  useSpring,
} from "framer-motion";
import {
  Presentation,
  SlidersHorizontal,
  Layers,
  Eye,
  ArrowUpRight,
} from "lucide-react";
import { PptSlideCanvas } from "@/components/features/ppt/ppt-slide-canvas";
import { PRESET_PPT_TEMPLATES } from "@/data/mocks/ppt-mock";

type StageTab = "ppt" | "wipe" | "templates" | "gaze";

const STAGE_TABS: {
  id: StageTab;
  label: string;
  href: string;
  icon: React.ElementType;
}[] = [
  { id: "ppt", label: "PPT 模板", href: "/ppt", icon: Presentation },
  { id: "wipe", label: "简历精修", href: "/resume", icon: SlidersHorizontal },
  { id: "templates", label: "A4 原件", href: "/templates", icon: Layers },
  { id: "gaze", label: "视线遥测", href: "/studio", icon: Eye },
];

const MINI_SHEETS = [
  {
    tag: "前端开发",
    name: "陈*宁 · 字节飞书 Offer",
    line1: "FlowCanvas 在线协同白板引擎",
    line2: "万级节点帧率提升至 60 FPS，内存降低 38%",
    score: "95",
  },
  {
    tag: "后端算法",
    name: "周*航 · 阿里淘天 Offer",
    line1: "SecKillMesh 分布式高并发秒杀网关",
    line2: "Redis Lua 原子预扣减，单节点承载 7,400 QPS",
    score: "94",
  },
  {
    tag: "学术保研",
    name: "林*清 · 清华夏令营优营",
    line1: "轻量化跨模态视觉注意力网络",
    line2: "参数量压缩 41%，推理吞吐提升 1.8x",
    score: "97",
  },
];

export function WorkbenchPreview() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [activeTab, setActiveTab] = useState<StageTab>("ppt");
  const [isHovered, setIsHovered] = useState(false);
  const [wipePercent, setWipePercent] = useState(56);
  const [cursorNorm, setCursorNorm] = useState({ x: 0.54, y: 0.48 });

  useEffect(() => {
    if (isHovered) return;
    const timer = window.setInterval(() => {
      setActiveTab((prev) => {
        const idx = STAGE_TABS.findIndex((t) => t.id === prev);
        return STAGE_TABS[(idx + 1) % STAGE_TABS.length].id;
      });
    }, 5600);
    return () => window.clearInterval(timer);
  }, [isHovered]);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start end", "center center"],
  });
  const scrollRotateX = useTransform(scrollYProgress, [0, 1], [10, 0]);
  const scrollScale = useTransform(scrollYProgress, [0, 1], [0.95, 1]);

  const rawTiltX = useMotionValue(0);
  const rawTiltY = useMotionValue(0);
  const tiltX = useSpring(rawTiltX, { stiffness: 180, damping: 26 });
  const tiltY = useSpring(rawTiltY, { stiffness: 180, damping: 26 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    setCursorNorm({ x: nx, y: ny });

    rawTiltY.set((nx - 0.5) * 3.8);
    rawTiltX.set((0.5 - ny) * 3);

    if (activeTab === "wipe") {
      setWipePercent(Math.round(Math.max(12, Math.min(88, nx * 100))));
    }
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    rawTiltX.set(0);
    rawTiltY.set(0);
  };

  const currentTabMeta =
    STAGE_TABS.find((t) => t.id === activeTab) ?? STAGE_TABS[0];
  const distFromCenter = Math.hypot(cursorNorm.x - 0.5, cursorNorm.y - 0.5);
  const liveGazeScore = Math.round(Math.max(84, 97 - distFromCenter * 22));
  const yawDeg = ((cursorNorm.x - 0.5) * 12).toFixed(1);

  const showcaseDecks = PRESET_PPT_TEMPLATES.slice(0, 3);

  return (
    <section
      ref={containerRef}
      className="relative mx-auto max-w-[1120px] px-4 pb-20 [perspective:1500px]"
    >
      <motion.div
        onMouseEnter={() => setIsHovered(true)}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        style={{
          rotateX: scrollRotateX,
          scale: scrollScale,
        }}
        className="transform-gpu"
      >
        <motion.div
          style={{
            rotateX: tiltX,
            rotateY: tiltY,
          }}
          className="double-bezel transform-gpu"
        >
          <div className="relative overflow-hidden rounded-[24px] bg-white/78 dark:bg-[#17131a]/82 backdrop-blur-3xl shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_28px_70px_-20px_rgba(15,23,42,0.12)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_36px_90px_-24px_rgba(0,0,0,0.8)]">
            {/* Warm Champagne-Rose Ambient Horizon Wash */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-60 opacity-85"
              style={{
                background:
                  "radial-gradient(ellipse 70% 80% at 50% 0%, rgba(220,163,168,0.16), rgba(232,213,206,0.08) 48%, transparent 80%)",
              }}
            />

            {/* Minimal Apple Studio Window Top Bar */}
            <div className="relative z-20 flex flex-wrap items-center justify-between gap-3 border-b border-black/[0.05] dark:border-white/[0.07] px-6 py-4 sm:px-8">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-black/[0.1] dark:bg-white/[0.15]" />
                <span className="h-2.5 w-2.5 rounded-full bg-black/[0.1] dark:bg-white/[0.15]" />
                <span className="h-2.5 w-2.5 rounded-full bg-black/[0.1] dark:bg-white/[0.15]" />
              </div>

              <div className="inline-flex items-center gap-1 rounded-full bg-zinc-900/[0.045] dark:bg-white/[0.06] p-1 shadow-[inset_0_0_0_1px_var(--border-hairline)]">
                {STAGE_TABS.map((tab) => {
                  const Icon = tab.icon;
                  const active = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`relative flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                        active
                          ? "text-white dark:text-zinc-950"
                          : "text-fg-secondary hover:text-fg"
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="studio-showcase-pill"
                          transition={{
                            type: "spring",
                            stiffness: 420,
                            damping: 34,
                          }}
                          className="absolute inset-0 rounded-full bg-zinc-900 dark:bg-zinc-100"
                        />
                      )}
                      <Icon className="relative z-10 w-3.5 h-3.5" strokeWidth={1.75} />
                      <span className="relative z-10">{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              <Link
                href={currentTabMeta.href}
                className="inline-flex items-center gap-1 text-xs font-medium text-fg-secondary hover:text-fg transition-colors"
              >
                <span>打开{currentTabMeta.label}</span>
                <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.75} />
              </Link>
            </div>

            {/* Sculptural Interactive Stage Body */}
            <div className="relative z-20 flex min-h-[370px] sm:min-h-[400px] items-center justify-center px-6 py-10 sm:px-14">
              <AnimatePresence mode="wait">
                {activeTab === "ppt" && (
                  <motion.div
                    key="ppt"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.28 }}
                    className="relative flex h-64 w-full max-w-4xl items-center justify-center"
                  >
                    {showcaseDecks.map((deck, idx) => {
                      const offset = idx - 1;
                      const spread = (cursorNorm.x - 0.5) * 32;
                      return (
                        <Link
                          key={deck.id}
                          href="/ppt"
                          style={{ zIndex: idx === 1 ? 25 : 12 }}
                          className="absolute w-72 sm:w-88 block"
                        >
                          <motion.div
                            animate={{
                              x: offset * (185 + spread),
                              y: Math.abs(offset) * 14,
                              rotate: offset * (4.5 + (cursorNorm.x - 0.5) * 3.5),
                              scale: idx === 1 ? 1.05 : 0.92,
                            }}
                            transition={{
                              type: "spring",
                              stiffness: 210,
                              damping: 24,
                            }}
                            className="rounded-2xl overflow-hidden shadow-[0_28px_60px_-15px_rgba(0,0,0,0.55),0_0_0_1px_rgba(255,255,255,0.14)]"
                          >
                            <PptSlideCanvas
                              slide={deck.slides[0]}
                              themeId={deck.theme}
                              pageIndex={0}
                              totalPages={deck.slides.length}
                              compact
                            />
                          </motion.div>
                        </Link>
                      );
                    })}
                  </motion.div>
                )}

                {activeTab === "wipe" && (
                  <motion.div
                    key="wipe"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.28 }}
                    className="w-full max-w-3xl"
                  >
                    <div className="relative h-52 overflow-hidden rounded-3xl bg-zinc-900/[0.03] dark:bg-white/[0.035] shadow-[inset_0_0_0_1px_var(--border-hairline)] select-none">
                      <div className="absolute inset-0 flex flex-col justify-center px-8 sm:px-12">
                        <span className="font-mono text-[11px] tracking-wider uppercase text-emerald-600 dark:text-emerald-400">
                          STAR Refined
                        </span>
                        <p className="font-editorial mt-3 text-lg sm:text-2xl font-bold leading-relaxed tracking-tight text-fg">
                          基于 Yjs CRDT 构建增量同步层，
                          <span className="hero-gradient-accent">
                            20 人同屏延迟 &lt; 65ms
                          </span>
                          ，断连恢复零冲突。
                        </p>
                      </div>

                      <div
                        className="absolute inset-0 flex flex-col justify-center bg-[#eef1f7] dark:bg-[#111520] px-8 sm:px-12"
                        style={{
                          clipPath: `inset(0 ${100 - wipePercent}% 0 0)`,
                        }}
                      >
                        <span className="font-mono text-[11px] tracking-wider uppercase text-fg-muted">
                          Draft
                        </span>
                        <p className="mt-3 text-lg sm:text-2xl font-normal leading-relaxed tracking-tight text-fg-muted line-through decoration-rose-500/35">
                          负责前端编辑器页面开发，用 WebSocket
                          实现了多人同时打字和光标同步。
                        </p>
                      </div>

                      <div
                        className="pointer-events-none absolute top-0 bottom-0 w-px bg-emerald-500/80"
                        style={{ left: `${wipePercent}%` }}
                      >
                        <div className="absolute top-1/2 -left-3.5 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-full bg-white dark:bg-zinc-900 text-fg shadow-[0_4px_14px_rgba(0,0,0,0.25),0_0_0_1px_rgba(16,185,129,0.5)]">
                          <SlidersHorizontal
                            className="w-3.5 h-3.5 text-emerald-500"
                            strokeWidth={1.75}
                          />
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}

                {activeTab === "templates" && (
                  <motion.div
                    key="templates"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.28 }}
                    className="relative flex h-60 w-full max-w-3xl items-center justify-center"
                  >
                    {MINI_SHEETS.map((sheet, idx) => {
                      const offset = idx - 1;
                      const spread = (cursorNorm.x - 0.5) * 26;
                      return (
                        <motion.div
                          key={sheet.tag}
                          animate={{
                            x: offset * (155 + spread),
                            y: Math.abs(offset) * 10,
                            rotate: offset * (5 + (cursorNorm.x - 0.5) * 4),
                            scale: idx === 1 ? 1.03 : 0.95,
                          }}
                          transition={{
                            type: "spring",
                            stiffness: 220,
                            damping: 24,
                          }}
                          style={{ zIndex: idx === 1 ? 20 : 10 }}
                          className="absolute w-60 sm:w-64 rounded-2xl bg-white p-5 text-zinc-900 shadow-[0_24px_50px_-14px_rgba(0,0,0,0.38),0_0_0_1px_rgba(15,23,42,0.06)]"
                        >
                          <div className="flex items-center justify-between border-b border-zinc-200 pb-2.5">
                            <span className="text-[10px] font-semibold tracking-wide text-emerald-700">
                              {sheet.tag}
                            </span>
                            <span className="font-mono text-xs font-semibold text-zinc-900">
                              A4 · {sheet.score}
                            </span>
                          </div>
                          <div className="mt-2.5 text-xs font-bold text-zinc-950">
                            {sheet.name}
                          </div>
                          <div className="mt-2 text-[11px] font-semibold text-zinc-800">
                            {sheet.line1}
                          </div>
                          <div className="mt-1 text-[10.5px] leading-relaxed text-zinc-500">
                            {sheet.line2}
                          </div>
                        </motion.div>
                      );
                    })}
                  </motion.div>
                )}

                {activeTab === "gaze" && (
                  <motion.div
                    key="gaze"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.28 }}
                    className="flex w-full max-w-2xl flex-col sm:flex-row items-center justify-between gap-10"
                  >
                    <div className="relative flex h-44 w-44 shrink-0 items-center justify-center">
                      <div className="absolute inset-0 rounded-full border border-black/[0.08] dark:border-white/[0.12]" />
                      <div className="absolute inset-5 rounded-full border border-dashed border-sky-500/35" />
                      <div className="absolute inset-11 rounded-full border border-emerald-500/25" />
                      <motion.div
                        animate={{
                          x: (cursorNorm.x - 0.5) * 46,
                          y: (cursorNorm.y - 0.5) * 46,
                        }}
                        transition={{
                          type: "spring",
                          stiffness: 220,
                          damping: 22,
                        }}
                        className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/14 shadow-[inset_0_0_0_1px_rgba(16,185,129,0.45)] backdrop-blur-md"
                      >
                        <div className="h-2.5 w-2.5 rounded-full bg-emerald-500 dark:bg-emerald-400" />
                      </motion.div>
                    </div>

                    <div className="flex items-center gap-10">
                      <div>
                        <div className="font-mono tabular-nums text-5xl font-semibold tracking-tight hero-gradient-primary">
                          {liveGazeScore}%
                        </div>
                        <div className="mt-1.5 text-xs text-fg-secondary">
                          镜头专注度
                        </div>
                      </div>
                      <div className="h-10 w-px bg-black/[0.08] dark:bg-white/[0.1]" />
                      <div>
                        <div className="font-mono tabular-nums text-5xl font-semibold tracking-tight hero-gradient-accent">
                          {Number(yawDeg) >= 0 ? `+${yawDeg}` : yawDeg}°
                        </div>
                        <div className="mt-1.5 text-xs text-fg-secondary">
                          视线偏角
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </section>
  );
}
