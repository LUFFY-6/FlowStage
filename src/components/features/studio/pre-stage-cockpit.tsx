"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  Camera,
  CameraOff,
  Mic,
  MicOff,
  ShieldCheck,
  Upload,
  Sparkles,
  Loader2,
  Volume2,
  VolumeX,
  Play,
  FileText,
  Presentation,
  ScrollText,
  Clock,
  CheckCircle2,
  Target,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { PptSlideCanvas } from "@/components/features/ppt/ppt-slide-canvas";
import type { NeuralVoiceId } from "@/app/api/tts/route";
import type { StudioQuestion } from "@/data/mocks/studio-mock";
import type { PortfolioWork, WorkCategory } from "@/types/portfolio";
import { WORK_CATEGORY_META } from "@/types/portfolio";
import type { PptDeckTemplate } from "@/data/mocks/ppt-mock";
import type { TrackStageProfile } from "@/data/track-stage-presets";
import {
  EdgeVisionTracker,
  FACE_HUD_EDGES,
  type EdgeVisionTelemetry,
} from "@/lib/algorithms/edge-vision-tracker";

export type InterviewerStyle = "gentle" | "strict" | "judge";

export interface StagePreset {
  id: string;
  label: string;
  sub: string;
  durationSec: number;
  recommendedStyle: InterviewerStyle;
  questionCount?: number;
}

export const STAGE_PRESETS: StagePreset[] = [
  {
    id: "quick-3m",
    label: "3 分钟快答",
    sub: "自我介绍 + 2 轮快问",
    durationSec: 180,
    recommendedStyle: "gentle",
  },
  {
    id: "defense-5m",
    label: "5 分钟竞赛答辩",
    sub: "控时汇报 + 评委追问",
    durationSec: 300,
    recommendedStyle: "judge",
  },
  {
    id: "interview-15m",
    label: "15 分钟大厂一面",
    sub: "STAR 深挖 + 场景题",
    durationSec: 900,
    recommendedStyle: "strict",
  },
  {
    id: "pressure-8m",
    label: "高压深挖面",
    sub: "极限漏洞追问压测",
    durationSec: 480,
    recommendedStyle: "strict",
  },
];

interface PreStageCockpitProps {
  works: PortfolioWork[];
  activeWork: PortfolioWork | undefined;
  onSelectWork: (id: string) => void;
  stageMode: "interview" | "defense" | "script";
  pptDeck: PptDeckTemplate;
  resumeTargetRole: string;
  activeTargetCompany?: string;
  activeTargetTitle?: string;
  jdMatchScore: number;
  selectedPresetId: string;
  onSelectPreset: (preset: StagePreset) => void;
  interviewerStyle: InterviewerStyle;
  onSelectStyle: (style: InterviewerStyle) => void;
  styleOptions: { id: InterviewerStyle; label: string; desc: string }[];
  trackProfile: TrackStageProfile;
  rolePackLabel?: string;
  ttsEnabled: boolean;
  onToggleTts: () => void;
  selectedVoice: NeuralVoiceId;
  neuralVoices: { id: NeuralVoiceId; label: string; gender: string }[];
  onSelectVoiceAndPreview: (voiceId: NeuralVoiceId, label: string) => void;
  isSpeaking: boolean;
  questions: StudioQuestion[];
  hasCustomQuestions: boolean;
  isGeneratingDeepPack: boolean;
  onGenerateDeepPack: () => void;
  uploadingFile: boolean;
  onUploadFiles: (files: FileList | null) => void;
  onEnterLiveStage: (carryCameraOn?: boolean) => void;
}

const MIC_BAR_WEIGHTS = [
  0.32, 0.55, 0.84, 0.96, 0.7, 0.92, 0.62, 0.88, 0.5, 0.78, 0.44, 0.64,
];

function getWorkIcon(cat: WorkCategory) {
  if (cat === "ppt") return Presentation;
  if (cat === "script") return ScrollText;
  return FileText;
}

export function PreStageCockpit({
  works,
  activeWork,
  onSelectWork,
  stageMode,
  pptDeck,
  resumeTargetRole,
  activeTargetCompany,
  activeTargetTitle,
  jdMatchScore,
  selectedPresetId,
  onSelectPreset,
  interviewerStyle,
  onSelectStyle,
  styleOptions,
  trackProfile,
  rolePackLabel,
  ttsEnabled,
  onToggleTts,
  selectedVoice,
  neuralVoices,
  onSelectVoiceAndPreview,
  isSpeaking,
  questions,
  hasCustomQuestions,
  isGeneratingDeepPack,
  onGenerateDeepPack,
  uploadingFile,
  onUploadFiles,
  onEnterLiveStage,
}: PreStageCockpitProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const camStreamRef = useRef<MediaStream | null>(null);

  const micStreamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const visionTrackerRef = useRef<EdgeVisionTracker | null>(null);
  const visionRafRef = useRef<number | null>(null);

  const [camActive, setCamActive] = useState(false);
  const [camNote, setCamNote] = useState<string | null>(null);
  const [micActive, setMicActive] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [visionStatus, setVisionStatus] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const [visionTelemetry, setVisionTelemetry] = useState<EdgeVisionTelemetry | null>(null);

  const stopCamera = () => {
    if (camStreamRef.current) {
      camStreamRef.current.getTracks().forEach((t) => t.stop());
      camStreamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCamActive(false);
  };

  const toggleCamera = async () => {
    if (camActive) {
      stopCamera();
      return;
    }
    setCamNote(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCamNote("当前浏览器不支持摄像头，登台后将使用本地演播室模拟取景");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      camStreamRef.current = stream;
      setCamActive(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play().catch(() => {});
        }
      });
    } catch {
      setCamNote("未获取到摄像头权限，可继续以纯语音 / 演播室模式登台");
      setCamActive(false);
    }
  };

  const stopMicCheck = () => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((t) => t.stop());
      micStreamRef.current = null;
    }
    setMicActive(false);
    setMicLevel(0);
  };

  const toggleMicCheck = async () => {
    if (micActive) {
      stopMicCheck();
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: false,
      });
      micStreamRef.current = stream;
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 128;
      source.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);
      setMicActive(true);

      const loop = () => {
        analyser.getByteFrequencyData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) sum += data[i];
        const avg = sum / data.length;
        setMicLevel(Math.min(100, Math.round(avg * 2.1)));
        rafRef.current = requestAnimationFrame(loop);
      };
      loop();
    } catch {
      setCamNote("未获取到麦克风权限，仍支持手动输入或自动演示模式");
    }
  };

  // Run 100% offline local MediaPipe FaceLandmarker immediately during Pre-stage camera self-check!
  useEffect(() => {
    if (!camActive) {
      setVisionStatus("idle");
      setVisionTelemetry(null);
      return;
    }

    let cancelled = false;
    let lastTick = 0;

    async function startPreStageVision() {
      setVisionStatus("loading");
      if (!visionTrackerRef.current) {
        visionTrackerRef.current = new EdgeVisionTracker();
      }
      const ok = await visionTrackerRef.current.init();
      if (cancelled) return;
      if (!ok) {
        setVisionStatus("error");
        return;
      }
      setVisionStatus("ready");

      const loop = (ts: number) => {
        if (cancelled) return;
        if (ts - lastTick >= 70 && videoRef.current) {
          lastTick = ts;
          const res = visionTrackerRef.current?.detect(videoRef.current);
          if (res) setVisionTelemetry(res);
        }
        visionRafRef.current = requestAnimationFrame(loop);
      };
      visionRafRef.current = requestAnimationFrame(loop);
    }

    void startPreStageVision();

    return () => {
      cancelled = true;
      if (visionRafRef.current) {
        cancelAnimationFrame(visionRafRef.current);
        visionRafRef.current = null;
      }
    };
  }, [camActive]);

  // Release hardware cleanly when leaving Pre-stage Cockpit (before entering Live Stage)
  useEffect(() => {
    return () => {
      if (visionRafRef.current) cancelAnimationFrame(visionRafRef.current);
      if (camStreamRef.current) {
        camStreamRef.current.getTracks().forEach((t) => t.stop());
      }
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (audioCtxRef.current) audioCtxRef.current.close().catch(() => {});
      if (micStreamRef.current) {
        micStreamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const handleLaunch = () => {
    const keepCamOn = camActive;
    stopCamera();
    stopMicCheck();
    onEnterLiveStage(keepCamOn);
  };

  const trackPresets =
    trackProfile.presets.length > 0 ? trackProfile.presets : STAGE_PRESETS;
  const activePreset =
    trackPresets.find((p) => p.id === selectedPresetId) ?? trackPresets[0];

  const isWorkshopPpt = activeWork?.id === "work-live-ppt";
  const previewSlide = isWorkshopPpt
    ? pptDeck.slides[0]
    : activeWork?.slides?.[0];

  return (
    <motion.div
      key="setup"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.25 }}
      className="mx-auto max-w-[1520px] space-y-5"
    >
      {/* Clean Minimal Studio Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="inline-flex flex-wrap items-center gap-2 text-xs text-fg-muted">
            <span className="h-1.5 w-1.5 rounded-full bg-[#e8d5ce]" />
            <span className="rounded-full bg-[#e8d5ce]/12 border border-[#e8d5ce]/30 px-2.5 py-0.5 text-[11px] text-[#f3e4de] font-medium">
              {trackProfile.badge}
            </span>
            <span>
              {trackProfile.showJdMetric && activeTargetCompany && activeTargetTitle
                ? `${trackProfile.headerSubtitle} · 对齐「${activeTargetCompany} · ${activeTargetTitle}」`
                : stageMode === "defense"
                ? `${trackProfile.headerSubtitle} · 《${pptDeck.name}》`
                : trackProfile.showJdMetric
                ? `${trackProfile.headerSubtitle} · 对齐「${resumeTargetRole}」`
                : trackProfile.headerSubtitle}
            </span>
          </div>
          <h1 className="mt-1.5 font-sans text-3xl sm:text-[34px] font-bold tracking-tight text-white">
            演练舞台
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.docx,.pptx,.md,.txt,.png,.jpg,.jpeg,.webp"
            onChange={(e) => onUploadFiles(e.target.files)}
            className="hidden"
          />
          {!trackProfile.useQuestionBookPreview && (
            <Button
              variant="outline"
              size="sm"
              disabled={uploadingFile}
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="w-3.5 h-3.5 text-[#e8d5ce]" />
              <span>
                {uploadingFile ? "原版载入中..." : "上传本地课件 / 简历 / 讲稿"}
              </span>
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            disabled={isGeneratingDeepPack}
            onClick={onGenerateDeepPack}
          >
            {isGeneratingDeepPack ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#e8d5ce]" />
            ) : (
              <Sparkles className="w-3.5 h-3.5 text-[#e8d5ce]" />
            )}
            <span>
              {isGeneratingDeepPack
                ? "AI 正在定制全套题库..."
                : hasCustomQuestions
                ? `已定制 AI 题库 (${questions.length} 题) · 重生`
                : trackProfile.deepPackButtonLabel}
            </span>
          </Button>
        </div>
      </div>

      {/* Main 12-Col Broadcast Pre-Flight Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        {/* LEFT 7 COLS: Independent Scroll Camera/Mic Self-Check Monitor + Work Visual Preview */}
        <div className="xl:col-span-7 flex flex-col gap-5 xl:h-[calc(100vh-165px)] xl:overflow-y-auto xl:pr-1.5 overscroll-contain">
          {/* 16:9 Studio Mirror Monitor */}
          <Card className="relative overflow-hidden rounded-3xl bg-[#100e14] border border-white/[0.1] p-4 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 px-1">
              <div className="flex items-center gap-2 text-xs font-medium text-white">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                <span>开播前镜面自检监视器</span>
                <span className="text-fg-muted font-normal">
                  · 预检镜头构图与麦克风拾音
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void toggleCamera()}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-medium border transition-colors cursor-pointer ${
                    camActive
                      ? "bg-white text-black border-white"
                      : "bg-white/[0.06] text-white border-white/12 hover:bg-white/[0.12]"
                  }`}
                >
                  {camActive ? (
                    <CameraOff className="w-3 h-3" />
                  ) : (
                    <Camera className="w-3 h-3 text-[#e8d5ce]" />
                  )}
                  <span>{camActive ? "关闭镜面预览" : "开启摄像头自检"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => void toggleMicCheck()}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-medium border transition-colors cursor-pointer ${
                    micActive
                      ? "bg-emerald-400/20 text-emerald-200 border-emerald-400/40"
                      : "bg-white/[0.06] text-white border-white/12 hover:bg-white/[0.12]"
                  }`}
                >
                  {micActive ? (
                    <MicOff className="w-3 h-3" />
                  ) : (
                    <Mic className="w-3 h-3 text-[#e8d5ce]" />
                  )}
                  <span>{micActive ? "停止测麦" : "测试麦克风"}</span>
                </button>
              </div>
            </div>

            {/* 16:9 Viewfinder Viewport */}
            <div className="relative aspect-[16/9] w-full overflow-hidden rounded-2xl bg-[#070609] border border-white/[0.08]">
              {camActive ? (
                <>
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="h-full w-full object-cover scale-x-[-1]"
                  />

                  {/* Real-time Offline 478-Point Face Mesh & Gaze Telemetry HUD */}
                  <div className="pointer-events-none absolute inset-0 z-10">
                    {/* Top-left Live Gaze & Head Pose Pill */}
                    <div className="absolute left-3 top-3 flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-black/68 backdrop-blur-md border border-white/15 px-3 py-1 font-mono text-[11px] text-white">
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            visionTelemetry?.faceDetected
                              ? "bg-emerald-400 animate-pulse"
                              : visionStatus === "loading"
                              ? "bg-amber-300 animate-pulse"
                              : "bg-white/40"
                          }`}
                        />
                        <span>
                          {visionStatus === "loading"
                            ? "本地视觉引擎初始化中..."
                            : visionTelemetry?.faceDetected
                            ? `视线专注 ${visionTelemetry.eyeContact}% · 偏航 ${
                                visionTelemetry.yawDeg >= 0
                                  ? `+${visionTelemetry.yawDeg}`
                                  : visionTelemetry.yawDeg
                              }°`
                            : "请正对镜头调整构图"}
                        </span>
                      </span>
                    </div>

                    {/* Pixel-locked Face Anchor Mesh */}
                    {visionTelemetry?.faceDetected &&
                      visionTelemetry.landmarks2D.length === 16 && (
                        <svg
                          viewBox="0 0 160 90"
                          preserveAspectRatio="none"
                          className="absolute inset-0 h-full w-full"
                          aria-hidden="true"
                        >
                          {FACE_HUD_EDGES.map(([a, b], idx) => (
                            <line
                              key={idx}
                              x1={visionTelemetry.landmarks2D[a].x * 160}
                              y1={visionTelemetry.landmarks2D[a].y * 90}
                              x2={visionTelemetry.landmarks2D[b].x * 160}
                              y2={visionTelemetry.landmarks2D[b].y * 90}
                              stroke={
                                Math.abs(visionTelemetry.yawDeg) > 12
                                  ? "rgba(212, 150, 158, 0.78)"
                                  : "rgba(232, 213, 206, 0.62)"
                              }
                              strokeWidth="1.25"
                              vectorEffect="non-scaling-stroke"
                            />
                          ))}
                          {visionTelemetry.landmarks2D.map((pt, idx) => (
                            <circle
                              key={idx}
                              cx={pt.x * 160}
                              cy={pt.y * 90}
                              r={idx === 5 || idx === 6 ? 1.2 : 0.78}
                              fill={
                                idx === 5 || idx === 6
                                  ? "#ffffff"
                                  : Math.abs(visionTelemetry.yawDeg) > 12
                                  ? "#f0b4a8"
                                  : "#e8d5ce"
                              }
                            />
                          ))}
                        </svg>
                      )}
                  </div>
                </>
              ) : (
                /* Broadcast Studio Spotlight Standby Viewfinder */
                <div className="relative h-full w-full flex flex-col items-center justify-center text-center px-6">
                  <div
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background:
                        "radial-gradient(ellipse 65% 55% at 50% 42%, rgba(232,213,206,0.14) 0%, rgba(16,13,20,0.4) 55%, rgba(6,5,8,0.96) 100%)",
                    }}
                  />
                  {/* Framing Guide Corners */}
                  <div className="pointer-events-none absolute inset-6">
                    <span className="absolute left-0 top-0 h-5 w-5 border-l-2 border-t-2 border-[#e8d5ce]/45 rounded-tl-md" />
                    <span className="absolute right-0 top-0 h-5 w-5 border-r-2 border-t-2 border-[#e8d5ce]/45 rounded-tr-md" />
                    <span className="absolute left-0 bottom-0 h-5 w-5 border-l-2 border-b-2 border-[#e8d5ce]/45 rounded-bl-md" />
                    <span className="absolute right-0 bottom-0 h-5 w-5 border-r-2 border-b-2 border-[#e8d5ce]/45 rounded-br-md" />
                  </div>
                  {/* Eye-level Dashed Guide */}
                  <div className="pointer-events-none absolute inset-x-14 top-[38%] border-t border-dashed border-white/12" />

                  <div className="relative z-10 flex flex-col items-center gap-3 max-w-sm">
                    <div className="grid h-14 w-14 place-items-center rounded-full bg-white/[0.06] border border-[#e8d5ce]/30">
                      <Camera className="w-6 h-6 text-[#e8d5ce]" />
                    </div>
                    <div className="space-y-1">
                      <div className="text-sm font-semibold text-white">
                        演播室聚光灯已就位
                      </div>
                      <p className="text-xs text-fg-secondary leading-relaxed">
                        点击上方「开启摄像头自检」核对视线与构图，或直接以语音/演示模式进入实战舞台。
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Bottom Floating Hardware Status & Live Mic Meter */}
              <div className="absolute inset-x-3 bottom-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-black/72 backdrop-blur-md border border-white/12 px-3.5 py-2">
                <div className="flex flex-wrap items-center gap-3 text-[11px]">
                  <span className="inline-flex items-center gap-1.5 text-white/90">
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        camActive ? "bg-emerald-400" : "bg-white/40"
                      }`}
                    />
                    <span>{camActive ? "摄像头画面已连接" : "镜头待开启"}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-white/90">
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        micActive ? "bg-emerald-400 animate-pulse" : "bg-white/40"
                      }`}
                    />
                    <span>{micActive ? "麦克风拾音正常" : "测麦待开启"}</span>
                  </span>
                  <span className="hidden sm:inline-flex items-center gap-1 text-[#e8d5ce]">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>0 视频帧上传本地隐私沙盒</span>
                  </span>
                </div>

                {/* 12-Bar Live Mic Waveform */}
                <div className="flex h-4 w-24 items-end gap-[2px]">
                  {MIC_BAR_WEIGHTS.map((w, i) => {
                    const pct = micActive
                      ? Math.max(15, Math.min(100, Math.round(micLevel * w * 1.25)))
                      : Math.round(16 + w * 10);
                    return (
                      <span
                        key={i}
                        style={{ height: `${pct}%` }}
                        className={`flex-1 rounded-full transition-all duration-75 ${
                          micActive ? "bg-[#e8d5ce]" : "bg-white/20"
                        }`}
                      />
                    );
                  })}
                </div>
              </div>
            </div>

            {camNote && (
              <p className="px-1 text-[11px] text-[#f0b4a8]">{camNote}</p>
            )}
          </Card>

          {/* Selected Work Visual Preview Strip */}
          <Card className="rounded-3xl bg-[#131118]/90 border border-white/[0.08] p-4 sm:p-5 flex-1 flex flex-col justify-between gap-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-white">
                <Target className="w-3.5 h-3.5 text-[#e8d5ce]" />
                <span>
                  {trackProfile.useQuestionBookPreview
                    ? "本场结构化题本直览"
                    : "即将登台作品直览"}
                </span>
              </div>
              <span className="text-[11px] text-fg-muted font-mono">
                {trackProfile.useQuestionBookPreview
                  ? `${questions.length} 道模拟题`
                  : activeWork
                  ? `${WORK_CATEGORY_META[activeWork.category].stageLabel} · ${
                      activeWork.fileFormat || "DOC"
                    }`
                  : "未选择"}
              </span>
            </div>

            {trackProfile.useQuestionBookPreview ? (
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                <div className="sm:col-span-7 space-y-1.5 min-w-0">
                  <div className="text-sm font-semibold text-white truncate">
                    公务员结构化面试 · 高频 5 大题型模拟题本
                  </div>
                  <p className="text-xs text-fg-secondary line-clamp-2 leading-relaxed">
                    可选单题或套卷，登台后在审题板查看题目。
                  </p>
                </div>
                <div className="sm:col-span-5 grid grid-cols-2 gap-2.5">
                  <div className="rounded-2xl bg-white/[0.035] border border-white/[0.07] px-3 py-2.5">
                    <div className="text-[10.5px] text-fg-muted">
                      {trackProfile.secondaryMetricLabel}
                    </div>
                    <div className="mt-1 font-sans text-base font-bold text-white">
                      {trackProfile.secondaryMetricValue}
                    </div>
                  </div>
                  <div className="rounded-2xl bg-white/[0.035] border border-white/[0.07] px-3 py-2.5">
                    <div className="text-[10.5px] text-fg-muted">本场演练时长</div>
                    <div className="mt-1 font-sans text-lg font-bold tabular-nums text-[#e8d5ce]">
                      {Math.round(activePreset.durationSec / 60)} 分钟
                    </div>
                  </div>
                </div>
              </div>
            ) : stageMode === "defense" && previewSlide ? (
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                <div className="sm:col-span-5 overflow-hidden rounded-xl border border-white/10 pointer-events-none">
                  {isWorkshopPpt && pptDeck.slides[0] ? (
                    <PptSlideCanvas
                      slide={pptDeck.slides[0]}
                      themeId={pptDeck.theme}
                      pageIndex={0}
                      totalPages={pptDeck.slides.length}
                      compact
                    />
                  ) : (
                    <div className="aspect-video bg-white/[0.04] flex flex-col items-center justify-center p-3 text-center">
                      <Presentation className="w-6 h-6 text-[#e8d5ce] mb-1.5" />
                      <div className="text-xs font-semibold text-white line-clamp-2">
                        {activeWork?.title}
                      </div>
                    </div>
                  )}
                </div>
                <div className="sm:col-span-7 space-y-2 min-w-0">
                  <div className="text-sm font-semibold text-white truncate">
                    {activeWork?.title}
                  </div>
                  <p className="text-xs text-fg-secondary leading-relaxed line-clamp-2">
                    共{" "}
                    {isWorkshopPpt
                      ? pptDeck.slides.length
                      : activeWork?.slides?.length ?? 1}{" "}
                    页演示幻灯片 · 登台后支持 16:9 原版大屏控时演练、右下角画中画镜头与逐页提词辅助，结束后无缝切入评委现场追问。
                  </p>
                  <div className="flex flex-wrap gap-2 text-[11px] font-mono text-[#e8d5ce]">
                    <span className="rounded-full bg-white/[0.06] px-2.5 py-0.5">
                      建议总控时 {Math.round(activePreset.durationSec / 60)} 分钟
                    </span>
                    <span className="rounded-full bg-white/[0.06] px-2.5 py-0.5">
                      已备 {questions.length} 道评委追问
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                <div className="sm:col-span-7 space-y-1.5 min-w-0">
                  <div className="text-sm font-semibold text-white truncate">
                    {activeWork?.title || "当前简历作品"}
                  </div>
                  <p className="text-xs text-fg-secondary line-clamp-2 leading-relaxed">
                    {(activeWork?.highlights?.[0] &&
                    !/可点击修改|导入的核心项目经历/.test(activeWork.highlights[0])
                      ? activeWork.highlights[0]
                      : null) ||
                      "登台后可在主舞台随时一键对照简历原件，AI 考官将根据你的实时口述动态深挖追问。"}
                  </p>
                </div>
                <div className="sm:col-span-5 grid grid-cols-2 gap-2.5">
                  <div className="rounded-2xl bg-white/[0.035] border border-white/[0.07] px-3 py-2.5">
                    <div className="text-[10.5px] text-fg-muted">
                      {stageMode === "script"
                        ? "讲稿总字数"
                        : trackProfile.showJdMetric
                        ? "JD 岗位契合度"
                        : trackProfile.secondaryMetricLabel}
                    </div>
                    <div className="mt-1 font-sans text-lg font-bold tabular-nums text-white">
                      {stageMode === "script"
                        ? `${activeWork?.extractedText.length || 0} 字`
                        : trackProfile.showJdMetric
                        ? `${jdMatchScore}%`
                        : trackProfile.secondaryMetricValue}
                    </div>
                  </div>
                  <div className="rounded-2xl bg-white/[0.035] border border-white/[0.07] px-3 py-2.5">
                    <div className="text-[10.5px] text-fg-muted">本场演练时长</div>
                    <div className="mt-1 font-sans text-lg font-bold tabular-nums text-[#e8d5ce]">
                      {Math.round(activePreset.durationSec / 60)} 分钟
                    </div>
                  </div>
                </div>
              </div>
            )}
          </Card>
        </div>

        {/* RIGHT 5 COLS: Independent Scroll Broadcast Configuration Bay */}
        <div className="xl:col-span-5 xl:h-[calc(100vh-165px)] xl:overflow-y-auto xl:pr-1 overscroll-contain">
          <Card className="min-h-full flex flex-col justify-between rounded-3xl p-5 sm:p-6 space-y-5">
            <div className="space-y-5">
              {/* 01 Select Work OR Question Book */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-white">
                    {trackProfile.useQuestionBookPreview
                      ? "01 · 结构化面试题本"
                      : "01 · 选择本次排练作品"}
                  </span>
                  <span className="text-fg-muted font-mono">
                    {trackProfile.useQuestionBookPreview
                      ? `${questions.length} 题就绪`
                      : `${works.length} 份就绪`}
                  </span>
                </div>
                {trackProfile.useQuestionBookPreview ? (
                  <div className="space-y-1.5 max-h-[144px] overflow-y-auto pr-1">
                    {questions.map((q, i) => (
                      <div
                        key={q.id}
                        className="flex items-center justify-between gap-2 rounded-2xl px-3.5 py-2 bg-white/[0.04] border border-white/[0.08]"
                      >
                        <div className="min-w-0">
                          <div className="text-[11px] font-semibold text-[#e8d5ce]">
                            第 {i + 1} 题 · {q.tag}
                          </div>
                          <div className="text-[11px] text-white/80 truncate mt-0.5">
                            {q.question}
                          </div>
                        </div>
                        <span className="shrink-0 font-mono text-[10px] text-fg-muted">
                          {Math.round(q.targetDurationSec / 60)}m
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                <div className="space-y-2 max-h-[144px] overflow-y-auto pr-1">
                  {works.map((w) => {
                    const Icon = getWorkIcon(w.category);
                    const picked = activeWork?.id === w.id;
                    return (
                      <button
                        key={w.id}
                        type="button"
                        onClick={() => onSelectWork(w.id)}
                        className={`w-full flex items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5 text-left transition-all cursor-pointer border ${
                          picked
                            ? "bg-white/[0.1] border-[#e8d5ce]/55 text-white"
                            : "bg-white/[0.025] border-white/[0.07] text-fg-secondary hover:bg-white/[0.06] hover:text-white"
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Icon className="w-4 h-4 shrink-0 text-[#e8d5ce]" />
                          <div className="min-w-0">
                            <div className="text-xs font-medium truncate">
                              {w.title}
                            </div>
                            <div className="text-[10.5px] text-fg-muted truncate">
                              {WORK_CATEGORY_META[w.category].shortLabel} ·{" "}
                              {w.subtitle}
                            </div>
                          </div>
                        </div>
                        {picked && (
                          <CheckCircle2 className="w-4 h-4 text-[#e8d5ce] shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
                )}
              </div>

              {/* 02 Stage Format & Duration Presets */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-white">
                    02 · 赛制与时长预设
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] text-[#e8d5ce] font-mono">
                    <Clock className="w-3 h-3" />
                    <span>{Math.round(activePreset.durationSec / 60)} min</span>
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {trackPresets.map((preset) => {
                    const active = selectedPresetId === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => onSelectPreset(preset)}
                        className={`rounded-2xl px-3 py-2.5 text-left transition-all cursor-pointer border ${
                          active
                            ? "bg-white text-black border-white"
                            : "bg-white/[0.03] text-fg-secondary border-white/[0.07] hover:bg-white/[0.07] hover:text-white"
                        }`}
                      >
                        <div className="text-xs font-semibold">
                          {preset.label}
                        </div>
                        <div
                          className={`mt-0.5 text-[10.5px] truncate ${
                            active ? "text-black/65" : "text-fg-muted"
                          }`}
                        >
                          {preset.sub}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 03 Examiner Style & Real Neural Voice */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-white">
                    03 · 考官人设与真人声线
                  </span>
                  <button
                    type="button"
                    onClick={onToggleTts}
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium cursor-pointer border ${
                      ttsEnabled
                        ? "bg-[#e8d5ce]/15 border-[#e8d5ce]/35 text-[#e8d5ce]"
                        : "bg-white/[0.05] border-white/10 text-fg-muted"
                    }`}
                  >
                    {ttsEnabled ? (
                      <Volume2 className="w-3 h-3" />
                    ) : (
                      <VolumeX className="w-3 h-3" />
                    )}
                    <span>{ttsEnabled ? "语音开启" : "已静音"}</span>
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-1.5">
                  {styleOptions.map((opt) => {
                    const active = interviewerStyle === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onSelectStyle(opt.id)}
                        className={`rounded-xl px-2.5 py-2 text-center text-xs transition-all cursor-pointer border ${
                          active
                            ? "bg-white/[0.14] border-[#e8d5ce]/55 text-white font-semibold"
                            : "bg-white/[0.025] border-white/[0.06] text-fg-secondary hover:text-white"
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>

                {ttsEnabled && (
                  <div className="grid grid-cols-2 gap-1.5">
                    {neuralVoices.map((voice) => {
                      const active = selectedVoice === voice.id;
                      return (
                        <button
                          key={voice.id}
                          type="button"
                          onClick={() =>
                            onSelectVoiceAndPreview(voice.id, voice.label)
                          }
                          className={`flex items-center justify-between rounded-xl px-3 py-2 text-left text-[11.5px] transition-all cursor-pointer border ${
                            active
                              ? "bg-[#e8d5ce]/15 border-[#e8d5ce]/45 text-white"
                              : "bg-white/[0.025] border-white/[0.06] text-fg-secondary hover:bg-white/[0.06] hover:text-white"
                          }`}
                        >
                          <span className="truncate">{voice.label}</span>
                          <span className="ml-1 shrink-0 rounded bg-white/10 px-1.5 py-0.5 text-[10px] text-[#e8d5ce]">
                            {voice.gender}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {isSpeaking && (
                  <div className="flex items-center gap-1.5 text-[11px] text-[#e8d5ce]">
                    <Loader2 className="w-3 h-3 animate-spin" />
                    <span>真人神经语音试听播报中...</span>
                  </div>
                )}
              </div>

              {/* 04 Compact AI Probe Preview */}
              <div className="rounded-2xl bg-black/30 border border-white/[0.07] p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-semibold text-[#e8d5ce]">
                    04 · 本场重点追问方向预览
                    {rolePackLabel ? `（${rolePackLabel}）` : ""}
                  </span>
                  <span className="text-fg-muted font-mono shrink-0">
                    {hasCustomQuestions ? "AI 定制" : "原创模拟"} ·{" "}
                    {questions.length} 题
                  </span>
                </div>
                <div className="space-y-1.5">
                  {questions.slice(0, 2).map((q, idx) => (
                    <div
                      key={q.id}
                      className="flex items-start gap-2 text-[11.5px] text-fg-secondary leading-relaxed"
                    >
                      <span className="shrink-0 font-mono text-[10px] text-[#e8d5ce] mt-0.5">
                        Q{idx + 1}
                      </span>
                      <span className="line-clamp-1 text-white/85">
                        {q.question}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Launch Primary Button */}
            <button
              type="button"
              onClick={handleLaunch}
              className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-white hover:bg-[#f5e7e1] text-black py-3.5 px-6 text-sm font-semibold shadow-[0_8px_32px_rgba(232,213,206,0.22)] transition-all cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>{trackProfile.launchButtonLabel}</span>
            </button>
          </Card>
        </div>
      </div>
    </motion.div>
  );
}
