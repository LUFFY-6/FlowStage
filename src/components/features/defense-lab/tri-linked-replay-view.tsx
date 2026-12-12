"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  FileText,
  Loader2,
  MessageSquareText,
  Pencil,
  RotateCcw,
  Send,
  Share2,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { SlidePreviewCard } from "./slide-preview-card";
import { useFlowStage } from "@/lib/flowstage-store";
import { buildRetakeComparison } from "@/lib/practice-case/claim-auditor";
import {
  SCENARIO_UI_COPY,
  type PracticeCase,
  type PracticeFinding,
  type PracticeTurn,
  type RetakeComparison,
} from "@/lib/practice-case/types";
import type { JudgeTurnStructuredResult } from "@/lib/agent/bounded-judge-runner";
import { cn } from "@/lib/utils";

interface TriLinkedReplayViewProps {
  practiceCase: PracticeCase;
  initialFindingId?: string | null;
  initialTurnId?: string | null;
  onUpdateCase: (next: PracticeCase) => void;
  onBackToAudit: () => void;
  onBackToStage: (claimId?: string) => void;
}

function formatSec(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
}

export function TriLinkedReplayView({
  practiceCase,
  initialFindingId,
  initialTurnId,
  onUpdateCase,
  onBackToAudit,
  onBackToStage,
}: TriLinkedReplayViewProps) {
  const { aiConfig, triggerToast } = useFlowStage();
  const uiCopy = SCENARIO_UI_COPY[practiceCase.scenario];

  // Single selected event drives all 3 views: Slide, Answer Timeline, Original Evidence
  const topFindings = useMemo(
    () => practiceCase.findings.slice(0, 3),
    [practiceCase.findings]
  );

  const [selectedFindingId, setSelectedFindingId] = useState<string>(
    initialFindingId ||
      (initialTurnId
        ? practiceCase.findings.find((f) => f.turnId === initialTurnId)?.findingId
        : undefined) ||
      practiceCase.findings[0]?.findingId ||
      ""
  );
  const [selectedTurnId, setSelectedTurnId] = useState<string>(
    initialTurnId ||
      practiceCase.turns[practiceCase.turns.length - 1]?.turnId ||
      ""
  );
  const [mobileTab, setMobileTab] = useState<"answer" | "slide" | "evidence">("answer");
  const [tabletShowSlide, setTabletShowSlide] = useState(true);
  const [tabletShowEvidence, setTabletShowEvidence] = useState(true);

  // Editable transcript state (Section 5.4: speech transcript is user-correctable)
  const [editingTranscriptTurnId, setEditingTranscriptTurnId] = useState<string | null>(null);
  const [transcriptDraft, setTranscriptDraft] = useState("");

  // 60-second single-gap retake modal state
  const [retakeOpen, setRetakeOpen] = useState(false);
  const [retakeAnswer, setRetakeAnswer] = useState("");
  const [retakeSubmitting, setRetakeSubmitting] = useState(false);
  const [retakeSecLeft, setRetakeSecLeft] = useState(60);

  // Teacher light review share snapshot state
  const [teacherNote, setTeacherNote] = useState("");
  const [shareCopied, setShareCopied] = useState(false);

  const activeFinding: PracticeFinding | null = useMemo(() => {
    const byId = practiceCase.findings.find((f) => f.findingId === selectedFindingId);
    if (byId) return byId;
    return practiceCase.findings[0] ?? null;
  }, [practiceCase.findings, selectedFindingId]);

  const activeTurn: PracticeTurn | null = useMemo(() => {
    if (activeFinding) {
      const linked = practiceCase.turns.find((t) => t.turnId === activeFinding.turnId);
      if (linked) return linked;
    }
    return (
      practiceCase.turns.find((t) => t.turnId === selectedTurnId) ??
      practiceCase.turns[practiceCase.turns.length - 1] ??
      null
    );
  }, [activeFinding, practiceCase.turns, selectedTurnId]);

  const activeClaim = useMemo(() => {
    const claimId = activeFinding?.claimId || activeTurn?.claimId;
    return (
      practiceCase.claims.find((c) => c.claimId === claimId) ??
      practiceCase.claims.find(
        (c) => c.slidePage === (activeFinding?.slidePage || activeTurn?.slidePage || 5)
      ) ??
      practiceCase.claims[0] ??
      null
    );
  }, [activeFinding, activeTurn, practiceCase.claims]);

  const activeSlide = useMemo(() => {
    const targetPage =
      activeFinding?.slidePage ?? activeTurn?.slidePage ?? activeClaim?.slidePage ?? 1;
    return (
      practiceCase.slides.find((s) => s.page === targetPage) ??
      practiceCase.slides[0] ??
      null
    );
  }, [activeFinding, activeTurn, activeClaim, practiceCase.slides]);

  const linkedAnchors = useMemo(() => {
    const ids = new Set<string>([
      ...(activeFinding?.evidenceIds ?? []),
      ...(activeTurn?.evidenceIds ?? []),
      ...(activeClaim?.evidenceIds ?? []),
    ]);
    const matched = practiceCase.anchors.filter((a) => ids.has(a.anchorId));
    return matched.length > 0 ? matched : practiceCase.anchors.slice(0, 2);
  }, [activeFinding, activeTurn, activeClaim, practiceCase.anchors]);

  const activeRetake: RetakeComparison | null = useMemo(() => {
    if (!activeFinding) return practiceCase.retakes[practiceCase.retakes.length - 1] ?? null;
    const forFinding = practiceCase.retakes.filter(
      (r) => r.findingId === activeFinding.findingId
    );
    return forFinding[forFinding.length - 1] ?? null;
  }, [activeFinding, practiceCase.retakes]);

  const handleSelectFinding = (f: PracticeFinding) => {
    setSelectedFindingId(f.findingId);
    setSelectedTurnId(f.turnId);
  };

  const handleSelectTurn = (t: PracticeTurn) => {
    setSelectedTurnId(t.turnId);
    const matchedFinding = practiceCase.findings.find((f) => f.turnId === t.turnId);
    if (matchedFinding) setSelectedFindingId(matchedFinding.findingId);
  };

  const handleConfirmDraftRewrite = (turnId: string) => {
    onUpdateCase({
      ...practiceCase,
      turns: practiceCase.turns.map((t) =>
        t.turnId === turnId ? { ...t, rewriteConfirmed: true } : t
      ),
      updatedAt: new Date().toISOString(),
    });
    triggerToast("已确认采纳诚实改写草稿（原答仍完整保留）");
  };

  const handleSaveTranscriptEdit = (turnId: string) => {
    const clean = transcriptDraft.trim();
    if (!clean) return;
    onUpdateCase({
      ...practiceCase,
      turns: practiceCase.turns.map((t) =>
        t.turnId === turnId ? { ...t, userAnswer: clean } : t
      ),
      updatedAt: new Date().toISOString(),
    });
    setEditingTranscriptTurnId(null);
    triggerToast("已保存校正后的回答转写文本");
  };

  const openRetakeDrawer = () => {
    setRetakeSecLeft(60);
    setRetakeAnswer("");
    setRetakeOpen(true);
  };

  const handleRunSingleGapRetake = async (overrideAnswer?: string) => {
    const answer = (overrideAnswer ?? retakeAnswer).trim();
    if (!answer || retakeSubmitting || !activeTurn || !activeFinding) return;
    if (overrideAnswer) setRetakeAnswer(overrideAnswer);

    setRetakeSubmitting(true);
    const turnId = `retake-turn-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;

    try {
      const res = await fetch("/api/judge-turn", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          turnId,
          practiceCase,
          claimId: activeFinding.claimId,
          slidePage: activeFinding.slidePage,
          question: activeTurn.question,
          userAnswer: answer,
          apiKey: aiConfig.apiKey || undefined,
          baseUrl: aiConfig.baseUrl || undefined,
          model: aiConfig.model || undefined,
          allowServerFallback: true,
          enablePiiGuard: true,
        }),
      });

      if (!res.ok || !res.body) throw new Error(`HTTP ${res.status}`);
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buf = "";
      let ev = "";
      let doneRes: JudgeTurnStructuredResult | null = null;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        const lines = buf.split("\n");
        buf = lines.pop() || "";
        for (const line of lines) {
          if (line.startsWith("event:")) ev = line.slice(6).trim();
          else if (line.startsWith("data:") && ev === "turn_done") {
            try {
              doneRes = JSON.parse(line.slice(5).trim()) as JudgeTurnStructuredResult;
            } catch {
              // ignore
            }
          }
        }
      }

      if (!doneRes) throw new Error("未收到复练核验结果");

      const retakeTurn: PracticeTurn = {
        turnId: doneRes.turnId,
        caseId: practiceCase.id,
        roundIndex: practiceCase.turns.length + 1,
        claimId: activeFinding.claimId,
        question: activeTurn.question,
        rubricKey: activeTurn.rubricKey,
        userAnswer: answer,
        draftRewrite: doneRes.recommendedRewrite,
        rewriteConfirmed: false,
        startTimeSec: activeTurn.endTimeSec + 5,
        endTimeSec: activeTurn.endTimeSec + 25,
        slidePage: activeFinding.slidePage,
        slideDwellSec: 20,
        nextAction: doneRes.nextAction,
        reasonCode: doneRes.reasonCode,
        businessSummary: doneRes.businessSummary,
        followUpQuestion: doneRes.question,
        evidenceIds: doneRes.evidenceIds,
        missingFields: doneRes.missingFields,
        scores: doneRes.scores,
        toolTrace: doneRes.toolTrace,
        sourceMode: doneRes.sourceMode,
        sourceLabel: doneRes.sourceLabel,
        inputMode: "text_only",
        cameraMeasured: false,
        voiceMeasured: false,
        materialVersion: activeTurn.materialVersion,
        rubricVersion: activeTurn.rubricVersion,
        createdAt: new Date().toLocaleTimeString("zh-CN", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        }),
        isDemoRecord: practiceCase.isDemoSample,
      };

      const comparison = buildRetakeComparison({
        finding: activeFinding,
        baseTurn: activeTurn,
        retakeTurn,
      });

      const nextStatus: PracticeFinding["status"] =
        comparison.unchangedGapDimensions.length === 0
          ? "resolved"
          : comparison.improvedDimensions.length > 0
          ? "partially_improved"
          : "open";

      onUpdateCase({
        ...practiceCase,
        currentProgress: "retake_done",
        turns: [...practiceCase.turns, retakeTurn],
        findings: practiceCase.findings.map((f) =>
          f.findingId === activeFinding.findingId ? { ...f, status: nextStatus } : f
        ),
        retakes: [...practiceCase.retakes, comparison],
        updatedAt: new Date().toISOString(),
      });

      setRetakeOpen(false);
      triggerToast("60 秒单缺口复练完成，已生成同题对照结果");
    } catch {
      triggerToast("复练请求失败，你的输入已保留，请重试");
    } finally {
      setRetakeSubmitting(false);
    }
  };

  const handleCopyTeacherSnapshot = async () => {
    if (!activeFinding || !activeTurn) return;
    const lines = [
      `# FlowStage 教师轻评阅单（匿名）`,
      `- 场景：${practiceCase.roleTitle}（${practiceCase.isDemoSample ? "示例样例" : "学生实测"}）`,
      `- 定位：课件第 ${activeFinding.slidePage} 页 · 回答时段 ${formatSec(activeFinding.startTimeSec)}–${formatSec(activeFinding.endTimeSec)}`,
      `- 缺口结论：${activeFinding.title}`,
      `- 学生首轮原答：${activeTurn.userAnswer}`,
      `- 对应报告原文：${linkedAnchors.map((a) => `${a.docTitle} P${a.pageOrSlide}：「${a.excerpt.slice(0, 140)}」`).join(" / ")}`,
      ...(activeRetake
        ? [
            `- 60 秒复练改述：${activeRetake.afterAnswer}`,
            `- 同题前后对照：${activeRetake.verdictSummary}`,
          ]
        : []),
      `- 教师点评：${teacherNote.trim() || "（待指导教师填写一句按评分项点评）"}`,
    ];
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setShareCopied(true);
      triggerToast("已复制匿名教师轻评阅单，可直接发送给指导教师");
      window.setTimeout(() => setShareCopied(false), 2500);
    } catch {
      triggerToast("复制失败，请手动选中复制");
    }
  };

  if (!activeTurn && practiceCase.findings.length === 0) {
    return (
      <div className="rounded-2xl border border-white/10 bg-[#0f1421]/85 p-8 text-center space-y-4">
        <h3 className="text-base font-semibold text-white">本场尚无演练问答记录</h3>
        <p className="text-xs text-[#a5a6a1]">
          请先在演练舞台完成一轮回答，即可解锁「课件页 × 回答时间轴 × 报告原文」三处联动复盘与 60 秒单缺口复练。
        </p>
        <Button className="min-h-[44px]" onClick={() => onBackToStage()}>
          <span>前往演练舞台作答</span>
          <ArrowRight className="w-4 h-4" />
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Top Bar: Top-3 Highest Priority Improvement Points */}
      <div className="rounded-2xl border border-white/[0.1] bg-[#0f1421]/90 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm sm:text-base font-semibold text-white">
                三处联动复盘 · 最高优先级改进点（Top {topFindings.length}）
              </h2>
              {practiceCase.isDemoSample && (
                <span className="rounded-full bg-amber-500/18 border border-amber-400/40 px-2.5 py-0.5 text-[10px] font-semibold text-amber-200">
                  示例档案
                </span>
              )}
            </div>
            <p className="text-[11px] text-[#a5a6a1] mt-0.5">
              点击任意一条复盘意见，同步定位「课件页」「回答时间点」与「报告原文依据」，并可 1 步发起 60 秒单缺口复练
            </p>
          </div>
          {activeFinding && (
            <Button
              size="sm"
              className="min-h-[44px]"
              onClick={openRetakeDrawer}
            >
              <RotateCcw className="w-4 h-4" />
              <span>只重练这题（60 秒）</span>
            </Button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
          {topFindings.map((f, idx) => {
            const selected = activeFinding?.findingId === f.findingId;
            return (
              <button
                key={f.findingId}
                type="button"
                onClick={() => handleSelectFinding(f)}
                className={cn(
                  "rounded-2xl border p-3 text-left transition-all cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-[#e6cf98]",
                  selected
                    ? "border-[#e6cf98]/65 bg-[#e6cf98]/12 shadow-[0_10px_28px_rgba(0,0,0,0.35)]"
                    : "border-white/[0.09] bg-white/[0.025] hover:border-white/22 hover:bg-white/[0.05]"
                )}
              >
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-mono font-bold text-[#e6cf98]">
                    #{idx + 1} · 课件 P{f.slidePage} · {formatSec(f.startTimeSec)}
                  </span>
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-[10px] font-semibold",
                      f.status === "resolved"
                        ? "bg-emerald-500/20 text-emerald-200"
                        : f.status === "partially_improved"
                        ? "bg-sky-500/20 text-sky-200"
                        : "bg-amber-500/20 text-amber-200"
                    )}
                  >
                    {f.status === "resolved"
                      ? "已闭环"
                      : f.status === "partially_improved"
                      ? "表达已改善 · 仍缺基线"
                      : "待补证/复练"}
                  </span>
                </div>
                <div className="mt-1.5 text-xs font-semibold text-white line-clamp-2 leading-snug">
                  {f.title}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Same-Question Retake Diff Card (Appears immediately after 60s retake completes!) */}
      {activeRetake && (
        <div className="rounded-2xl border border-emerald-400/35 bg-gradient-to-br from-emerald-500/[0.09] via-[#101829]/95 to-amber-500/[0.07] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-white">
              <Sparkles className="w-4 h-4 text-[#e6cf98]" />
              <span>同题 60 秒复练前后对照（同材料版本 · 同评分表）</span>
            </div>
            <span className="font-mono text-[11px] text-[#c8c9c4]">
              复练时间 {activeRetake.createdAt}
            </span>
          </div>

          <p className="text-xs text-[#e6e7e3] leading-relaxed">
            {activeRetake.verdictSummary}
          </p>

          <div className="flex flex-wrap gap-2">
            {activeRetake.improvedDimensions.map((dim) => (
              <span
                key={dim}
                className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 px-3 py-1 text-xs font-semibold text-emerald-200"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>已改善：{dim}</span>
              </span>
            ))}
            {activeRetake.unchangedGapDimensions.map((gap) => (
              <span
                key={gap}
                className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 border border-amber-400/45 px-3 py-1 text-xs font-semibold text-amber-200"
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>仍不足：{gap}</span>
              </span>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl border border-white/10 bg-[#0b101b]/85 p-3 space-y-1">
              <div className="text-[11px] text-[#a5a6a1] flex items-center justify-between">
                <span>首轮原答</span>
                <span className="font-mono">
                  证据 {activeRetake.beforeScores.evidence}/4 · 准确性{" "}
                  {activeRetake.beforeScores.accuracy}/4 · 结构{" "}
                  {activeRetake.beforeScores.expression}/4
                </span>
              </div>
              <p className="text-[#d6d7d2] leading-relaxed">{activeRetake.beforeAnswer}</p>
            </div>
            <div className="rounded-xl border border-emerald-400/30 bg-[#0b101b]/90 p-3 space-y-1">
              <div className="text-[11px] text-emerald-300 flex items-center justify-between">
                <span>本次 60 秒复练回答</span>
                <span className="font-mono">
                  证据 {activeRetake.afterScores.evidence}/4 · 准确性{" "}
                  {activeRetake.afterScores.accuracy}/4 · 结构{" "}
                  {activeRetake.afterScores.expression}/4
                </span>
              </div>
              <p className="text-white leading-relaxed">{activeRetake.afterAnswer}</p>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Tab Switcher (390px: 回答 / 课件 / 依据, preserves active selection) */}
      <div className="flex items-center gap-2 lg:hidden">
        <div className="inline-flex w-full rounded-2xl bg-white/[0.05] border border-white/10 p-1">
          {(
            [
              { id: "answer", label: "回答时间轴" },
              { id: "slide", label: `课件 P${activeSlide?.page ?? 1}` },
              { id: "evidence", label: `报告依据 (${linkedAnchors.length})` },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setMobileTab(t.id)}
              className={cn(
                "flex-1 min-h-[44px] rounded-xl text-xs font-semibold transition-colors cursor-pointer",
                mobileTab === t.id
                  ? "bg-[#e6cf98] text-[#141516]"
                  : "text-[#c8c9c4]"
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tablet Panel Expanders (1024/768: Timeline pinned, Slide & Evidence toggleable) */}
      <div className="hidden lg:flex xl:hidden items-center gap-2 justify-end">
        <Button
          variant="outline"
          size="sm"
          onClick={() => setTabletShowSlide((v) => !v)}
        >
          {tabletShowSlide ? "折叠课件面板" : "展开课件面板"}
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setTabletShowEvidence((v) => !v)}
        >
          {tabletShowEvidence ? "折叠依据面板" : "展开依据面板"}
        </Button>
      </div>

      {/* Synchronized 3-Column Tri-Linked Body */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        {/* Column 1: Synchronized Slide / Material Preview */}
        <div
          className={cn(
            "xl:col-span-4 space-y-3",
            mobileTab === "slide" ? "block" : "hidden",
            tabletShowSlide ? "lg:block" : "lg:hidden",
            "xl:block"
          )}
        >
          <div className="rounded-2xl border border-white/[0.1] bg-[#0f1421]/85 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#e6cf98]">
                {uiCopy.slidePanelTitle} · 第 {activeSlide?.page ?? 1} 页
              </span>
              {activeTurn?.slideDwellSec && (
                <span className="font-mono text-[11px] text-[#a5a6a1]">
                  停留 {activeTurn.slideDwellSec} 秒
                </span>
              )}
            </div>
            {activeSlide && (
              <SlidePreviewCard
                slide={activeSlide}
                totalSlides={practiceCase.slides.length}
                highlightedClaim={activeClaim}
                isDemoSample={practiceCase.isDemoSample}
                compact
              />
            )}
            <div className="flex items-center justify-between pt-1">
              <span className="text-[11px] text-[#a5a6a1]">
                主张状态已与回答、报告同步锚定
              </span>
              <button
                type="button"
                onClick={onBackToAudit}
                className="text-[11px] font-medium text-[#e6cf98] hover:underline cursor-pointer"
              >
                回到材料体检表 →
              </button>
            </div>
          </div>
        </div>

        {/* Column 2: Answer Timeline & Draft Rewrite (Pinned on Tablet) */}
        <div
          className={cn(
            "xl:col-span-4 space-y-3",
            mobileTab === "answer" ? "block" : "hidden lg:block"
          )}
        >
          <div className="rounded-2xl border border-white/[0.1] bg-[#0f1421]/85 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold text-[#e6cf98] flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                <span>② 回答时间轴与逐轮测量状态</span>
              </h3>
              <span className="text-[11px] text-[#a5a6a1]">
                共 {practiceCase.turns.length} 轮
              </span>
            </div>

            <div className="space-y-2 max-h-[260px] overflow-y-auto pr-1">
              {practiceCase.turns.map((turn) => {
                const isSel = activeTurn?.turnId === turn.turnId;
                return (
                  <article
                    key={turn.turnId}
                    onClick={() => handleSelectTurn(turn)}
                    className={cn(
                      "rounded-xl border p-3 transition-all cursor-pointer",
                      isSel
                        ? "border-[#e6cf98]/55 bg-[#e6cf98]/10"
                        : "border-white/10 bg-white/[0.025] hover:border-white/20"
                    )}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <span className="font-mono font-semibold text-white">
                        第 {turn.roundIndex} 轮 · {formatSec(turn.startTimeSec)}–
                        {formatSec(turn.endTimeSec)} · 课件 P{turn.slidePage}
                      </span>
                      <span className="font-mono text-[#e6cf98]">
                        证据 {turn.scores.evidence} · 准确 {turn.scores.accuracy} · 结构{" "}
                        {turn.scores.expression}
                      </span>
                    </div>

                    {editingTranscriptTurnId === turn.turnId ? (
                      <div
                        className="mt-2 space-y-2"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <textarea
                          value={transcriptDraft}
                          onChange={(e) => setTranscriptDraft(e.target.value)}
                          rows={3}
                          className="w-full rounded-lg border border-white/15 bg-[#090d16] p-2 text-xs text-white"
                        />
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            onClick={() => handleSaveTranscriptEdit(turn.turnId)}
                          >
                            保存纠正
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setEditingTranscriptTurnId(null)}
                          >
                            取消
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="mt-1.5 flex items-start justify-between gap-2">
                        <p className="text-xs text-[#e6e7e4] leading-relaxed">
                          「{turn.userAnswer}」
                        </p>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setEditingTranscriptTurnId(turn.turnId);
                            setTranscriptDraft(turn.userAnswer);
                          }}
                          title="纠正语音转写文本"
                          className="shrink-0 p-1 text-[#a5a6a1] hover:text-white cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}

                    <div className="mt-2 flex flex-wrap gap-1.5 text-[10px] text-[#a5a6a1]">
                      <span className="rounded bg-white/[0.06] px-1.5 py-0.5">
                        视线：{turn.cameraMeasured ? "已测" : "未测"}
                      </span>
                      <span className="rounded bg-white/[0.06] px-1.5 py-0.5">
                        语音：{turn.voiceMeasured ? "已转写" : "纯文字/未测"}
                      </span>
                      <span className="rounded bg-white/[0.06] px-1.5 py-0.5">
                        来源：{turn.sourceLabel}
                      </span>
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Honest Rewrite Draft (User must confirm before write-back) */}
            {activeTurn?.draftRewrite && (
              <div className="rounded-xl border border-sky-400/30 bg-sky-500/10 p-3 space-y-2">
                <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-sky-200">
                  <span className="inline-flex items-center gap-1">
                    <MessageSquareText className="w-3.5 h-3.5" />
                    <span>可诚实改写草稿（确认后写入，不覆盖原答）</span>
                  </span>
                </div>
                <p className="text-xs text-white leading-relaxed">
                  {activeTurn.draftRewrite}
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    size="sm"
                    variant={activeTurn.rewriteConfirmed ? "outline" : "default"}
                    className="min-h-[40px]"
                    onClick={() => handleConfirmDraftRewrite(activeTurn.turnId)}
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>
                      {activeTurn.rewriteConfirmed ? "已确认采纳此改写" : "确认采纳草稿"}
                    </span>
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="min-h-[40px]"
                    onClick={openRetakeDrawer}
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>用这句复练 60 秒</span>
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Column 3: Synchronized Original Material Evidence + Action & Teacher Share */}
        <div
          className={cn(
            "xl:col-span-4 space-y-3",
            mobileTab === "evidence" ? "block" : "hidden",
            tabletShowEvidence ? "lg:block" : "lg:hidden",
            "xl:block"
          )}
        >
          <div className="rounded-2xl border border-white/[0.1] bg-[#0f1421]/85 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold text-[#e6cf98] flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5" />
                <span>{uiCopy.sourcePanelTitle}</span>
              </h3>
              <span className="text-[11px] text-[#a5a6a1]">
                {linkedAnchors.length} 处锚点
              </span>
            </div>

            {activeFinding && activeFinding.missingFields.length > 0 && (
              <div className="rounded-xl border border-amber-400/35 bg-amber-500/12 p-3 space-y-1.5 text-xs">
                <div className="font-semibold text-amber-200 flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>待补证字段</span>
                </div>
                <ul className="list-disc pl-4 text-amber-100/90 space-y-0.5 text-[11px]">
                  {activeFinding.missingFields.map((mf) => (
                    <li key={mf}>{mf}</li>
                  ))}
                </ul>
                <div className="pt-1 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={onBackToAudit}
                    className="inline-flex items-center gap-1 rounded-lg bg-amber-400/20 border border-amber-300/40 px-2.5 py-1 text-[11px] font-medium text-amber-100 hover:bg-amber-400/30 cursor-pointer"
                  >
                    <Upload className="w-3 h-3" />
                    <span>去补充报告材料</span>
                  </button>
                  <button
                    type="button"
                    onClick={openRetakeDrawer}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#e6cf98] px-2.5 py-1 text-[11px] font-semibold text-[#141516] hover:bg-[#f0ddad] cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>改措辞并复练这题</span>
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-2.5">
              {linkedAnchors.map((anc) => (
                <div
                  key={anc.anchorId}
                  className="rounded-xl border border-[#e6cf98]/30 bg-[#141c2e]/95 p-3 space-y-1.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <span className="font-semibold text-white">
                      {anc.docTitle} · 第 {anc.pageOrSlide} 页
                    </span>
                    <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px] text-[#e6cf98]">
                      {anc.anchorId}
                    </span>
                  </div>
                  <p className="text-xs text-[#e5e7eb] leading-relaxed whitespace-pre-wrap">
                    {anc.excerpt}
                  </p>
                </div>
              ))}
            </div>

            {/* Teacher Light Review Share Card (Section 8.1) */}
            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3 space-y-2">
              <div className="flex items-center justify-between text-[11px] font-semibold text-white">
                <span className="inline-flex items-center gap-1.5">
                  <Share2 className="w-3.5 h-3.5 text-[#e6cf98]" />
                  <span>教师轻评阅共享（匿名单题对照）</span>
                </span>
              </div>
              <input
                type="text"
                value={teacherNote}
                onChange={(e) => setTeacherNote(e.target.value)}
                placeholder="可选：教师按评分项留一句点评（如：准确交代 70ms 边界，下周补测基线）"
                className="w-full rounded-lg border border-white/12 bg-[#090d16] px-2.5 py-2 text-xs text-white outline-none focus:border-[#e6cf98]"
              />
              <Button
                variant="outline"
                size="sm"
                className="w-full min-h-[42px]"
                onClick={handleCopyTeacherSnapshot}
              >
                {shareCopied ? <Check className="w-4 h-4 text-emerald-300" /> : <Copy className="w-4 h-4" />}
                <span>{shareCopied ? "已复制匿名轻评阅单" : "复制单题原答+原文+复练共享单"}</span>
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* 60-Second Single-Gap Retake Modal */}
      {retakeOpen && activeFinding && activeTurn && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
          onClick={() => !retakeSubmitting && setRetakeOpen(false)}
        >
          <div
            className="w-full max-w-xl rounded-3xl border border-[#e6cf98]/35 bg-[#101624] p-5 sm:p-6 text-white shadow-[0_28px_80px_rgba(0,0,0,0.8)] space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-1.5 rounded-full bg-[#e6cf98]/15 border border-[#e6cf98]/40 px-2.5 py-0.5 text-[11px] font-semibold text-[#f3e3b8]">
                  <Clock className="w-3 h-3" />
                  <span>60 秒单缺口复练 · 仅对比同题同评分项</span>
                </div>
                <h3 className="mt-2 text-base font-bold text-white">
                  {activeFinding.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setRetakeOpen(false)}
                className="p-2 rounded-full bg-white/[0.06] hover:bg-white/[0.12] cursor-pointer"
                aria-label="关闭复练弹窗"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#0a0f1a] p-3 text-xs space-y-1.5">
              <div className="text-[#a5a6a1]">原题（保持完全一致）：</div>
              <div className="text-white font-medium">{activeTurn.question}</div>
              <div className="text-[11px] text-amber-200 pt-1">
                首轮原答：「{activeTurn.userAnswer}」
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#c8c9c4]">输入改进后的回答（建议交代原文条件与未测边界）：</span>
                <span className="font-mono text-[#e6cf98]">{retakeSecLeft}s</span>
              </div>
              <textarea
                aria-label="60 秒复练回答输入框"
                value={retakeAnswer}
                onChange={(e) => setRetakeAnswer(e.target.value)}
                rows={4}
                placeholder={uiCopy.retakePlaceholder}
                className="w-full rounded-xl border border-white/15 bg-[#090d16] p-3 text-sm text-white outline-none focus:border-[#e6cf98]"
              />
              <button
                type="button"
                disabled={retakeSubmitting}
                onClick={() => setRetakeAnswer(uiCopy.retakeExampleText)}
                className="text-[11px] text-[#e6cf98] hover:underline cursor-pointer text-left"
              >
                {uiCopy.retakeExampleLabel}：「{uiCopy.retakeExampleText.slice(0, 56)}…」
              </button>
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <Button
                variant="ghost"
                className="min-h-[44px]"
                disabled={retakeSubmitting}
                onClick={() => setRetakeOpen(false)}
              >
                取消
              </Button>
              <Button
                className="min-h-[44px]"
                disabled={!retakeAnswer.trim() || retakeSubmitting}
                onClick={() => handleRunSingleGapRetake()}
              >
                {retakeSubmitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
                <span>提交复练并生成同题对照</span>
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
