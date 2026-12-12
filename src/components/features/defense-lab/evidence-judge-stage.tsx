"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Camera,
  CameraOff,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  Cpu,
  Flag,
  Loader2,
  Maximize2,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
  Users,
  Wrench,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ThinkingAccordion } from "@/components/ui/thinking-accordion";
import { SlidePreviewCard } from "./slide-preview-card";
import { useFlowStage } from "@/lib/flowstage-store";
import {
  EdgeVisionTracker,
  FACE_HUD_EDGES,
  type EdgeVisionTelemetry,
} from "@/lib/algorithms/edge-vision-tracker";
import {
  EdgeProsodyAnalyzer,
  type ProsodySnapshot,
} from "@/lib/algorithms/edge-prosody-analyzer";
import {
  SCENARIO_UI_COPY,
  type Claim,
  type InputDeviceMode,
  type JudgeSourceMode,
  type PracticeCase,
  type PracticeFinding,
  type PracticeTurn,
  type ToolTraceItem,
} from "@/lib/practice-case/types";
import type {
  JudgeTurnStructuredResult,
  PanelAgentVerdict,
} from "@/lib/agent/bounded-judge-runner";
import { cn } from "@/lib/utils";

interface EvidenceJudgeStageProps {
  practiceCase: PracticeCase;
  initialClaimId?: string | null;
  onTurnCompleted: (turn: PracticeTurn, newFinding?: PracticeFinding) => void;
  onFinishToReplay: (turnId?: string) => void;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: { results: { length: number; [k: number]: { 0: { transcript: string } } } }) => void) | null;
  onerror: ((e: Event) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

function formatClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
}

export function EvidenceJudgeStage({
  practiceCase,
  initialClaimId,
  onTurnCompleted,
  onFinishToReplay,
}: EvidenceJudgeStageProps) {
  const { aiConfig } = useFlowStage();
  const uiCopy = SCENARIO_UI_COPY[practiceCase.scenario];

  const initialClaim = useMemo(
    () =>
      practiceCase.claims.find((c) => c.claimId === initialClaimId) ??
      practiceCase.claims[0] ??
      null,
    [practiceCase.claims, initialClaimId]
  );

  const [slidePage, setSlidePage] = useState<number>(initialClaim?.slidePage ?? 1);
  const [activeClaim, setActiveClaim] = useState<Claim | null>(initialClaim);
  const [currentQuestion, setCurrentQuestion] = useState<string>(
    initialClaim?.likelyJudgeQuestion ||
      "你们验证了什么效果？请结合课件和报告原文说明关键指标与测试条件。"
  );

  // Monotonic clock & dwell tracking (Section 5.4)
  const sessionStartRef = useRef<number>(typeof performance !== "undefined" ? performance.now() : 0);
  const slideEnteredRef = useRef<number>(typeof performance !== "undefined" ? performance.now() : 0);
  const answerStartSecRef = useRef<number>(0);

  const [elapsedSec, setElapsedSec] = useState<number>(0);
  const [remainingSec, setRemainingSec] = useState<number>(180);
  const [answerText, setAnswerText] = useState<string>("");
  const [isFullscreenSlide, setIsFullscreenSlide] = useState(false);

  // Optional device states with real Edge MediaPipe Vision + Web Audio Prosody + ASR fallback
  const [micActive, setMicActive] = useState(false);
  const [micStatusNote, setMicStatusNote] = useState<string | null>(null);
  const [camStatus, setCamStatus] = useState<"unmeasured" | "active" | "denied">("unmeasured");
  const [visionStatus, setVisionStatus] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const [visionTelemetry, setVisionTelemetry] = useState<EdgeVisionTelemetry | null>(null);
  const [prosodySnapshot, setProsodySnapshot] = useState<ProsodySnapshot | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioStreamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const prosodyAnalyzerRef = useRef<EdgeProsodyAnalyzer | null>(null);
  const prosodyRafRef = useRef<number | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedAudioChunksRef = useRef<Blob[]>([]);
  const visionTrackerRef = useRef<EdgeVisionTracker | null>(null);
  const visionRafRef = useRef<number | null>(null);
  const eyeSamplesRef = useRef<number[]>([]);
  const maxSilenceMsRef = useRef<number>(0);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  // Live SSE turn state + multi-agent panel deliberation + thinking stream + cancellation
  const abortRef = useRef<AbortController | null>(null);
  const pendingTurnIdRef = useRef<string | null>(null);
  const [isStreaming, setIsStreaming] = useState(false);
  const [liveStatus, setLiveStatus] = useState<string>("");
  const [liveTools, setLiveTools] = useState<ToolTraceItem[]>([]);
  const [livePanelAgents, setLivePanelAgents] = useState<PanelAgentVerdict[]>([]);
  const [liveThinking, setLiveThinking] = useState<string>("");
  const [streamedFollowUp, setStreamedFollowUp] = useState<string>("");
  const [lastResult, setLastResult] = useState<JudgeTurnStructuredResult | null>(null);
  const [turnError, setTurnError] = useState<string | null>(null);
  const [traceExpanded, setTraceExpanded] = useState<boolean>(true);
  const [lastCompletedTurnId, setLastCompletedTurnId] = useState<string | null>(
    practiceCase.turns[practiceCase.turns.length - 1]?.turnId ?? null
  );

  // Monotonic timer tick
  useEffect(() => {
    const timer = window.setInterval(() => {
      const elapsed = Math.floor((performance.now() - sessionStartRef.current) / 1000);
      setElapsedSec(elapsed);
      setRemainingSec(Math.max(0, 180 - elapsed));
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  // Run 100% offline local MediaPipe FaceLandmarker when camera becomes active
  useEffect(() => {
    if (camStatus !== "active") {
      if (visionRafRef.current) {
        cancelAnimationFrame(visionRafRef.current);
        visionRafRef.current = null;
      }
      setVisionStatus("idle");
      setVisionTelemetry(null);
      return;
    }

    let cancelled = false;
    async function bootVision() {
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

      let lastTick = 0;
      const tick = (now: number) => {
        if (cancelled) return;
        if (now - lastTick >= 120 && videoRef.current) {
          lastTick = now;
          const res = visionTrackerRef.current?.detect(videoRef.current);
          if (res) {
            setVisionTelemetry(res);
            if (res.faceDetected) {
              eyeSamplesRef.current.push(res.eyeContact);
              if (eyeSamplesRef.current.length > 180) eyeSamplesRef.current.shift();
            }
          }
        }
        visionRafRef.current = requestAnimationFrame(tick);
      };
      visionRafRef.current = requestAnimationFrame(tick);
    }

    void bootVision();
    return () => {
      cancelled = true;
      if (visionRafRef.current) {
        cancelAnimationFrame(visionRafRef.current);
        visionRafRef.current = null;
      }
    };
  }, [camStatus]);

  // Release camera, microphone & audio analyzers cleanly on unmount
  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      if (visionRafRef.current) cancelAnimationFrame(visionRafRef.current);
      if (prosodyRafRef.current) cancelAnimationFrame(prosodyRafRef.current);
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
      try {
        mediaRecorderRef.current?.stop();
      } catch {
        // ignore
      }
      mediaStreamRef.current?.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
      audioStreamRef.current?.getTracks().forEach((t) => t.stop());
      audioStreamRef.current = null;
      void audioCtxRef.current?.close();
    };
  }, []);

  const currentSlide = useMemo(
    () =>
      practiceCase.slides.find((s) => s.page === slidePage) ??
      practiceCase.slides[0],
    [practiceCase.slides, slidePage]
  );

  const handleChangeSlide = (nextPage: number) => {
    const clamped = Math.max(1, Math.min(practiceCase.slides.length, nextPage));
    setSlidePage(clamped);
    slideEnteredRef.current = performance.now();
    const matchedClaim = practiceCase.claims.find((c) => c.slidePage === clamped);
    if (matchedClaim) {
      setActiveClaim(matchedClaim);
    }
  };

  const handleToggleCamera = async () => {
    if (camStatus === "active") {
      mediaStreamRef.current?.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
      setCamStatus("unmeasured");
      return;
    }
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCamStatus("denied");
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      mediaStreamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setCamStatus("active");
    } catch {
      setCamStatus("denied");
    }
  };

  const stopAudioProsody = () => {
    if (prosodyRafRef.current) {
      cancelAnimationFrame(prosodyRafRef.current);
      prosodyRafRef.current = null;
    }
    audioStreamRef.current?.getTracks().forEach((t) => t.stop());
    audioStreamRef.current = null;
    void audioCtxRef.current?.close();
    audioCtxRef.current = null;
  };

  const startAudioProsodyAndOptionalRecorder = async (useCloudAsr: boolean) => {
    try {
      if (!navigator.mediaDevices?.getUserMedia) return false;
      const aStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioStreamRef.current = aStream;

      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        audioCtxRef.current = ctx;
        const source = ctx.createMediaStreamSource(aStream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 2048;
        source.connect(analyser);
        const analyzer = new EdgeProsodyAnalyzer(ctx.sampleRate);
        prosodyAnalyzerRef.current = analyzer;
        maxSilenceMsRef.current = 0;
        const buf = new Float32Array(analyser.fftSize);
        let lastFrame = 0;
        const loop = (now: number) => {
          if (!audioStreamRef.current) return;
          if (now - lastFrame >= 100) {
            lastFrame = now;
            analyser.getFloatTimeDomainData(buf);
            const snap = analyzer.analyzeFrame(buf, Date.now());
            setProsodySnapshot(snap);
            if (snap.continuousSilenceMs > maxSilenceMsRef.current) {
              maxSilenceMsRef.current = snap.continuousSilenceMs;
            }
          }
          prosodyRafRef.current = requestAnimationFrame(loop);
        };
        prosodyRafRef.current = requestAnimationFrame(loop);
      }

      if (useCloudAsr && typeof MediaRecorder !== "undefined") {
        recordedAudioChunksRef.current = [];
        const recorder = new MediaRecorder(aStream);
        recorder.ondataavailable = (ev) => {
          if (ev.data.size > 0) recordedAudioChunksRef.current.push(ev.data);
        };
        recorder.onstop = async () => {
          const blob = new Blob(recordedAudioChunksRef.current, {
            type: recorder.mimeType || "audio/webm",
          });
          if (blob.size < 400) return;
          setMicStatusNote("正在通过 /api/asr 云端兜底转写录音…");
          try {
            const fd = new FormData();
            fd.append("file", blob, "answer.webm");
            if (aiConfig.apiKey) fd.append("apiKey", aiConfig.apiKey);
            if (aiConfig.baseUrl) fd.append("baseUrl", aiConfig.baseUrl);
            const r = await fetch("/api/asr", { method: "POST", body: fd });
            const d = (await r.json()) as { ok?: boolean; text?: string; error?: string };
            if (d.ok && d.text) {
              setAnswerText((prev) => (prev ? `${prev} ${d.text}` : d.text!));
              setMicStatusNote("已完成云端 ASR 兜底转写（可手工纠错后提交）。");
            } else {
              setMicStatusNote(
                d.error || "云端 ASR 暂未配置，请直接文字作答（声学韵律已完成端侧采集）。"
              );
            }
          } catch {
            setMicStatusNote("云端 ASR 请求失败，请直接文字作答。");
          }
        };
        mediaRecorderRef.current = recorder;
        recorder.start();
      }
      return true;
    } catch {
      return false;
    }
  };

  const handleToggleMic = async () => {
    if (micActive) {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
      try {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
          mediaRecorderRef.current.stop();
        }
      } catch {
        // ignore
      }
      stopAudioProsody();
      setMicActive(false);
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    answerStartSecRef.current = elapsedSec;

    if (!SpeechRec) {
      const ok = await startAudioProsodyAndOptionalRecorder(true);
      if (ok) {
        setMicActive(true);
        setMicStatusNote(
          "已开启端侧声学韵律分析 + 录音云端 ASR 兜底（点击「停止收音」自动转写）。"
        );
      } else {
        setMicStatusNote("当前浏览器不支持语音收音，已保留纯文字输入（不影响内容评分）。");
      }
      return;
    }

    try {
      await startAudioProsodyAndOptionalRecorder(false);
      const rec = new SpeechRec();
      rec.lang = "zh-CN";
      rec.continuous = true;
      rec.interimResults = true;
      rec.onresult = (event) => {
        let combined = "";
        for (let i = 0; i < event.results.length; i++) {
          combined += event.results[i][0]?.transcript || "";
        }
        if (combined.trim()) setAnswerText(combined.trim());
      };
      rec.onerror = () => {
        stopAudioProsody();
        setMicActive(false);
        setMicStatusNote("麦克风不可用或权限被拒，已保留文字编辑模式（语音状态标为未测）。");
      };
      rec.onend = () => {
        stopAudioProsody();
        setMicActive(false);
      };
      recognitionRef.current = rec;
      rec.start();
      setMicActive(true);
      setMicStatusNote(
        "已开启语音转写 + 端侧 Web Audio F0 基频韵律分析（0 音频字节上传；提交前可随时纠错）。"
      );
    } catch {
      stopAudioProsody();
      setMicStatusNote("无法启动麦克风，请直接输入文字作答。");
    }
  };

  const handleCancelStreaming = () => {
    abortRef.current?.abort();
    setIsStreaming(false);
    setLiveStatus("已中止本轮请求，你的原始回答已完整保留。");
  };

  const submitAnswer = async (overrideText?: string, reuseTurnId?: string) => {
    const text = (overrideText ?? answerText).trim();
    if (!text || isStreaming) return;
    if (overrideText) setAnswerText(overrideText);

    const turnId =
      reuseTurnId || `turn-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    pendingTurnIdRef.current = turnId;
    const startSec =
      answerStartSecRef.current > 0 ? answerStartSecRef.current : Math.max(1, elapsedSec - 8);
    const endSec = Math.max(startSec + 4, elapsedSec);
    const dwellSec = Math.max(
      5,
      Math.round((performance.now() - slideEnteredRef.current) / 1000)
    );

    const controller = new AbortController();
    abortRef.current = controller;
    setIsStreaming(true);
    setTurnError(null);
    setLiveTools([]);
    setLivePanelAgents([]);
    setLiveThinking("");
    setStreamedFollowUp("");
    setLiveStatus("正在召集三角色评委席核验授权材料与端侧多模态信号…");

    const avgEyeContact =
      camStatus === "active" && eyeSamplesRef.current.length > 0
        ? Math.round(
            eyeSamplesRef.current.reduce((a, b) => a + b, 0) /
              eyeSamplesRef.current.length
          )
        : visionTelemetry?.eyeContact ?? null;
    const answerDurationSec = Math.max(4, endSec - startSec);
    const measuredWpm = micActive
      ? Math.round((text.replace(/\s+/g, "").length / answerDurationSec) * 60)
      : null;

    try {
      const res = await fetch("/api/judge-turn", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          turnId,
          practiceCase,
          claimId: activeClaim?.claimId,
          slidePage,
          question: currentQuestion,
          userAnswer: text,
          history: practiceCase.turns.slice(-4).flatMap((t) => [
            { role: "assistant" as const, content: t.question },
            { role: "user" as const, content: t.userAnswer },
          ]),
          multimodalTelemetry: {
            camActive: camStatus === "active",
            micActive,
            eyeContact: avgEyeContact ?? undefined,
            yawDeg: visionTelemetry?.yawDeg,
            pitchVariability: prosodySnapshot?.pitchVariability,
            continuousSilenceMs: maxSilenceMsRef.current || prosodySnapshot?.continuousSilenceMs,
            wpm: measuredWpm ?? undefined,
            prosodyLabel: prosodySnapshot?.prosodyLabel,
          },
          apiKey: aiConfig.apiKey || undefined,
          baseUrl: aiConfig.baseUrl || undefined,
          model: aiConfig.model || undefined,
          allowServerFallback: true,
          enablePiiGuard: true,
        }),
        signal: controller.signal,
      });

      if (!res.ok || !res.body) {
        throw new Error(`HTTP ${res.status}`);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let currentEvent = "";
      let finalPayload: JudgeTurnStructuredResult | null = null;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (line.startsWith("event:")) {
            currentEvent = line.slice(6).trim();
          } else if (line.startsWith("data:")) {
            const raw = line.slice(5).trim();
            if (!raw) continue;
            try {
              const payload = JSON.parse(raw);
              if (currentEvent === "status") {
                setLiveStatus(String(payload.message || ""));
              } else if (currentEvent === "panel_agent") {
                const ag = payload.agent as PanelAgentVerdict | undefined;
                if (ag) {
                  setLivePanelAgents((prev) => {
                    const idx = prev.findIndex((x) => x.agentId === ag.agentId);
                    if (idx >= 0) {
                      const next = [...prev];
                      next[idx] = ag;
                      return next;
                    }
                    return [...prev, ag];
                  });
                }
              } else if (currentEvent === "thinking") {
                const tk = String(payload.text || "");
                if (tk) setLiveThinking((prev) => (prev ? `${prev}\n${tk}` : tk));
              } else if (currentEvent === "tool_started") {
                setLiveTools((prev) => [
                  ...prev,
                  {
                    tool: payload.tool,
                    label: payload.label,
                    args: payload.args || {},
                    status: "started",
                    durationMs: 0,
                    summary: "执行中…",
                  },
                ]);
              } else if (currentEvent === "tool_finished") {
                const tr = payload.trace as ToolTraceItem;
                setLiveTools((prev) => {
                  const idx = prev.findIndex(
                    (x) => x.tool === tr.tool && x.status === "started"
                  );
                  if (idx >= 0) {
                    const copy = [...prev];
                    copy[idx] = tr;
                    return copy;
                  }
                  return [...prev, tr];
                });
              } else if (currentEvent === "question_delta") {
                setStreamedFollowUp((prev) => prev + String(payload.text || ""));
              } else if (currentEvent === "turn_done") {
                finalPayload = payload as JudgeTurnStructuredResult;
              } else if (currentEvent === "turn_error") {
                setTurnError(String(payload.message || "在线评委暂停"));
              }
            } catch {
              // ignore malformed chunk
            }
          }
        }
      }

      if (finalPayload) {
        setLastResult(finalPayload);
        setStreamedFollowUp(finalPayload.question);
        setLiveStatus("本轮证据核验与追问完成");

        const inputMode: InputDeviceMode =
          camStatus === "active" && micActive
            ? "voice_cam"
            : micActive
            ? "voice_only"
            : "text_only";

        const recordedTurn: PracticeTurn = {
          turnId: finalPayload.turnId,
          caseId: practiceCase.id,
          roundIndex: practiceCase.turns.length + 1,
          claimId: activeClaim?.claimId,
          question: currentQuestion,
          rubricKey: finalPayload.rubricKey,
          userAnswer: text,
          draftRewrite: finalPayload.recommendedRewrite,
          rewriteConfirmed: false,
          startTimeSec: startSec,
          endTimeSec: endSec,
          slidePage,
          slideDwellSec: dwellSec,
          nextAction: finalPayload.nextAction,
          reasonCode: finalPayload.reasonCode,
          businessSummary: finalPayload.businessSummary,
          followUpQuestion: finalPayload.question,
          evidenceIds: finalPayload.evidenceIds,
          missingFields: finalPayload.missingFields,
          scores: finalPayload.scores,
          toolTrace: finalPayload.toolTrace,
          sourceMode: finalPayload.sourceMode,
          sourceLabel: finalPayload.sourceLabel,
          inputMode,
          cameraMeasured: camStatus === "active",
          voiceMeasured: micActive,
          wpm: measuredWpm,
          eyeContactPct: avgEyeContact,
          materialVersion: practiceCase.materialVersion,
          rubricVersion: practiceCase.rubricVersion,
          createdAt: new Date().toLocaleTimeString("zh-CN", {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          }),
          isDemoRecord: practiceCase.isDemoSample,
        };

        const generatedFinding: PracticeFinding | undefined =
          finalPayload.missingFields.length > 0 || finalPayload.scores.accuracy < 4
            ? {
                findingId: `finding-${finalPayload.turnId}`,
                caseId: practiceCase.id,
                claimId: activeClaim?.claimId || "claim-general",
                turnId: finalPayload.turnId,
                title:
                  finalPayload.nextAction === "record_gap_and_retake"
                    ? "坦诚未验证：需补齐对照方案并完成诚实改述复练"
                    : finalPayload.nextAction === "switch_topic"
                    ? "表达准确性已改善，降幅基线仍待同条件补测"
                    : `指标缺基线/条件：第 ${slidePage} 页回答未交代测试口径`,
                category:
                  finalPayload.nextAction === "probe_condition"
                    ? "missing_baseline"
                    : "missing_condition",
                severity:
                  finalPayload.nextAction === "probe_condition" ? "high" : "medium",
                slidePage,
                startTimeSec: startSec,
                endTimeSec: endSec,
                evidenceIds: finalPayload.evidenceIds,
                missingFields: finalPayload.missingFields,
                businessSummary: finalPayload.businessSummary,
                recommendedRewrite: finalPayload.recommendedRewrite,
                status:
                  finalPayload.nextAction === "switch_topic"
                    ? "partially_improved"
                    : "open",
              }
            : undefined;

        onTurnCompleted(recordedTurn, generatedFinding);
        setLastCompletedTurnId(recordedTurn.turnId);
        // Update next prompt if judge switched topic or probed deeper
        setCurrentQuestion(finalPayload.question);
        answerStartSecRef.current = elapsedSec;
      }
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") {
        setTurnError("已取消本次提交，原始回答已保留。");
      } else {
        setTurnError(
          "在线评委暂停（超时或网络异常），已保留你的本轮输入，可点击重试（自动按轮次 ID 去重）。"
        );
      }
    } finally {
      setIsStreaming(false);
    }
  };

  const actionLabelMap: Record<string, { label: string; color: string }> = {
    probe_condition: {
      label: "追问实验条件与基线",
      color: "bg-amber-500/20 border-amber-400/45 text-amber-200",
    },
    switch_topic: {
      label: "依据确认 · 切换下一题",
      color: "bg-emerald-500/20 border-emerald-400/45 text-emerald-200",
    },
    record_gap_and_retake: {
      label: "记录缺口 · 转入补证复练",
      color: "bg-sky-500/20 border-sky-400/45 text-sky-200",
    },
    clarify: {
      label: "补充澄清口径",
      color: "bg-indigo-500/20 border-indigo-400/45 text-indigo-200",
    },
  };

  const sourceBadge = (mode: JudgeSourceMode) =>
    mode === "online_llm"
      ? "bg-emerald-500/15 border-emerald-400/35 text-emerald-200"
      : mode === "site_data"
      ? "bg-sky-500/15 border-sky-400/35 text-sky-200"
      : "bg-amber-500/15 border-amber-400/35 text-amber-200";

  return (
    <div className="space-y-4">
      {/* Main Stage Layout: 1440px -> Left ~65% (8 cols) 16:9 Slide | Right ~35% (4 cols) Current Q + Timer + Answer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Mobile First-Screen Priority: Show Question & Countdown First on Small Screens */}
        <div className="lg:col-span-5 xl:col-span-4 lg:order-2 space-y-3">
          {/* Question & Timer Card (Always visible; minimal distraction while speaking) */}
          <div className="rounded-2xl border border-[#e6cf98]/30 bg-[#101624]/92 p-4 space-y-3 shadow-[0_14px_40px_rgba(0,0,0,0.4)]">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-[#e6cf98]/15 border border-[#e6cf98]/40 px-2.5 py-0.5 text-[11px] font-semibold text-[#f3e4bc]">
                  <Sparkles className="w-3 h-3" />
                  <span>{practiceCase.roleTitle}</span>
                </span>
                {practiceCase.isDemoSample && (
                  <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] text-[#c8c9c4]">
                    示例演练
                  </span>
                )}
              </div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.06] border border-white/12 px-2.5 py-1 font-mono text-xs text-white">
                <Clock className="w-3.5 h-3.5 text-[#e6cf98]" />
                <span>剩余 {formatClock(remainingSec)}</span>
              </div>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#0b101b]/90 p-3.5">
              <div className="text-[11px] text-[#a5a6a1] mb-1">
                {uiCopy.questionPrefix}（关联第 {slidePage} 页材料）：
              </div>
              <p className="text-sm font-medium text-white leading-relaxed">
                {streamedFollowUp || currentQuestion}
              </p>
            </div>

            {/* Post-Submission Structured Feedback & Real Tool Trace (Appears AFTER answer submitted) */}
            {(isStreaming || lastResult) && (
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
                    {isStreaming ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-[#e6cf98]" />
                    ) : (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    )}
                    <span>{liveStatus || "证据核验完成"}</span>
                  </div>
                  {lastResult && (
                    <span
                      className={cn(
                        "rounded-full border px-2 py-0.5 text-[10px] font-semibold",
                        actionLabelMap[lastResult.nextAction]?.color ||
                          "bg-white/10 border-white/20 text-white"
                      )}
                    >
                      {actionLabelMap[lastResult.nextAction]?.label ||
                        lastResult.nextAction}
                    </span>
                  )}
                </div>

                {lastResult && (
                  <>
                    <p className="text-xs text-[#d6d7d2] leading-relaxed">
                      {lastResult.businessSummary}
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-medium",
                          sourceBadge(lastResult.sourceMode)
                        )}
                      >
                        <Cpu className="w-3 h-3" />
                        <span>{lastResult.sourceLabel}</span>
                      </span>
                      <span className="rounded-full bg-white/[0.06] px-2 py-0.5 font-mono text-[#c8c9c4]">
                        证据 {lastResult.scores.evidence}/4 · 准确性{" "}
                        {lastResult.scores.accuracy}/4 · 结构{" "}
                        {lastResult.scores.expression}/4
                      </span>
                      <span className="rounded-full bg-white/[0.06] px-2 py-0.5 font-mono text-[#a5a6a1]">
                        {lastResult.totalLatencyMs} ms
                      </span>
                    </div>
                  </>
                )}

                {/* Collapsible Real Tool Trace */}
                {liveTools.length > 0 && (
                  <div className="pt-1 border-t border-white/[0.08]">
                    <button
                      type="button"
                      onClick={() => setTraceExpanded((v) => !v)}
                      className="flex w-full items-center justify-between text-[11px] text-[#e6cf98] py-1 cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <Wrench className="w-3 h-3" />
                        <span>真实工具调用轨迹（{liveTools.length} 步）</span>
                      </span>
                      {traceExpanded ? (
                        <ChevronUp className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" />
                      )}
                    </button>
                    {traceExpanded && (
                      <div className="mt-1.5 space-y-1.5">
                        {liveTools.map((tr, idx) => (
                          <div
                            key={`${tr.tool}-${idx}`}
                            className="rounded-lg border border-white/[0.08] bg-[#0a0e18]/80 px-2.5 py-1.5 text-[11px]"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono text-[#e6cf98]">
                                {tr.tool}
                              </span>
                              <span className="font-mono text-[10px] text-[#a5a6a1]">
                                {tr.status === "started"
                                  ? "运行中…"
                                  : `${tr.durationMs} ms · ${tr.status}`}
                              </span>
                            </div>
                            <div className="text-[#c8c9c4] mt-0.5">{tr.summary}</div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Multi-Agent 3-Role Panel Deliberation Strip */}
                {livePanelAgents.length > 0 && (
                  <div className="pt-2 border-t border-white/[0.08] space-y-2">
                    <div className="flex items-center justify-between text-[11px] text-[#e6cf98] font-medium">
                      <span className="inline-flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5" />
                        <span>三角色多 Agent 评委席会审</span>
                      </span>
                      <span className="font-mono text-[10px] text-[#a5a6a1]">
                        {livePanelAgents.length} 位专家已合议
                      </span>
                    </div>
                    <div className="grid grid-cols-1 gap-1.5">
                      {livePanelAgents.map((ag) => (
                        <div
                          key={ag.agentId}
                          className="rounded-xl border border-white/[0.08] bg-[#0b101d]/80 px-2.5 py-2 text-[11px] space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-white">
                              {ag.roleTitle}
                              <span className="ml-1.5 font-normal text-[10px] text-[#a5a6a1]">
                                · {ag.focus}
                              </span>
                            </span>
                            <span
                              className={cn(
                                "rounded-full px-1.5 py-0.5 text-[10px] font-mono",
                                ag.stance === "pass"
                                  ? "bg-emerald-500/15 text-emerald-300"
                                  : ag.stance === "challenge"
                                  ? "bg-amber-500/15 text-amber-200"
                                  : ag.stance === "gap_recorded"
                                  ? "bg-sky-500/15 text-sky-200"
                                  : "bg-indigo-500/15 text-indigo-200"
                              )}
                            >
                              置信 {ag.confidence}%
                            </span>
                          </div>
                          <div className="text-[#c8c9c4] leading-relaxed">
                            {ag.finding}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Collapsible AI Reasoning Trace */}
                {liveThinking && (
                  <div className="pt-1">
                    <ThinkingAccordion
                      title="评委席合议推理链"
                      isThinking={isStreaming}
                      durationText={
                        lastResult ? `${lastResult.totalLatencyMs}ms` : "实时"
                      }
                      steps={liveThinking
                        .split(/\n+/)
                        .map((s) => s.trim())
                        .filter(Boolean)
                        .slice(0, 6)}
                    />
                  </div>
                )}
              </div>
            )}

            {turnError && (
              <div className="rounded-xl border border-rose-400/35 bg-rose-500/12 p-3 text-xs text-rose-100 flex items-center justify-between gap-2">
                <span>{turnError}</span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    submitAnswer(answerText, pendingTurnIdRef.current || undefined)
                  }
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>重试本轮</span>
                </Button>
              </div>
            )}

            {/* Scenario-Native Quick 3-Branch Verification Chips */}
            <div className="space-y-1.5">
              <div className="text-[11px] text-[#a5a6a1]">
                一键验证不同回答触发的{uiCopy.roleTitle}追问分支（亦可直接输入任意回答）：
              </div>
              <div className="flex flex-wrap gap-1.5">
                {uiCopy.quickBranches.map((branch) => (
                  <button
                    key={branch.label}
                    type="button"
                    disabled={isStreaming}
                    onClick={() => submitAnswer(branch.text)}
                    className={cn(
                      "min-h-[36px] rounded-full border px-3 text-[11px] cursor-pointer",
                      branch.tone === "amber"
                        ? "border-amber-400/35 bg-amber-500/10 text-amber-200 hover:bg-amber-500/20"
                        : branch.tone === "emerald"
                        ? "border-emerald-400/35 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/20"
                        : "border-sky-400/35 bg-sky-500/10 text-sky-200 hover:bg-sky-500/20"
                    )}
                  >
                    {branch.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Answer Input + Submit / Cancel */}
            <div className="space-y-2">
              <textarea
                aria-label="输入你的回答"
                value={answerText}
                onChange={(e) => {
                  if (!answerText && e.target.value) {
                    answerStartSecRef.current = elapsedSec;
                  }
                  setAnswerText(e.target.value);
                }}
                rows={3}
                placeholder={uiCopy.answerPlaceholder}
                className="w-full rounded-xl border border-white/15 bg-[#090d16] px-3 py-2.5 text-sm text-white placeholder:text-[#7c808b] outline-none focus:border-[#e6cf98]"
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    variant={micActive ? "default" : "outline"}
                    size="sm"
                    className="min-h-[44px]"
                    onClick={handleToggleMic}
                  >
                    {micActive ? (
                      <MicOff className="w-4 h-4" />
                    ) : (
                      <Mic className="w-4 h-4" />
                    )}
                    <span>{micActive ? "停止收音" : "语音转写"}</span>
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="min-h-[44px]"
                    onClick={handleToggleCamera}
                  >
                    {camStatus === "active" ? (
                      <Camera className="w-4 h-4 text-emerald-300" />
                    ) : (
                      <CameraOff className="w-4 h-4 text-[#a5a6a1]" />
                    )}
                    <span>
                      {camStatus === "active"
                        ? "镜头已开"
                        : camStatus === "denied"
                        ? "视线：未测"
                        : "可选镜头"}
                    </span>
                  </Button>
                </div>

                <div className="flex items-center gap-2">
                  {isStreaming ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="min-h-[44px] border-rose-400/40 text-rose-200"
                      onClick={handleCancelStreaming}
                    >
                      <XCircle className="w-4 h-4" />
                      <span>取消</span>
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      size="sm"
                      className="min-h-[44px]"
                      disabled={!answerText.trim()}
                      onClick={() => submitAnswer()}
                    >
                      <Send className="w-4 h-4" />
                      <span>提交回答</span>
                    </Button>
                  )}
                </div>
              </div>
              {micStatusNote && (
                <p className="text-[11px] text-[#a5a6a1]">{micStatusNote}</p>
              )}
            </div>
          </div>
        </div>

        {/* Left ~65%: 16:9 Slide Presentation Stage + Fixed Bottom Controls */}
        <div className="lg:col-span-7 xl:col-span-8 lg:order-1 space-y-3">
          {currentSlide && (
            <div
              className={cn(
                isFullscreenSlide &&
                  "fixed inset-0 z-50 bg-black/92 p-4 sm:p-8 flex flex-col items-center justify-center"
              )}
            >
              <div className={cn("w-full", isFullscreenSlide && "max-w-5xl")}>
                <SlidePreviewCard
                  slide={currentSlide}
                  totalSlides={practiceCase.slides.length}
                  highlightedClaim={activeClaim}
                  isDemoSample={practiceCase.isDemoSample}
                />
              </div>
              {isFullscreenSlide && (
                <Button
                  variant="outline"
                  className="mt-4 min-h-[44px]"
                  onClick={() => setIsFullscreenSlide(false)}
                >
                  退出课件全屏
                </Button>
              )}
            </div>
          )}

          {/* Fixed Bottom Stage Control Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/[0.1] bg-[#101522]/90 px-3.5 py-2.5 backdrop-blur-xl">
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="min-h-[44px]"
                disabled={slidePage <= 1}
                onClick={() => handleChangeSlide(slidePage - 1)}
              >
                <ChevronLeft className="w-4 h-4" />
                <span>上一页</span>
              </Button>
              <span className="font-mono text-xs text-[#d6d7d2] px-1">
                第 {slidePage} / {practiceCase.slides.length} 页
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="min-h-[44px]"
                disabled={slidePage >= practiceCase.slides.length}
                onClick={() => handleChangeSlide(slidePage + 1)}
              >
                <span>下一页</span>
                <ChevronRight className="w-4 h-4" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="min-h-[44px]"
                onClick={() => setIsFullscreenSlide(true)}
                aria-label="全屏查看课件"
              >
                <Maximize2 className="w-4 h-4" />
              </Button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] text-[#a5a6a1]">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span>
                  视线：
                  {camStatus === "active"
                    ? visionTelemetry?.faceDetected
                      ? `${visionTelemetry.eyeContact}%（偏航 ${visionTelemetry.yawDeg > 0 ? "+" : ""}${visionTelemetry.yawDeg}°）`
                      : visionStatus === "loading"
                      ? "MediaPipe 加载中…"
                      : "端侧已开启"
                    : "未测（不扣内容分）"}
                  {prosodySnapshot && micActive
                    ? ` · 韵律 ${prosodySnapshot.prosodyLabel}`
                    : ""}
                  {" · "}已练 {formatClock(elapsedSec)}
                </span>
              </span>

              <Button
                type="button"
                variant="default"
                size="sm"
                className="min-h-[44px]"
                onClick={() => onFinishToReplay(lastCompletedTurnId || undefined)}
              >
                <Flag className="w-4 h-4" />
                <span>结束并查看三处联动复盘</span>
              </Button>
            </div>
          </div>

          {/* Live Edge MediaPipe 478-pt Vision HUD + Web Audio Prosody Bar when enabled */}
          {camStatus === "active" && (
            <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-emerald-400/25 bg-emerald-500/10 p-3 text-xs text-emerald-100">
              <div className="relative h-16 w-28 shrink-0 rounded-lg overflow-hidden border border-white/15 bg-black">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="h-full w-full object-cover -scale-x-100"
                />
                {visionTelemetry?.faceDetected && visionTelemetry.landmarks2D.length >= 16 && (
                  <svg
                    viewBox="0 0 1 1"
                    preserveAspectRatio="none"
                    className="absolute inset-0 h-full w-full pointer-events-none"
                  >
                    {FACE_HUD_EDGES.map(([a, b], idx) => {
                      const p1 = visionTelemetry.landmarks2D[a];
                      const p2 = visionTelemetry.landmarks2D[b];
                      if (!p1 || !p2) return null;
                      return (
                        <line
                          key={idx}
                          x1={p1.x}
                          y1={p1.y}
                          x2={p2.x}
                          y2={p2.y}
                          stroke="rgba(52,211,153,0.72)"
                          strokeWidth="0.008"
                        />
                      );
                    })}
                    {visionTelemetry.landmarks2D.map((pt, idx) => (
                      <circle
                        key={idx}
                        cx={pt.x}
                        cy={pt.y}
                        r={idx === 5 || idx === 6 ? "0.016" : "0.01"}
                        fill={idx === 5 || idx === 6 ? "#facc15" : "#34d399"}
                      />
                    ))}
                  </svg>
                )}
              </div>
              <div className="flex-1 min-w-[200px] space-y-1">
                <div className="flex flex-wrap items-center gap-2 font-semibold">
                  <span>端侧 MediaPipe 478 点视觉 + 虹膜追踪已激活</span>
                  {visionTelemetry?.faceDetected && (
                    <span className="rounded-full bg-emerald-400/20 px-2 py-0.5 font-mono text-[10px] text-emerald-200">
                      视线专注 {visionTelemetry.eyeContact}% · 偏航 {visionTelemetry.yawDeg}°
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-emerald-200/80">
                  100% 浏览器本地 WASM 推理，0 字节视频帧上云；端侧信号自动融合进三角色评委席追问决策。
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
