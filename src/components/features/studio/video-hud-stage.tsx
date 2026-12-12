"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Camera,
  CameraOff,
  ChevronLeft,
  ChevronRight,
  Timer,
  ShieldCheck,
  AlertTriangle,
  Mic,
  MicOff,
  Play,
  Square,
} from "lucide-react";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { PptSlideCanvas } from "@/components/features/ppt/ppt-slide-canvas";
import { useFlowStage } from "@/lib/flowstage-store";
import {
  EdgeVisionTracker,
  type EdgeVisionTelemetry,
  type FaceMeshPoint2D,
} from "@/lib/algorithms/edge-vision-tracker";

interface VideoHudStageProps {
  stageMode: "interview" | "defense";
  eyeContact: number;
  gazeOffsetDeg: number;
  audioLevel: number;
  elapsedSec: number;
  isSimulatingStall: boolean;
  isPracticing: boolean;
  isAutoDemo: boolean;
  liveTranscript: string;
  onStartVoicePractice: () => void;
  onStartAutoDemo: () => void;
  onStopPractice: () => void;
  onRealVisionUpdate?: (telemetry: EdgeVisionTelemetry | null) => void;
  initialCameraOn?: boolean;
  compact?: boolean;
  pipMode?: boolean;
}

const FACE_MESH_POINTS = [
  { cx: 200, cy: 84 },
  { cx: 162, cy: 96 },
  { cx: 238, cy: 96 },
  { cx: 146, cy: 138 },
  { cx: 254, cy: 138 },
  { cx: 174, cy: 132 },
  { cx: 226, cy: 132 },
  { cx: 200, cy: 158 },
  { cx: 184, cy: 170 },
  { cx: 216, cy: 170 },
  { cx: 176, cy: 196 },
  { cx: 200, cy: 200 },
  { cx: 224, cy: 196 },
  { cx: 164, cy: 218 },
  { cx: 236, cy: 218 },
  { cx: 200, cy: 236 },
];

const FACE_MESH_EDGES: [number, number][] = [
  [0, 1],
  [0, 2],
  [1, 3],
  [2, 4],
  [1, 5],
  [2, 6],
  [5, 6],
  [5, 7],
  [6, 7],
  [3, 5],
  [4, 6],
  [7, 8],
  [7, 9],
  [8, 9],
  [8, 10],
  [9, 12],
  [10, 11],
  [11, 12],
  [3, 13],
  [4, 14],
  [13, 15],
  [14, 15],
  [10, 13],
  [12, 14],
  [11, 15],
];

const BAR_WEIGHTS = [0.42, 0.72, 0.95, 0.68, 1, 0.82, 0.54, 0.88, 0.62, 0.45];

export function VideoHudStage({
  stageMode,
  eyeContact,
  gazeOffsetDeg,
  audioLevel,
  elapsedSec,
  isSimulatingStall,
  isPracticing,
  isAutoDemo,
  liveTranscript,
  onStartVoicePractice,
  onStartAutoDemo,
  onStopPractice,
  onRealVisionUpdate,
  initialCameraOn = false,
  compact = false,
  pipMode = false,
}: VideoHudStageProps) {
  const { pptDeck } = useFlowStage();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const visionTrackerRef = useRef<EdgeVisionTracker | null>(null);
  const visionRafRef = useRef<number | null>(null);
  const [useRealCamera, setUseRealCamera] = useState(initialCameraOn);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [showHud, setShowHud] = useState(true);
  const [liveLandmarks, setLiveLandmarks] = useState<FaceMeshPoint2D[]>([]);

  const [slideIndex, setSlideIndex] = useState(0);
  const safeSlideIdx = Math.min(
    slideIndex,
    Math.max(0, pptDeck.slides.length - 1)
  );
  const currentSlide = pptDeck.slides[safeSlideIdx];
  const [slideRemaining, setSlideRemaining] = useState(
    currentSlide?.budgetSeconds ?? 45
  );

  useEffect(() => {
    if (currentSlide) {
      setSlideRemaining(currentSlide.budgetSeconds);
    }
  }, [currentSlide]);

  useEffect(() => {
    if (stageMode !== "defense" || !isPracticing) return;
    const timer = window.setInterval(() => {
      setSlideRemaining((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [stageMode, slideIndex, isPracticing]);

  useEffect(() => {
    let active = true;

    async function startCamera() {
      setCameraError(null);
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError("浏览器不支持摄像头，已保持模拟流");
        setUseRealCamera(false);
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: "user",
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });
        if (!active) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch {
        setCameraError("未检测到摄像头权限，已回退模拟流");
        setUseRealCamera(false);
      }
    }

    if (useRealCamera) {
      startCamera();
    } else if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }

    return () => {
      active = false;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    };
  }, [useRealCamera]);

  // Run 100% offline client-side MediaPipe FaceLandmarker when real camera is active
  useEffect(() => {
    if (!useRealCamera) {
      setLiveLandmarks([]);
      onRealVisionUpdate?.(null);
      return;
    }

    let cancelled = false;
    let lastTick = 0;

    async function bootVision() {
      if (!visionTrackerRef.current) {
        visionTrackerRef.current = new EdgeVisionTracker();
      }
      const ready = await visionTrackerRef.current.init();
      if (!ready || cancelled) return;

      const loop = (ts: number) => {
        if (cancelled) return;
        if (ts - lastTick >= 85 && videoRef.current) {
          lastTick = ts;
          const telemetry = visionTrackerRef.current?.detect(videoRef.current);
          if (telemetry) {
            setLiveLandmarks(telemetry.landmarks2D);
            onRealVisionUpdate?.(telemetry);
          }
        }
        visionRafRef.current = requestAnimationFrame(loop);
      };
      visionRafRef.current = requestAnimationFrame(loop);
    }

    void bootVision();

    return () => {
      cancelled = true;
      if (visionRafRef.current) {
        cancelAnimationFrame(visionRafRef.current);
        visionRafRef.current = null;
      }
      setLiveLandmarks([]);
      onRealVisionUpdate?.(null);
    };
  }, [useRealCamera, onRealVisionUpdate]);

  const gazeShiftX = Math.max(-24, Math.min(24, gazeOffsetDeg * 2.2));
  const gazeIsSteady = Math.abs(gazeOffsetDeg) < 6;
  const elapsedLabel = `${String(Math.floor(elapsedSec / 60)).padStart(2, "0")}:${String(elapsedSec % 60).padStart(2, "0")}`;

  if (pipMode) {
    return (
      <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-zinc-950 border border-white/20 shadow-[0_14px_40px_rgba(0,0,0,0.65)]">
        {useRealCamera ? (
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="h-full w-full object-cover scale-x-[-1]"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center bg-[#120e17]">
            <div
              className="absolute inset-0"
              style={{
                background:
                  "radial-gradient(circle at 50% 42%, rgba(232,213,206,0.16), rgba(10,8,14,0.96) 72%)",
              }}
            />
            <span className="relative text-[10px] text-fg-secondary">
              演播画中画待机
            </span>
          </div>
        )}
        <div className="absolute inset-x-2 top-2 flex items-center justify-between gap-1">
          <span className="inline-flex items-center gap-1 rounded-full bg-black/65 px-2 py-0.5 font-mono text-[9.5px] text-[#e8d5ce] backdrop-blur-md">
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                isPracticing ? "bg-emerald-400 animate-pulse" : "bg-white/50"
              }`}
            />
            <span>GAZE {eyeContact > 0 ? `${eyeContact}%` : "未测"}</span>
          </span>
          <button
            type="button"
            onClick={() => setUseRealCamera((v) => !v)}
            className="grid h-6 w-6 place-items-center rounded-full bg-black/65 text-white hover:bg-white/20 backdrop-blur-md cursor-pointer"
            title={useRealCamera ? "关闭画中画镜头" : "开启画中画镜头"}
          >
            {useRealCamera ? (
              <CameraOff className="w-3 h-3 text-[#d4969e]" />
            ) : (
              <Camera className="w-3 h-3 text-[#e8d5ce]" />
            )}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={compact ? "space-y-3" : "space-y-5"}>
      <div className={compact ? "" : "double-bezel"}>
        <Card
          className={`overflow-hidden ${
            compact
              ? "rounded-2xl border border-white/[0.1]"
              : "rounded-[24px]"
          }`}
        >
          <div
            className={`relative w-full overflow-hidden bg-zinc-950 ${
              compact ? "aspect-[16/9.6]" : "aspect-video"
            }`}
          >
            {/* Top Floating Glass Controls */}
            <div className="absolute inset-x-4 top-4 z-30 flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2 rounded-full bg-black/55 px-3.5 py-1.5 text-xs font-medium text-white backdrop-blur-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.16)]">
                <span
                  className={`h-2 w-2 rounded-full ${
                    isPracticing
                      ? "bg-[#e8d5ce] animate-ping"
                      : "bg-white/60"
                  }`}
                />
                <span>
                  {isPracticing
                    ? isAutoDemo
                      ? `全流程自动演示中 · ${elapsedLabel}`
                      : `麦克风实时收音中 · ${elapsedLabel}`
                    : useRealCamera
                    ? "摄像头预览就绪"
                    : "模拟演练舞台就绪"}
                </span>
              </div>

              <div className="flex items-center gap-2 rounded-full bg-black/55 px-3 py-1 backdrop-blur-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.16)]">
                <Switch
                  checked={showHud}
                  onCheckedChange={setShowHud}
                  label="HUD"
                  className="[&_span]:text-white/90"
                />
                <span className="h-3.5 w-px bg-white/15" />
                <button
                  type="button"
                  onClick={() => setUseRealCamera((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium text-white hover:bg-white/10 transition-colors cursor-pointer"
                >
                  {useRealCamera ? (
                    <>
                      <CameraOff className="w-3.5 h-3.5 text-[#d4969e]" strokeWidth={1.75} />
                      <span>关闭镜头</span>
                    </>
                  ) : (
                    <>
                      <Camera className="w-3.5 h-3.5 text-[#e8d5ce]" strokeWidth={1.75} />
                      <span>开启镜头</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {cameraError && (
              <div className="absolute left-1/2 top-16 z-30 -translate-x-1/2 flex items-center gap-2 rounded-full bg-[#d4969e]/25 px-4 py-1.5 text-xs text-[#f7d8dc] backdrop-blur-xl">
                <AlertTriangle className="w-4 h-4 text-[#d4969e] shrink-0" strokeWidth={1.75} />
                <span>{cameraError}</span>
              </div>
            )}

            {useRealCamera ? (
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="h-full w-full object-cover scale-x-[-1]"
              />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center bg-[#110d13]">
                <video
                  autoPlay
                  muted
                  loop
                  playsInline
                  className="h-full w-full object-cover opacity-55"
                >
                  <source src="/media/bg-flow.mp4" type="video/mp4" />
                </video>
                <div className="absolute inset-0 bg-radial from-transparent via-[#110d13]/40 to-[#09070a]/88" />
              </div>
            )}

            {showHud && (
              <div className="pointer-events-none absolute inset-0 z-20">
                <div className="absolute left-6 top-16 h-6 w-6 border-l-[1.5px] border-t-[1.5px] border-[#e8d5ce]/55 rounded-tl-md" />
                <div className="absolute right-6 top-16 h-6 w-6 border-r-[1.5px] border-t-[1.5px] border-[#e8d5ce]/55 rounded-tr-md" />
                <div className="absolute left-6 bottom-16 h-6 w-6 border-l-[1.5px] border-b-[1.5px] border-[#e8d5ce]/55 rounded-bl-md" />
                <div className="absolute right-6 bottom-16 h-6 w-6 border-r-[1.5px] border-b-[1.5px] border-[#e8d5ce]/55 rounded-br-md" />

                {useRealCamera && liveLandmarks.length === 16 ? (
                  <svg
                    viewBox="0 0 160 90"
                    preserveAspectRatio="none"
                    className="absolute inset-0 h-full w-full"
                    aria-hidden="true"
                  >
                    {FACE_MESH_EDGES.map(([a, b], i) => (
                      <line
                        key={i}
                        x1={liveLandmarks[a].x * 160}
                        y1={liveLandmarks[a].y * 90}
                        x2={liveLandmarks[b].x * 160}
                        y2={liveLandmarks[b].y * 90}
                        stroke={
                          isSimulatingStall || !gazeIsSteady
                            ? "rgba(212, 150, 158, 0.78)"
                            : "rgba(232, 213, 206, 0.62)"
                        }
                        strokeWidth="1.25"
                        vectorEffect="non-scaling-stroke"
                      />
                    ))}
                    {liveLandmarks.map((pt, i) => (
                      <circle
                        key={i}
                        cx={pt.x * 160}
                        cy={pt.y * 90}
                        r={i === 5 || i === 6 ? 1.2 : 0.78}
                        fill={
                          i === 5 || i === 6
                            ? "#ffffff"
                            : isSimulatingStall || !gazeIsSteady
                            ? "#f0b4a8"
                            : "#e8d5ce"
                        }
                      />
                    ))}
                  </svg>
                ) : (
                  <svg
                    viewBox="0 0 400 300"
                    className="absolute inset-0 h-full w-full"
                    aria-hidden="true"
                  >
                    <motion.g
                      animate={{
                        x: gazeShiftX * 0.35,
                        y: isSimulatingStall ? 4 : 0,
                      }}
                      transition={{ type: "spring", stiffness: 120, damping: 18 }}
                    >
                      {FACE_MESH_EDGES.map(([a, b], i) => (
                        <line
                          key={i}
                          x1={FACE_MESH_POINTS[a].cx}
                          y1={FACE_MESH_POINTS[a].cy}
                          x2={FACE_MESH_POINTS[b].cx}
                          y2={FACE_MESH_POINTS[b].cy}
                          stroke={
                            isSimulatingStall
                              ? "rgba(212, 150, 158, 0.55)"
                              : "rgba(232, 213, 206, 0.34)"
                          }
                          strokeWidth="0.9"
                        />
                      ))}
                      {FACE_MESH_POINTS.map((pt, i) => (
                        <circle
                          key={i}
                          cx={pt.cx}
                          cy={pt.cy}
                          r={i === 5 || i === 6 ? 2.6 : 1.6}
                          fill={
                            i === 5 || i === 6
                              ? "#ffffff"
                              : isSimulatingStall
                              ? "#d4969e"
                              : "#e8d5ce"
                          }
                        />
                      ))}
                    </motion.g>
                  </svg>
                )}

                <div className="absolute top-16 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1">
                  <div className="relative h-1.5 w-36 rounded-full bg-white/15 backdrop-blur-md overflow-hidden">
                    <div className="absolute left-1/2 top-0 bottom-0 w-10 -translate-x-1/2 bg-white/25" />
                    <motion.div
                      animate={{ x: gazeShiftX }}
                      transition={{
                        type: "spring",
                        stiffness: 160,
                        damping: 20,
                      }}
                      className={`absolute left-1/2 top-0 bottom-0 w-4 -ml-2 rounded-full ${
                        gazeIsSteady ? "bg-white" : "bg-[#d4969e]"
                      }`}
                    />
                  </div>
                  <span className="font-mono text-[10px] tabular-nums text-white/75">
                    GAZE {eyeContact > 0 ? `${eyeContact}%` : "未测"}
                  </span>
                </div>
              </div>
            )}

            {/* Guided Launchpad Overlay when Idle */}
            <AnimatePresence>
              {!isPracticing && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  className="absolute inset-0 z-30 flex items-center justify-center bg-black/35 backdrop-blur-[3px] p-4"
                >
                  <div className="max-w-md w-full rounded-3xl bg-zinc-950/82 p-6 text-center text-white backdrop-blur-2xl shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_24px_60px_rgba(0,0,0,0.6)] space-y-4">
                    <div className="text-base sm:text-lg font-semibold tracking-tight">
                      准备好开始回答右侧追问了吗？
                    </div>
                    <p className="text-xs text-zinc-300 leading-relaxed">
                      开启麦克风将实时采集声波频谱与语音字幕，结束后自动生成本场专属复盘报告。
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                      <button
                        type="button"
                        onClick={onStartVoicePractice}
                        className="inline-flex h-10 items-center gap-2 rounded-full bg-white px-5 text-xs font-semibold text-black hover:scale-[1.02] transition-all cursor-pointer shadow-[0_0_22px_rgba(255,255,255,0.28)]"
                      >
                        <Mic className="w-4 h-4" strokeWidth={1.75} />
                        <span>开启麦克风作答</span>
                      </button>
                      <button
                        type="button"
                        onClick={onStartAutoDemo}
                        className="inline-flex h-10 items-center gap-2 rounded-full bg-white/12 px-5 text-xs font-medium text-white hover:bg-white/20 transition-all cursor-pointer shadow-[inset_0_0_0_1px_rgba(255,255,255,0.18)]"
                      >
                        <Play className="w-4 h-4 text-[#e8d5ce]" strokeWidth={1.75} />
                        <span>一键自动演示</span>
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Live Subtitles + Real Web Audio Spectrum Meter */}
            {isPracticing && (
              <div className="absolute inset-x-5 bottom-12 z-30 flex items-center justify-between gap-3 rounded-2xl bg-black/70 px-4 py-3 text-xs text-white backdrop-blur-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex items-end gap-0.5 h-5 shrink-0" aria-label="实时麦克风音量">
                    {BAR_WEIGHTS.map((w, i) => {
                      const heightPct = Math.max(
                        18,
                        Math.min(100, Math.round(audioLevel * w + 12))
                      );
                      return (
                        <span
                          key={i}
                          style={{ height: `${heightPct}%` }}
                          className="w-[3px] rounded-full bg-[#e8d5ce] transition-all duration-75"
                        />
                      );
                    })}
                  </div>
                  <span className="truncate text-zinc-100">
                    {liveTranscript || "请对着麦克风开口作答，声波与字幕将实时响应..."}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onStopPractice}
                  className="inline-flex items-center gap-1 rounded-full bg-[#d4969e]/25 px-3 py-1 text-[11px] font-medium text-[#f7d8dc] hover:bg-[#d4969e]/40 shrink-0 cursor-pointer"
                >
                  <Square className="w-3 h-3" strokeWidth={2} />
                  <span>暂停收音</span>
                </button>
              </div>
            )}

            <div className="absolute inset-x-0 bottom-0 z-20 flex items-center justify-between bg-gradient-to-t from-black/85 to-transparent px-5 py-2.5 text-[11px] text-white/75">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#e8d5ce]" strokeWidth={1.75} />
                <span>端侧本地算力 · 0 视频帧上传</span>
              </span>
              <span className="inline-flex items-center gap-2 font-mono tabular-nums">
                {isPracticing ? (
                  <span className="text-[#e8d5ce]">REC LIVE</span>
                ) : (
                  <MicOff className="w-3.5 h-3.5 text-zinc-400" strokeWidth={1.75} />
                )}
                <span>59.8 FPS</span>
              </span>
            </div>
          </div>
        </Card>
      </div>

      {stageMode === "defense" && currentSlide && (
        <div className="double-bezel">
          <Card className="p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Badge variant="sky" className="font-mono">
                  0{safeSlideIdx + 1} / 0{pptDeck.slides.length}
                </Badge>
                <h3 className="text-sm font-semibold text-fg">
                  {currentSlide.title}
                </h3>
              </div>

              <div className="flex items-center gap-2">
                <Link href="/ppt">
                  <Button size="sm" variant="ghost">
                    去 PPT 工坊修改
                  </Button>
                </Link>
                <div
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 font-mono tabular-nums text-xs font-semibold ${
                    slideRemaining <= 10
                      ? "bg-[#d4969e]/20 text-[#f7d8dc]"
                      : "bg-white/[0.08] text-[#e8d5ce]"
                  }`}
                >
                  <Timer className="w-3.5 h-3.5" strokeWidth={1.75} />
                  <span>00:{String(slideRemaining).padStart(2, "0")}</span>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={safeSlideIdx === 0}
                  onClick={() => setSlideIndex((i) => Math.max(0, i - 1))}
                >
                  <ChevronLeft className="w-4 h-4" strokeWidth={1.75} />
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={safeSlideIdx === pptDeck.slides.length - 1}
                  onClick={() =>
                    setSlideIndex((i) =>
                      Math.min(pptDeck.slides.length - 1, i + 1)
                    )
                  }
                >
                  <ChevronRight className="w-4 h-4" strokeWidth={1.75} />
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
              <div className="md:col-span-5">
                <PptSlideCanvas
                  slide={currentSlide}
                  themeId={pptDeck.theme}
                  pageIndex={safeSlideIdx}
                  totalPages={pptDeck.slides.length}
                  compact
                />
              </div>
              <ul className="md:col-span-7 space-y-2 text-xs text-fg-secondary">
                {currentSlide.bullets.map((pt, i) => (
                  <li
                    key={i}
                    className="rounded-2xl bg-white/[0.035] p-3 leading-relaxed"
                  >
                    {pt}
                  </li>
                ))}
              </ul>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
