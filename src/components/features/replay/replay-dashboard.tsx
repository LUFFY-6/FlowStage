"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import {
  Download,
  Copy,
  Check,
  RotateCcw,
  Eye,
  AudioWaveform,
  FileDiff,
  MessageSquareQuote,
  ArrowUpRight,
  History,
  TrendingUp,
  Trash2,
  Timer,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { SpotlightCard } from "@/components/ui/spotlight-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { AnimatedCounter } from "@/components/ui/animated-counter";
import Magnet from "@/components/ui/react-bits/Magnet";
import StarBorder from "@/components/ui/react-bits/StarBorder";
import GlareHover from "@/components/ui/react-bits/GlareHover";
import { MagicBentoGrid, MagicBentoCard } from "@/components/ui/magic-bento";
import { MultitrackTimeline } from "@/components/features/replay/multitrack-timeline";
import {
  REVERSE_INTERVIEW_CARDS,
  TIMELINE_ANOMALIES,
  buildReplayMarkdownReport,
  type TimelineAnomaly,
} from "@/data/mocks/replay-mock";
import { buildGEvalRubricBreakdown } from "@/lib/algorithms/geval-rubric";
import { useFlowStage, WORKFLOW_TRACK_MAP } from "@/lib/flowstage-store";

type ReplayModalType = "gaze" | "speech" | "rewrite" | "reverse" | null;
type ModeFilter = "all" | "interview" | "defense" | "script";
type TrackFilter = "current" | "all";

export function ReplayDashboard() {
  const {
    workflowTrack,
    allReplaySessions,
    deleteReplaySession,
    triggerToast,
  } = useFlowStage();

  const [trackFilter, setTrackFilter] = useState<TrackFilter>("current");
  const [modeFilter, setModeFilter] = useState<ModeFilter>("all");
  const filteredSessions = useMemo(
    () =>
      allReplaySessions.filter((s) => {
        if (trackFilter === "current" && s.track && s.track !== workflowTrack) {
          return false;
        }
        return modeFilter === "all" || s.mode === modeFilter;
      }),
    [allReplaySessions, trackFilter, workflowTrack, modeFilter]
  );

  const [selectedSessionId, setSelectedSessionId] = useState<string>(
    allReplaySessions[0]?.id ?? ""
  );

  const activeSession = useMemo(
    () =>
      filteredSessions.find((s) => s.id === selectedSessionId) ??
      filteredSessions[0] ??
      null,
    [filteredSessions, selectedSessionId]
  );

  // Same-work growth comparison (only valid live sessions with identical source & track)
  const growthDelta = useMemo(() => {
    if (
      !activeSession?.workId ||
      activeSession.recordQuality === "insufficient" ||
      activeSession.sessionSource === "auto_demo" ||
      (activeSession.sessionSource !== "real_voice" &&
        activeSession.sessionSource !== "text_only")
    ) {
      return null;
    }
    const sameWorkSessions = allReplaySessions.filter(
      (s) =>
        s.workId === activeSession.workId &&
        s.recordQuality !== "insufficient" &&
        s.sessionSource === activeSession.sessionSource &&
        (!activeSession.track || !s.track || s.track === activeSession.track)
    );
    if (sameWorkSessions.length < 2) return null;
    const earliest = sameWorkSessions[sameWorkSessions.length - 1];
    if (earliest.id === activeSession.id) return null;
    return {
      scoreDiff: Number(
        (activeSession.summary.overallScore - earliest.summary.overallScore).toFixed(1)
      ),
      eyeDiff: Number(
        (activeSession.summary.avgEyeContact - earliest.summary.avgEyeContact).toFixed(1)
      ),
      fillerDiff:
        activeSession.summary.totalFillers - earliest.summary.totalFillers,
      totalRuns: sameWorkSessions.length,
    };
  }, [activeSession, allReplaySessions]);

  const [selectedAnomaly, setSelectedAnomaly] = useState<TimelineAnomaly>(
    activeSession?.anomalies[0] ?? TIMELINE_ANOMALIES[0]
  );
  const [openModal, setOpenModal] = useState<ReplayModalType>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    if (!activeSession) return;
    setSelectedAnomaly(activeSession.anomalies[0] ?? TIMELINE_ANOMALIES[0]);
  }, [activeSession]);

  if (!activeSession) {
    return (
      <div className="mx-auto max-w-[1520px] px-4 py-8 sm:px-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 text-xs text-fg-muted">
              <span className="h-1.5 w-1.5 rounded-full bg-[#e8d5ce]" />
              <span>FlowStage 实战多维量化复盘</span>
            </div>
            <h1 className="mt-1 font-sans text-3xl sm:text-[34px] font-bold tracking-tight text-white">
              复盘档案
            </h1>
          </div>
          <Link href="/studio">
            <Button variant="default" size="sm">
              <span>前往演练舞台开启首场实测</span>
              <ArrowUpRight className="w-4 h-4" />
            </Button>
          </Link>
        </div>

        <Card className="rounded-3xl bg-[#131118]/90 border border-white/[0.09] px-6 py-12 text-center flex flex-col items-center justify-center space-y-5">
          <div className="grid h-14 w-14 place-items-center rounded-2xl bg-white/[0.06] border border-[#e8d5ce]/25 text-[#e8d5ce]">
            <History className="w-6 h-6" />
          </div>
          <div className="space-y-1.5 max-w-lg">
            <h2 className="text-lg font-semibold text-white">
              {trackFilter === "current"
                ? `「${WORKFLOW_TRACK_MAP[workflowTrack].label}」赛道暂无实战复盘记录`
                : "当前还没有实战复盘记录"}
            </h2>
            <p className="text-xs sm:text-sm text-fg-secondary leading-relaxed">
              前往演练舞台完成一次语音或文字模拟演练后，系统会自动生成多维量化复盘档案与逐句润色建议。
            </p>
          </div>
          <div className="grid w-full max-w-3xl grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2 text-left">
            {[
              { title: "视线专注度", desc: "端侧 478 点人脸网格实时采样" },
              { title: "语速与停顿", desc: "Web Audio 基频韵律与卡顿监测" },
              { title: "口头禅频次", desc: "自动统计「然后 / 那个」等冗余词" },
              { title: "内容结构得分", desc: "G-Eval 多维评分 + AI 逐句重写" },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-3 space-y-1"
              >
                <div className="text-xs font-semibold text-[#e8d5ce]">{item.title}</div>
                <div className="text-[11px] text-fg-muted leading-relaxed">{item.desc}</div>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link href="/studio">
              <Button variant="default">
                <span>立即进入演练舞台</span>
                <ArrowUpRight className="w-4 h-4" />
              </Button>
            </Link>
            {trackFilter === "current" && allReplaySessions.length > 0 && (
              <Button
                variant="outline"
                onClick={() => {
                  setTrackFilter("all");
                  setModeFilter("all");
                }}
              >
                <span>查看全部赛道记录 ({allReplaySessions.length})</span>
              </Button>
            )}
          </div>
        </Card>
      </div>
    );
  }

  const summary = activeSession.summary;
  const radarData = activeSession.radarData;
  const timelineSamples = activeSession.timelineSamples;
  const anomalies = activeSession.anomalies;
  const rubricBreakdown = buildGEvalRubricBreakdown(activeSession);

  const handleExportMarkdown = () => {
    const markdown = buildReplayMarkdownReport(activeSession);
    const blob = new Blob([markdown], {
      type: "text/markdown;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `FlowStage-${summary.sessionTitle.slice(0, 18)}.md`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    triggerToast("已导出本场 Markdown 复盘报告");
  };

  const handleCopyQuestion = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      triggerToast("已复制反问话术");
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === id ? null : prev));
      }, 2000);
    } catch {
      triggerToast("复制失败");
    }
  };

  const scoreCircumference = 2 * Math.PI * 54;
  const scoreStrokeDashoffset =
    scoreCircumference * (1 - summary.overallScore / 100);

  return (
    <div className="mx-auto max-w-[1580px] px-4 py-6 sm:px-6 space-y-6">
      {/* Clean Header */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="flex flex-wrap items-center justify-between gap-4"
      >
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="font-sans text-3xl sm:text-[34px] font-bold tracking-tight text-white">
            复盘档案
          </h1>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#28282a] border border-white/20 px-3 py-1 text-xs text-[#e8d5ce]">
            <History className="w-3.5 h-3.5" />
            <span>共归档 {allReplaySessions.length} 场排练记录</span>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href={
              activeSession.workId
                ? `/studio?workId=${encodeURIComponent(activeSession.workId)}`
                : "/studio"
            }
          >
            <Button variant="outline" size="sm">
              <RotateCcw className="w-4 h-4 text-[#e8d5ce]" strokeWidth={1.75} />
              <span>用该作品再练一次</span>
            </Button>
          </Link>
          <Magnet padding={40} magnetStrength={3}>
            <StarBorder
              as="button"
              onClick={handleExportMarkdown}
              color="#e8d5ce"
              trailColor="#d4969e"
              radius={999}
              duration={3.8}
              sparkle
              backgroundColor="#ffffff"
              textColor="#09090b"
              className="px-4 py-2 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-4 h-4" strokeWidth={1.75} />
              <span>导出本场报告</span>
            </StarBorder>
          </Magnet>
        </div>
      </motion.div>

      {/* History Archive Selector Strip */}
      <div className="double-bezel">
        <Card className="p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-fg">
              <History className="w-4 h-4 text-[#e8d5ce]" />
              <span>历史演练记录（点击切换对应场次复盘）</span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-full bg-white/[0.05] p-1">
                {(
                  [
                    { id: "current", label: `${WORKFLOW_TRACK_MAP[workflowTrack].shortLabel}赛道` },
                    { id: "all", label: "全部赛道" },
                  ] as { id: TrackFilter; label: string }[]
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setTrackFilter(tab.id)}
                    className={`rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                      trackFilter === tab.id
                        ? "bg-[#e8d5ce] text-black font-semibold"
                        : "text-fg-secondary hover:text-fg"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
              <div className="inline-flex rounded-full bg-white/[0.05] p-1">
              {(
                [
                  { id: "all", label: "全部" },
                  { id: "interview", label: "简历面试" },
                  { id: "defense", label: "PPT 答辩" },
                  { id: "script", label: "脱稿演讲" },
                ] as { id: ModeFilter; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setModeFilter(tab.id)}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                    modeFilter === tab.id
                      ? "bg-white text-black font-semibold"
                      : "text-fg-secondary hover:text-fg"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {filteredSessions.map((session) => {
              const selected = session.id === activeSession.id;
              return (
                <GlareHover
                  key={session.id}
                  width="100%"
                  height="100%"
                  borderRadius="16px"
                  glareColor="#e8d5ce"
                  glareOpacity={0.22}
                  glareSize={40}
                >
                  <div
                    onClick={() => setSelectedSessionId(session.id)}
                    className={`group relative rounded-2xl p-3.5 cursor-pointer transition-all h-full ${
                      selected
                        ? "bg-white/[0.11] shadow-[inset_0_0_0_1.5px_rgba(255,255,255,0.65)]"
                        : "bg-white/[0.03] hover:bg-white/[0.06] shadow-[inset_0_0_0_1px_var(--border-hairline)]"
                    }`}
                  >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10.5px] text-fg-muted">
                      {session.createdAt}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <Badge
                        variant={
                          session.sessionSource === "auto_demo"
                            ? "sky"
                            : session.recordQuality === "insufficient" ||
                              session.sessionSource === "insufficient"
                            ? "amber"
                            : session.sessionSource === "real_voice" ||
                              session.sessionSource === "text_only"
                            ? "emerald"
                            : "default"
                        }
                        className="text-[10px] px-2 py-0"
                      >
                        {session.sessionSource === "auto_demo"
                          ? "自动演示"
                          : session.recordQuality === "insufficient" ||
                            session.sessionSource === "insufficient"
                          ? "数据不足"
                          : session.sessionSource === "real_voice"
                          ? "真实语音"
                          : session.sessionSource === "text_only"
                          ? "纯文字"
                          : session.isLiveRecord
                          ? "来源未确认"
                          : "示范档案"}
                      </Badge>
                      {session.isLiveRecord && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteReplaySession(session.id);
                          }}
                          className="opacity-0 group-hover:opacity-100 text-fg-muted hover:text-[#d4969e] cursor-pointer"
                          title="删除记录"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="mt-2 text-xs font-semibold text-fg line-clamp-1">
                    {session.workTitle || session.summary.sessionTitle}
                  </div>
                  <div className="mt-2 flex items-baseline justify-between">
                    <span className="font-sans text-xl font-bold tabular-nums text-white">
                      {session.recordQuality === "insufficient" ||
                      session.sessionSource === "insufficient" ||
                      session.sessionSource === "auto_demo"
                        ? "--"
                        : session.summary.overallScore.toFixed(1)}
                    </span>
                    <span className="font-mono text-[11px] text-fg-muted">
                      {session.summary.durationLabel} ·{" "}
                      {session.mode === "defense"
                        ? "答辩"
                        : session.mode === "script"
                        ? "演讲"
                        : "面试"}
                    </span>
                  </div>
                  </div>
                </GlareHover>
              );
            })}
          </div>
        </Card>
      </div>

      {/* Same-Work Growth Comparison Banner */}
      {growthDelta && (
        <div className="rounded-3xl bg-[#e8d5ce]/[0.08] border border-[#e8d5ce]/25 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs sm:text-sm text-white">
            <TrendingUp className="w-4 h-4 text-[#e8d5ce] shrink-0" />
            <span>
              作品《{activeSession.workTitle}》累计排练{" "}
              <strong className="font-mono">{growthDelta.totalRuns}</strong> 场 · 本场较首次摸底进步对比：
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-3 font-mono text-xs">
            <span className="rounded-full bg-white text-black px-3 py-1 font-semibold">
              综合分 {growthDelta.scoreDiff >= 0 ? `+${growthDelta.scoreDiff}` : growthDelta.scoreDiff}
            </span>
            <span className="rounded-full bg-white/10 text-[#e8d5ce] px-3 py-1">
              眼神 {growthDelta.eyeDiff >= 0 ? `+${growthDelta.eyeDiff}%` : `${growthDelta.eyeDiff}%`}
            </span>
            <span className="rounded-full bg-white/10 text-[#e8d5ce] px-3 py-1">
              口头禅 {growthDelta.fillerDiff <= 0 ? `${growthDelta.fillerDiff} 次` : `+${growthDelta.fillerDiff} 次`}
            </span>
          </div>
        </div>
      )}

      {/* Row 1: Visual Score Ring Card + 5D Radar Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="double-bezel lg:col-span-5">
          <SpotlightCard className="h-full p-7 gap-6">
            <div className="flex items-center justify-between gap-4">
              <div className="relative flex h-32 w-32 shrink-0 items-center justify-center">
                <svg className="h-full w-full -rotate-90" viewBox="0 0 128 128">
                  <circle
                    cx="64"
                    cy="64"
                    r="54"
                    fill="none"
                    stroke="currentColor"
                    className="text-white/[0.08]"
                    strokeWidth="8"
                  />
                  <motion.circle
                    key={activeSession.id}
                    cx="64"
                    cy="64"
                    r="54"
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth="8"
                    strokeLinecap="round"
                    strokeDasharray={scoreCircumference}
                    initial={{ strokeDashoffset: scoreCircumference }}
                    animate={{ strokeDashoffset: scoreStrokeDashoffset }}
                    transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  {activeSession.sessionSource === "auto_demo" ? (
                    <>
                      <span className="font-sans text-xl font-bold text-sky-200">
                        演示
                      </span>
                      <span className="text-[10px] text-sky-200/80">不计入成绩</span>
                    </>
                  ) : activeSession.recordQuality === "insufficient" ||
                    activeSession.sessionSource === "insufficient" ? (
                    <>
                      <span className="font-sans text-2xl font-bold text-amber-200">
                        --
                      </span>
                      <span className="text-[10px] text-amber-200/80">数据不足</span>
                    </>
                  ) : (
                    <>
                      <AnimatedCounter
                        value={summary.overallScore}
                        decimals={1}
                        className="font-sans text-3xl font-bold tabular-nums text-white"
                      />
                      <span className="text-[10px] text-fg-muted">综合得分</span>
                    </>
                  )}
                </div>
              </div>

              <div className="space-y-2.5 flex-1 min-w-0">
                <Badge
                  variant={
                    activeSession.sessionSource === "auto_demo"
                      ? "sky"
                      : activeSession.recordQuality === "insufficient"
                      ? "amber"
                      : "emerald"
                  }
                >
                  {summary.rankPercentile}
                </Badge>
                {(activeSession.recordQuality === "insufficient" ||
                  activeSession.sessionSource === "auto_demo") && (
                  <p className="text-[11px] text-amber-200/90 leading-relaxed">
                    {activeSession.telemetryMeta?.insufficientReason ||
                      "本场不计入个人实测成绩。"}
                  </p>
                )}
                {activeSession.contentAudit && (
                  <div className="rounded-xl bg-white/[0.04] border border-white/10 p-2.5 text-[11px] space-y-1">
                    <div className="text-[#e8d5ce] font-medium">
                      {activeSession.contentAudit.summaryNote}
                    </div>
                    {activeSession.contentAudit.matchedQuote && (
                      <div className="text-white/80">
                        原话依据：「{activeSession.contentAudit.matchedQuote}」
                      </div>
                    )}
                    {activeSession.contentAudit.missingEvidence.length > 0 && (
                      <div className="text-rose-200/90">
                        缺口：{activeSession.contentAudit.missingEvidence[0]}
                      </div>
                    )}
                  </div>
                )}
                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  <Link
                    href={`/studio?${new URLSearchParams({
                      ...(activeSession.track ? { track: activeSession.track } : {}),
                      ...(activeSession.questionId ? { qId: activeSession.questionId } : {}),
                      ...(activeSession.mode === "defense" ? { mode: "defense" } : {}),
                    }).toString()}`}
                    className="inline-flex items-center gap-1 rounded-full bg-white text-black hover:bg-[#e8d5ce] px-3 py-1 text-[11px] font-semibold transition-colors"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>针对本缺口再练一次</span>
                  </Link>
                  {activeSession.mode === "defense" ? (
                    <Link
                      href={`/ppt${activeSession.pptSlidePage ? `?slide=${activeSession.pptSlidePage}` : ""}`}
                      className="inline-flex items-center gap-1 rounded-full bg-white/[0.07] hover:bg-white/[0.14] border border-white/15 px-3 py-1 text-[11px] text-white transition-colors"
                    >
                      <span>回到对应 PPT 页</span>
                    </Link>
                  ) : (
                    <Link
                      href="/resume"
                      className="inline-flex items-center gap-1 rounded-full bg-white/[0.07] hover:bg-white/[0.14] border border-white/15 px-3 py-1 text-[11px] text-white transition-colors"
                    >
                      <span>去简历补充证据</span>
                    </Link>
                  )}
                </div>
                <div className="text-xs font-medium text-[#e8d5ce] truncate">
                  {summary.sessionTitle}
                </div>
                <div className="grid grid-cols-2 gap-2 pt-0.5">
                  <div className="rounded-2xl bg-white/[0.05] p-2.5">
                    <div className="text-[10px] text-fg-muted">时长</div>
                    <div className="font-mono text-sm font-semibold text-fg">
                      {summary.durationLabel}
                    </div>
                  </div>
                  <div className="rounded-2xl bg-white/[0.05] p-2.5">
                    <div className="text-[10px] text-fg-muted">上传帧数</div>
                    <div className="font-mono text-sm font-semibold text-[#e8d5ce]">
                      0 帧
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5 text-center">
              {[
                {
                  label: "眼神",
                  val:
                    activeSession.recordQuality === "insufficient" ||
                    (activeSession.telemetryMeta &&
                      !activeSession.telemetryMeta.eyeMeasured)
                      ? "未测"
                      : `${summary.avgEyeContact}%`,
                },
                {
                  label: "语速",
                  val:
                    activeSession.recordQuality === "insufficient" ||
                    (activeSession.telemetryMeta &&
                      !activeSession.telemetryMeta.speechMeasured)
                      ? "未测"
                      : `${summary.avgWpm}`,
                },
                {
                  label: "口头禅",
                  val:
                    activeSession.sessionSource === "auto_demo" ||
                    activeSession.recordQuality === "insufficient" ||
                    (activeSession.telemetryMeta &&
                      !activeSession.telemetryMeta.speechMeasured)
                      ? "未测"
                      : `${summary.totalFillers}次`,
                },
              ].map((s) => (
                <div
                  key={s.label}
                  className="rounded-2xl bg-white/[0.035] py-3"
                >
                  <div className="font-mono tabular-nums text-base font-semibold text-fg">
                    {s.val}
                  </div>
                  <div className="text-[11px] text-fg-muted mt-0.5">
                    {s.label}
                  </div>
                </div>
              ))}
            </div>
          </SpotlightCard>
        </div>

        <div className="double-bezel lg:col-span-7">
          <Card className="h-full p-6 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold tracking-tight text-fg">
                五维能力图谱
              </h2>
              <div className="flex items-center gap-3 font-mono text-[11px] text-fg-secondary">
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-white" />
                  本场
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-[#d4969e]" />
                  基准
                </span>
              </div>
            </div>

            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={radarData} outerRadius="76%">
                  <PolarGrid stroke="var(--radar-grid)" />
                  <PolarAngleAxis
                    dataKey="dimension"
                    tick={{ fill: "var(--radar-tick)", fontSize: 12 }}
                  />
                  <PolarRadiusAxis
                    angle={30}
                    domain={[0, 100]}
                    tick={false}
                    axisLine={false}
                  />
                  <Radar
                    name="基准"
                    dataKey="benchmark"
                    stroke="#d4969e"
                    fill="#d4969e"
                    fillOpacity={0.18}
                    strokeWidth={1.75}
                  />
                  <Radar
                    name="本场"
                    dataKey="score"
                    stroke="#ffffff"
                    fill="#e8d5ce"
                    fillOpacity={0.28}
                    strokeWidth={2}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "var(--tooltip-bg)",
                      borderColor: "var(--tooltip-border)",
                      borderRadius: "14px",
                      fontSize: "12px",
                    }}
                  />
                </RadarChart>
              </ResponsiveContainer>
            </div>

            {/* Structured Evidence Breakdown (Clean Consumer Presentation) */}
            <div className="mt-3 pt-3 border-t border-white/[0.07] grid grid-cols-1 sm:grid-cols-2 gap-2">
              {rubricBreakdown.slice(0, 4).map((item) => (
                <div
                  key={item.dimension}
                  className="rounded-xl bg-white/[0.03] border border-white/[0.06] px-3 py-2 space-y-0.5"
                >
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-white">
                      {item.dimension}
                    </span>
                    <span className="font-mono text-[#e8d5ce]">
                      {item.measured
                        ? `${item.score} 分 · ${item.rubricLabel}`
                        : item.rubricLabel}
                    </span>
                  </div>
                  <p className="text-[10.5px] text-fg-muted line-clamp-1">
                    {item.evidence}
                  </p>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>

      {/* PPT Defense Per-Slide Pacing Analysis (Shown when session has slideTimings) */}
      {activeSession.slideTimings && activeSession.slideTimings.length > 0 && (
        <div className="double-bezel">
          <Card className="p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Timer className="w-4 h-4 text-[#e8d5ce]" />
                <h2 className="text-base font-semibold text-fg">
                  PPT 答辩每页耗时分布（实际 vs 预算）
                </h2>
              </div>
              <span className="text-xs text-fg-muted">
                玫瑰红代表该页超出控时预算，建议精简铺垫
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {activeSession.slideTimings.map((item) => {
                const overtime = item.actualSec > item.budgetSec;
                const pct = Math.min(
                  100,
                  Math.round((item.actualSec / Math.max(item.budgetSec * 1.3, 1)) * 100)
                );
                return (
                  <div
                    key={item.page}
                    className="rounded-2xl bg-white/[0.035] p-3.5 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-fg truncate">
                        P{item.page} · {item.title}
                      </span>
                      <span
                        className={`font-mono shrink-0 ${
                          overtime ? "text-[#d4969e]" : "text-[#e8d5ce]"
                        }`}
                      >
                        {item.actualSec}s / {item.budgetSec}s
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-white/[0.08] overflow-hidden">
                      <div
                        style={{ width: `${pct}%` }}
                        className={`h-full rounded-full ${
                          overtime ? "bg-[#d4969e]" : "bg-white"
                        }`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      )}

      {/* Per-Turn Independent Q&A Audit Breakdown (P0-3) */}
      {activeSession.turnAudits && activeSession.turnAudits.length > 0 && (
        <div className="double-bezel">
          <Card className="p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <MessageSquareQuote className="w-4 h-4 text-[#e8d5ce]" />
                <h2 className="text-base font-semibold text-fg">
                  逐轮问答独立评分与复训入口（共 {activeSession.turnAudits.length} 轮）
                </h2>
              </div>
              <span className="text-xs text-fg-muted">
                每轮按实际题目独立核查相关性、论证与证据，不合并打分
              </span>
            </div>

            <div className="space-y-3">
              {activeSession.turnAudits.map((turn) => {
                const retryParams = new URLSearchParams();
                if (activeSession.track) retryParams.set("track", activeSession.track);
                if (turn.questionId) retryParams.set("qId", turn.questionId);
                if (activeSession.jobId) retryParams.set("jobId", activeSession.jobId);
                if (activeSession.workId) retryParams.set("workId", activeSession.workId);
                if (activeSession.pptSlidePage) {
                  retryParams.set("slide", String(activeSession.pptSlidePage));
                }
                const retryHref = `/studio?${retryParams.toString()}`;
                return (
                  <div
                    key={`${turn.turnIndex}-${turn.questionId}`}
                    className="rounded-2xl bg-white/[0.03] border border-white/[0.08] p-4 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="default">第 {turn.turnIndex} 轮</Badge>
                        <Badge
                          variant={
                            turn.isFabricated || turn.isOffTopic
                              ? "rose"
                              : turn.evidenceTierLabel === "有材料支持"
                              ? "emerald"
                              : "amber"
                          }
                        >
                          {turn.evidenceTierLabel}
                        </Badge>
                        <span className="font-mono text-xs font-semibold text-[#e8d5ce]">
                          {turn.score} 分（契合 {turn.relevanceScore} · 论证 {turn.argumentScore} · 证据 {turn.evidenceScore}）
                        </span>
                      </div>
                      <Link href={retryHref}>
                        <Button variant="outline" size="sm">
                          <RotateCcw className="w-3.5 h-3.5 text-[#e8d5ce]" />
                          <span>复训本题</span>
                        </Button>
                      </Link>
                    </div>

                    <div className="text-xs text-white/90">
                      <span className="text-fg-muted">考官题目：</span>
                      {turn.questionText}
                    </div>
                    <div className="text-xs text-fg-secondary rounded-xl bg-black/30 px-3 py-2 border border-white/[0.06]">
                      <span className="text-fg-muted">你的原话：</span>
                      「{turn.answerText}」
                    </div>
                    {turn.quoteSupports && (
                      <div className="text-[11.5px] text-[#e8d5ce]/90">
                        评分依据：{turn.quoteSupports}
                      </div>
                    )}
                    {turn.missingEvidence.length > 0 && (
                      <div className="text-[11.5px] text-amber-200/90">
                        补强建议：{turn.missingEvidence.join("；")}
                      </div>
                    )}
                    {turn.followUpQuestion && (
                      <div className="text-[11.5px] text-fg-muted">
                        触发追问：{turn.followUpQuestion}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      )}

      {/* Row 2: Clean Visual Multi-Track Scrubber */}
      <MultitrackTimeline
        samples={timelineSamples}
        anomalies={anomalies}
        selectedAnomalyId={selectedAnomaly.id}
        onSelectAnomaly={(anom) => {
          setSelectedAnomaly(anom);
          setOpenModal("rewrite");
        }}
      />

      {/* Row 3: 4 Refined Frosted-Glass Diagnostic Cards */}
      <MagicBentoGrid className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 pb-10">
        {/* Card 1: Gaze & Posture */}
        <MagicBentoCard
          onClick={() => setOpenModal("gaze")}
          className="group p-5 flex flex-col justify-between min-h-[228px]"
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-white/[0.12] to-white/[0.03] border border-white/[0.15] text-[#e6cf98]">
                <Eye className="w-4 h-4" strokeWidth={1.75} />
              </span>
              <span className="rounded-full bg-white/[0.05] border border-white/[0.1] px-2.5 py-0.5 text-[10px] font-mono text-[#a5a8a2]">
                视觉采样
              </span>
            </span>
            <ArrowUpRight
              className="w-4 h-4 text-[#8a8e87] group-hover:text-[#e6cf98] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all"
              strokeWidth={1.75}
            />
          </div>

          <div className="my-4 flex items-center justify-center">
            <svg viewBox="0 0 120 76" className="h-[72px] w-[120px]" aria-hidden="true">
              <defs>
                <radialGradient id="gazeGlow" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#e6cf98" stopOpacity="0.45" />
                  <stop offset="100%" stopColor="#e6cf98" stopOpacity="0" />
                </radialGradient>
              </defs>
              <circle cx="60" cy="38" r="32" fill="url(#gazeGlow)" />
              <circle cx="60" cy="38" r="28" fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth="1" strokeDasharray="3 4" />
              <circle cx="60" cy="38" r="16" fill="none" stroke="rgba(230,207,152,0.45)" strokeWidth="1" />
              <line x1="24" y1="38" x2="36" y2="38" stroke="rgba(255,255,255,0.22)" strokeWidth="1" />
              <line x1="84" y1="38" x2="96" y2="38" stroke="rgba(255,255,255,0.22)" strokeWidth="1" />
              <line x1="60" y1="6" x2="60" y2="16" stroke="rgba(255,255,255,0.22)" strokeWidth="1" />
              <line x1="60" y1="60" x2="60" y2="70" stroke="rgba(255,255,255,0.22)" strokeWidth="1" />
              <circle cx="60" cy="38" r="4.2" fill="#f4f5f2" className="transition-transform duration-500 origin-center group-hover:scale-125" />
            </svg>
          </div>

          <div>
            <h3 className="text-[15px] font-semibold tracking-tight text-[#f4f5f2] group-hover:text-[#e6cf98] transition-colors">
              眼神与姿态诊断
            </h3>
            <p className="mt-1 text-xs text-[#a5a8a2] line-clamp-1">
              {activeSession.sessionSource === "auto_demo" ||
              activeSession.recordQuality === "insufficient" ||
              (activeSession.telemetryMeta &&
                !activeSession.telemetryMeta.eyeMeasured)
                ? "未测（未开启摄像头视觉采样）"
                : `平均眼神接触率 ${summary.avgEyeContact}% · 查看偏移热区`}
            </p>
          </div>
        </MagicBentoCard>

        {/* Card 2: Speech & Fluency */}
        <MagicBentoCard
          onClick={() => setOpenModal("speech")}
          className="group p-5 flex flex-col justify-between min-h-[228px]"
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-white/[0.12] to-white/[0.03] border border-white/[0.15] text-[#e6cf98]">
                <AudioWaveform className="w-4 h-4" strokeWidth={1.75} />
              </span>
              <span className="rounded-full bg-white/[0.05] border border-white/[0.1] px-2.5 py-0.5 text-[10px] font-mono text-[#a5a8a2]">
                声学韵律
              </span>
            </span>
            <ArrowUpRight
              className="w-4 h-4 text-[#8a8e87] group-hover:text-[#e6cf98] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all"
              strokeWidth={1.75}
            />
          </div>

          <div className="my-4 flex h-[72px] items-center justify-center gap-1.5 px-2">
            {[22, 42, 68, 86, 52, 94, 34, 76, 60, 82, 46, 28].map((h, idx) => (
              <div
                key={idx}
                style={{ height: `${h}%` }}
                className={`w-1.5 rounded-full transition-all duration-300 group-hover:scale-y-110 ${
                  idx === 5 || idx === 3
                    ? "bg-gradient-to-t from-[#e6cf98]/50 to-[#f7e7bf] shadow-[0_0_10px_rgba(230,207,152,0.45)]"
                    : "bg-gradient-to-t from-white/15 to-white/65"
                }`}
              />
            ))}
          </div>

          <div>
            <h3 className="text-[15px] font-semibold tracking-tight text-[#f4f5f2] group-hover:text-[#e6cf98] transition-colors">
              语速与卡顿分析
            </h3>
            <p className="mt-1 text-xs text-[#a5a8a2] line-clamp-1">
              {activeSession.sessionSource === "auto_demo" ||
              activeSession.recordQuality === "insufficient" ||
              (activeSession.telemetryMeta &&
                !activeSession.telemetryMeta.speechMeasured)
                ? "未测（纯文字模式或未采集语音）"
                : `平均 ${summary.avgWpm} 字/分 · 赘词 ${summary.totalFillers} 次`}
            </p>
          </div>
        </MagicBentoCard>

        {/* Card 3: STAR High-Score Rewrite */}
        <MagicBentoCard
          onClick={() => setOpenModal("rewrite")}
          className="group p-5 flex flex-col justify-between min-h-[228px]"
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-white/[0.12] to-white/[0.03] border border-white/[0.15] text-[#e6cf98]">
                <FileDiff className="w-4 h-4" strokeWidth={1.75} />
              </span>
              <span className="rounded-full bg-white/[0.05] border border-white/[0.1] px-2.5 py-0.5 text-[10px] font-mono text-[#a5a8a2]">
                STAR 重构
              </span>
            </span>
            <ArrowUpRight
              className="w-4 h-4 text-[#8a8e87] group-hover:text-[#e6cf98] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all"
              strokeWidth={1.75}
            />
          </div>

          <div className="my-4 space-y-2 h-[72px] flex flex-col justify-center">
            <div className="flex items-center gap-2 rounded-xl bg-white/[0.035] border border-white/[0.08] px-3 py-1.5 text-[11px] text-[#8a8e87]">
              <span className="h-1.5 w-1.5 rounded-full bg-white/35 shrink-0" />
              <span className="truncate">口语原话 · 缺少量化指标与因果</span>
            </div>
            <div className="flex items-center gap-2 rounded-xl bg-[#e6cf98]/[0.11] border border-[#e6cf98]/32 px-3 py-1.5 text-[11px] text-[#f4e6c2] transition-transform duration-300 group-hover:translate-x-1">
              <span className="h-1.5 w-1.5 rounded-full bg-[#e6cf98] shadow-[0_0_6px_#e6cf98] shrink-0" />
              <span className="truncate font-medium">STAR 示范 · 背景 → 行动 → 实测收益</span>
            </div>
          </div>

          <div>
            <h3 className="text-[15px] font-semibold tracking-tight text-[#f4f5f2] group-hover:text-[#e6cf98] transition-colors">
              高分重构示范
            </h3>
            <p className="mt-1 text-xs text-[#a5a8a2] line-clamp-1">
              针对薄弱回答一键生成 STAR 满分话术
            </p>
          </div>
        </MagicBentoCard>

        {/* Card 4: Reverse Interview Questions */}
        <MagicBentoCard
          onClick={() => setOpenModal("reverse")}
          className="group p-5 flex flex-col justify-between min-h-[228px]"
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-white/[0.12] to-white/[0.03] border border-white/[0.15] text-[#e6cf98]">
                <MessageSquareQuote className="w-4 h-4" strokeWidth={1.75} />
              </span>
              <span className="rounded-full bg-white/[0.05] border border-white/[0.1] px-2.5 py-0.5 text-[10px] font-mono text-[#a5a8a2]">
                收尾加分
              </span>
            </span>
            <ArrowUpRight
              className="w-4 h-4 text-[#8a8e87] group-hover:text-[#e6cf98] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all"
              strokeWidth={1.75}
            />
          </div>

          <div className="my-4 flex h-[72px] flex-wrap content-center items-center gap-2">
            {[
              { no: "01", text: "业务演进" },
              { no: "02", text: "团队架构" },
              { no: "03", text: "成长路径" },
            ].map((item, idx) => (
              <span
                key={item.no}
                style={{ transitionDelay: `${idx * 40}ms` }}
                className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.05] border border-white/[0.12] px-2.5 py-1 text-[11px] text-[#e6e7e3] transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:border-[#e6cf98]/35"
              >
                <span className="font-mono text-[10px] text-[#e6cf98]">{item.no}</span>
                <span>{item.text}</span>
              </span>
            ))}
          </div>

          <div>
            <h3 className="text-[15px] font-semibold tracking-tight text-[#f4f5f2] group-hover:text-[#e6cf98] transition-colors">
              反问面试官话术
            </h3>
            <p className="mt-1 text-xs text-[#a5a8a2] line-clamp-1">
              终面/答辩收尾加分提问模板一键复制
            </p>
          </div>
        </MagicBentoCard>
      </MagicBentoGrid>

      {/* Detail Modal */}
      <Dialog
        open={openModal !== null}
        onClose={() => setOpenModal(null)}
        title={
          openModal === "gaze"
            ? "眼神与端侧姿态诊断明细"
            : openModal === "speech"
            ? "语速节奏与口头禅节点"
            : openModal === "rewrite"
            ? "原话逐字稿 vs AI 高分重构示范"
            : "高情商反问面试官话术锦囊"
        }
      >
        <div className="p-6 space-y-4">
          {(openModal === "gaze" ||
            openModal === "speech" ||
            openModal === "rewrite") && (
            <div className="flex flex-wrap gap-2 pb-2">
              {anomalies.map((anom) => (
                <button
                  key={anom.id}
                  type="button"
                  onClick={() => setSelectedAnomaly(anom)}
                  className={`rounded-full px-3.5 py-1.5 font-mono text-xs font-medium transition-all cursor-pointer ${
                    selectedAnomaly.id === anom.id
                      ? "bg-white text-black font-semibold"
                      : "bg-white/[0.06] text-fg-secondary hover:text-fg"
                  }`}
                >
                  {anom.timeLabel} · {anom.category.split("·")[0]}
                </button>
              ))}
            </div>
          )}

          {openModal === "gaze" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-2xl bg-white/[0.04] p-5 space-y-2">
                <div className="text-xs text-fg-muted">当前时间点眼神状态</div>
                <div className="text-base font-semibold text-fg">
                  {selectedAnomaly.edgeDiagnosis.eyeContact}
                </div>
              </div>
              <div className="rounded-2xl bg-white/[0.04] p-5 space-y-2">
                <div className="text-xs text-fg-muted">肢体微动作识别</div>
                <div className="text-base font-semibold text-fg">
                  {selectedAnomaly.edgeDiagnosis.postureNote}
                </div>
              </div>
            </div>
          )}

          {openModal === "speech" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-2xl bg-white/[0.04] p-5 space-y-2">
                <div className="text-xs text-fg-muted">瞬时语速诊断</div>
                <div className="text-base font-semibold text-fg">
                  {selectedAnomaly.edgeDiagnosis.speechRate}
                </div>
              </div>
              <div className="rounded-2xl bg-[#dfc2a8]/[0.08] p-5 space-y-2">
                <div className="text-xs text-[#dfc2a8]">
                  填充词 / 口头禅统计
                </div>
                <div className="text-base font-semibold text-fg">
                  {selectedAnomaly.edgeDiagnosis.fillerWords}
                </div>
              </div>
            </div>
          )}

          {openModal === "rewrite" && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-2xl bg-[#d4969e]/[0.08] p-5 space-y-2 shadow-[inset_0_0_0_1px_rgba(212,150,158,0.22)]">
                <Badge variant="rose">
                  - 原话逐字稿 ({selectedAnomaly.timeLabel})
                </Badge>
                <p className="text-sm leading-relaxed text-fg-secondary pt-1">
                  {selectedAnomaly.transcript}
                </p>
              </div>
              <div className="rounded-2xl bg-white/[0.06] p-5 space-y-2 shadow-[inset_0_0_0_1px_rgba(232,213,206,0.28)]">
                <Badge variant="sky">+ 高分重构示范</Badge>
                <p className="text-sm leading-relaxed text-fg pt-1">
                  {selectedAnomaly.highScoreRewrite}
                </p>
              </div>
            </div>
          )}

          {openModal === "reverse" && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {REVERSE_INTERVIEW_CARDS.map((card) => {
                const copied = copiedId === card.id;
                return (
                  <div
                    key={card.id}
                    className="rounded-2xl bg-white/[0.04] p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <Badge variant="sky">{card.stage}</Badge>
                        <button
                          type="button"
                          onClick={() =>
                            handleCopyQuestion(card.id, card.question)
                          }
                          className="inline-flex items-center gap-1 rounded-full bg-white/[0.08] px-2.5 py-1 text-[11px] text-fg cursor-pointer"
                        >
                          {copied ? (
                            <Check
                              className="w-3.5 h-3.5 text-[#e8d5ce]"
                              strokeWidth={1.75}
                            />
                          ) : (
                            <Copy className="w-3.5 h-3.5" strokeWidth={1.75} />
                          )}
                          <span>{copied ? "已复制" : "复制"}</span>
                        </button>
                      </div>
                      <p className="text-xs sm:text-sm font-medium leading-relaxed text-fg">
                        “{card.question}”
                      </p>
                    </div>
                    <p className="text-xs text-fg-secondary border-t border-white/[0.07] pt-2.5">
                      {card.whyItWorks}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </Dialog>
    </div>
  );
}
