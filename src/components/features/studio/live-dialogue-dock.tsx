"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Send,
  Sparkles,
  Volume2,
  Lightbulb,
  Loader2,
  ChevronRight,
  CheckCircle2,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  RotateCcw,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import type { StudioQuestion } from "@/data/mocks/studio-mock";
import type { ReplayTurnAudit } from "@/data/mocks/replay-mock";

export interface DialogueTurn {
  id: string;
  role: "examiner" | "candidate";
  text: string;
  tag?: string;
  questionId?: string;
  intent?: string;
  redFlags?: string;
  keywords?: string[];
  score?: number;
  evidenceTierLabel?: string;
  turnAudit?: ReplayTurnAudit;
  reaction?: string;
  strengths?: string[];
  gaps?: string[];
  upgradedAnswer?: string;
  timestamp: string;
}

interface LiveDialogueDockProps {
  questions: StudioQuestion[];
  currentQIdx: number;
  onSelectQuestionIndex: (idx: number) => void;
  dialogueTurns: DialogueTurn[];
  liveTranscript: string;
  onChangeTranscript: (val: string) => void;
  onSubmitTurnForFollowUp: () => void;
  isEvaluatingFollowUp: boolean;
  onSpeakText: (text: string) => void;
  onGenerateDeepPack: () => void;
  isGeneratingDeepPack: boolean;
  eyeContact: number;
  wpm: number;
  fillerCount: number;
  starScore: number;
  hasContext: boolean;
  hasAction: boolean;
  hasResult: boolean;
  stallCountdown: number | null;
  coachHintsVisible: boolean;
  onToggleCoachHints: () => void;
}

const FILLER_REGEX = /(嗯|那个|就是|然后|反正)/g;

function HighlightedCandidateText({ text }: { text: string }) {
  const parts = text.split(FILLER_REGEX);
  return (
    <>
      {parts.map((part, idx) =>
        FILLER_REGEX.test(part) ? (
          <mark
            key={idx}
            className="mx-0.5 rounded bg-[#d4969e]/28 px-1 py-0.5 text-[#ffd9de]"
            title="口头禅高频词提醒"
          >
            {part}
          </mark>
        ) : (
          <React.Fragment key={idx}>{part}</React.Fragment>
        )
      )}
    </>
  );
}

export function LiveDialogueDock({
  questions,
  currentQIdx,
  onSelectQuestionIndex,
  dialogueTurns,
  liveTranscript,
  onChangeTranscript,
  onSubmitTurnForFollowUp,
  isEvaluatingFollowUp,
  onSpeakText,
  onGenerateDeepPack,
  isGeneratingDeepPack,
  eyeContact,
  wpm,
  fillerCount,
  starScore,
  hasContext,
  hasAction,
  hasResult,
  stallCountdown,
  coachHintsVisible,
  onToggleCoachHints,
}: LiveDialogueDockProps) {
  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const [expandedDemoIds, setExpandedDemoIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [dialogueTurns.length, isEvaluatingFollowUp]);

  const toggleDemo = (id: string) => {
    setExpandedDemoIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const latestExaminerTurn = [...dialogueTurns]
    .reverse()
    .find((t) => t.role === "examiner");

  return (
    <Card className="h-full xl:h-[calc(100vh-146px)] xl:min-h-[620px] xl:max-h-[840px] flex flex-col overflow-hidden rounded-3xl bg-[#131118]/92 border border-white/[0.09]">
      {/* 1. Compact 4-Cell Real-time Telemetry Strip */}
      <div className="grid grid-cols-4 divide-x divide-white/[0.07] border-b border-white/[0.08] bg-white/[0.02] shrink-0">
        {[
          {
            label: "眼神专注",
            value: eyeContact > 0 ? `${eyeContact}%` : "未测",
            tone:
              eyeContact <= 0
                ? "text-white/55"
                : eyeContact >= 82
                ? "text-white"
                : "text-[#f0b4a8]",
          },
          {
            label: "实时语速",
            value: wpm > 0 ? `${wpm}` : "未测",
            unit: wpm > 0 ? "字/分" : "",
            tone:
              wpm <= 0
                ? "text-white/55"
                : wpm >= 145 && wpm <= 215
                ? "text-white"
                : "text-amber-200",
          },
          {
            label: "口头禅",
            value: wpm > 0 ? `${fillerCount}` : "未测",
            unit: wpm > 0 ? "次" : "",
            tone:
              wpm <= 0
                ? "text-white/55"
                : fillerCount <= 2
                ? "text-emerald-300"
                : "text-[#f0b4a8]",
          },
          {
            label: "STAR 结构",
            value: `${starScore}%`,
            tone: starScore >= 70 ? "text-[#e8d5ce]" : "text-white/80",
          },
        ].map((item) => (
          <div key={item.label} className="px-3 py-2.5 text-center">
            <div className="text-[10px] text-fg-muted">{item.label}</div>
            <div
              className={`mt-0.5 font-sans text-sm font-bold tabular-nums ${item.tone}`}
            >
              {item.value}
              {item.unit && (
                <span className="ml-0.5 text-[9.5px] font-normal text-fg-muted">
                  {item.unit}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* 2. Question Stepper Strip */}
      <div className="flex items-center justify-between gap-2 px-4 py-2.5 border-b border-white/[0.07] shrink-0">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {questions.map((q, idx) => {
            const active = idx === currentQIdx;
            return (
              <button
                key={q.id}
                type="button"
                onClick={() => onSelectQuestionIndex(idx)}
                title={q.title}
                className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-mono transition-all cursor-pointer border ${
                  active
                    ? "bg-white text-black border-white font-semibold"
                    : "bg-white/[0.03] text-fg-secondary border-white/[0.08] hover:text-white hover:bg-white/[0.08]"
                }`}
              >
                Q{idx + 1}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          disabled={isGeneratingDeepPack}
          onClick={onGenerateDeepPack}
          className="shrink-0 inline-flex items-center gap-1 rounded-full bg-[#e8d5ce]/10 hover:bg-[#e8d5ce]/20 border border-[#e8d5ce]/25 px-2.5 py-1 text-[10.5px] font-medium text-[#e8d5ce] transition-colors cursor-pointer disabled:opacity-50"
        >
          {isGeneratingDeepPack ? (
            <Loader2 className="w-3 h-3 animate-spin" />
          ) : (
            <Sparkles className="w-3 h-3" />
          )}
          <span>AI 换套深挖题</span>
        </button>
      </div>

      {/* 3. Scrollable Multi-Turn AI Dialogue Stream */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3.5">
        {dialogueTurns.map((turn) => {
          if (turn.role === "examiner") {
            const demoExpanded = Boolean(expandedDemoIds[turn.id]);
            return (
              <div key={turn.id} className="space-y-2">
                {/* Instant Scorecard & Reaction for previous candidate turn */}
                {(turn.score !== undefined || turn.reaction) && (
                  <div className="rounded-2xl bg-[#1a1623] border border-[#e8d5ce]/22 p-3 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#e8d5ce]">
                        <Sparkles className="w-3 h-3" />
                        <span>考官即时评分与短评</span>
                      </span>
                      {turn.score !== undefined && (
                        <span className="rounded-full bg-emerald-400/12 border border-emerald-400/30 px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-emerald-300">
                          {turn.score} / 100
                        </span>
                      )}
                    </div>
                    {turn.reaction && (
                      <p className="text-xs text-white/90 leading-relaxed">
                        {turn.reaction}
                      </p>
                    )}
                    {((turn.strengths && turn.strengths.length > 0) ||
                      (turn.gaps && turn.gaps.length > 0)) && (
                      <div className="flex flex-wrap gap-1.5 pt-0.5">
                        {turn.strengths?.slice(0, 2).map((s, i) => (
                          <span
                            key={`s-${i}`}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-400/10 px-2 py-0.5 text-[10.5px] text-emerald-200"
                          >
                            <CheckCircle2 className="w-3 h-3 shrink-0" />
                            <span>{s}</span>
                          </span>
                        ))}
                        {turn.gaps?.slice(0, 2).map((g, i) => (
                          <span
                            key={`g-${i}`}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#d4969e]/14 px-2 py-0.5 text-[10.5px] text-[#f7c8ce]"
                          >
                            <AlertCircle className="w-3 h-3 shrink-0" />
                            <span>{g}</span>
                          </span>
                        ))}
                      </div>
                    )}
                    {turn.upgradedAnswer && (
                      <div className="pt-1">
                        <button
                          type="button"
                          onClick={() => toggleDemo(turn.id)}
                          className="inline-flex items-center gap-1 text-[11px] text-[#e8d5ce] hover:text-white cursor-pointer"
                        >
                          <span>
                            {demoExpanded ? "收起高分口语示范" : "查看高分口语示范"}
                          </span>
                          {demoExpanded ? (
                            <ChevronUp className="w-3 h-3" />
                          ) : (
                            <ChevronDown className="w-3 h-3" />
                          )}
                        </button>
                        {demoExpanded && (
                          <p className="mt-1.5 rounded-xl bg-black/35 border border-white/[0.08] p-2.5 text-[11.5px] leading-relaxed text-[#f0dfd8]">
                            {turn.upgradedAnswer}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* Examiner Question Bubble */}
                <div className="rounded-2xl rounded-tl-md bg-white/[0.05] border border-white/[0.09] p-3.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="rounded-md bg-[#e8d5ce]/15 px-1.5 py-0.5 text-[10px] font-medium text-[#e8d5ce] shrink-0">
                        {turn.tag || "考官提问"}
                      </span>
                      <span className="text-[10px] text-fg-muted font-mono">
                        {turn.timestamp}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSpeakText(turn.text)}
                      title="重播考官语音"
                      className="inline-flex items-center gap-1 rounded-full bg-white/[0.06] hover:bg-white/[0.14] px-2 py-0.5 text-[10.5px] text-[#e8d5ce] transition-colors cursor-pointer"
                    >
                      <Volume2 className="w-3 h-3" />
                      <span>朗读</span>
                    </button>
                  </div>

                  <p className="text-[13px] leading-relaxed text-white font-medium">
                    {turn.text}
                  </p>

                  {(turn.intent || turn.redFlags) && (
                    <div className="space-y-0.5 pt-0.5 text-[10.5px]">
                      {turn.intent && (
                        <div className="text-emerald-300/90">
                          考察意图：{turn.intent}
                        </div>
                      )}
                      {turn.redFlags && (
                        <div className="text-[#f0b4a8]/90">
                          避坑提醒：{turn.redFlags}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          }

          /* Candidate Answer Bubble with Filler Word Highlighting */
          return (
            <div key={turn.id} className="flex justify-end">
              <div className="max-w-[92%] rounded-2xl rounded-tr-md bg-[#e8d5ce]/[0.12] border border-[#e8d5ce]/25 px-3.5 py-2.5 space-y-1">
                <div className="flex items-center justify-between gap-3 text-[10px] text-[#e8d5ce]/80">
                  <span>我的口述作答</span>
                  <span className="font-mono">{turn.timestamp}</span>
                </div>
                <p className="text-xs leading-relaxed text-white/95">
                  <HighlightedCandidateText text={turn.text} />
                </p>
              </div>
            </div>
          );
        })}

        {/* Thinking / Stall Rescue Banner */}
        {isEvaluatingFollowUp && (
          <div className="flex items-center gap-2 rounded-2xl bg-white/[0.04] border border-white/10 px-3.5 py-2.5 text-xs text-[#e8d5ce]">
            <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
            <span>考官正在听取你的回答要点并组织下一轮深挖追问...</span>
          </div>
        )}

        {stallCountdown !== null && (
          <div className="rounded-2xl bg-[#d4969e]/15 border border-[#d4969e]/35 px-3.5 py-2.5 text-xs text-[#ffd9de]">
            检测到停顿思考，{stallCountdown} 秒后自动浮现 3 个破冰救场关键词...
          </div>
        )}

        {coachHintsVisible &&
          latestExaminerTurn?.keywords &&
          latestExaminerTurn.keywords.length > 0 && (
            <div className="rounded-2xl bg-amber-300/[0.08] border border-amber-300/25 p-3 space-y-1.5">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-200">
                <Lightbulb className="w-3.5 h-3.5" />
                <span>AI 教练破冰救场关键词</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {latestExaminerTurn.keywords.map((kw, i) => (
                  <span
                    key={i}
                    className="rounded-full bg-amber-300/14 border border-amber-300/25 px-2.5 py-0.5 text-[11px] text-amber-100"
                  >
                    {kw}
                  </span>
                ))}
              </div>
            </div>
          )}

        <div ref={scrollEndRef} />
      </div>

      {/* 4. Bottom Live Answer Composer + Multi-Turn Follow-up Trigger */}
      <div className="border-t border-white/[0.08] bg-black/30 p-3.5 space-y-2.5 shrink-0">
        {/* Live STAR Pills + Coach Hint Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px]">
          <div className="flex items-center gap-1.5">
            <span
              className={`rounded-full px-2 py-0.5 border ${
                hasContext
                  ? "bg-emerald-400/12 border-emerald-400/30 text-emerald-300"
                  : "bg-white/[0.04] border-white/[0.08] text-fg-muted"
              }`}
            >
              {hasContext ? "✓ 场景 S" : "缺场景"}
            </span>
            <span
              className={`rounded-full px-2 py-0.5 border ${
                hasAction
                  ? "bg-emerald-400/12 border-emerald-400/30 text-emerald-300"
                  : "bg-white/[0.04] border-white/[0.08] text-fg-muted"
              }`}
            >
              {hasAction ? "✓ 行动 A" : "缺方案"}
            </span>
            <span
              className={`rounded-full px-2 py-0.5 border ${
                hasResult
                  ? "bg-emerald-400/12 border-emerald-400/30 text-emerald-300"
                  : "bg-white/[0.04] border-white/[0.08] text-fg-muted"
              }`}
            >
              {hasResult ? "✓ 量化 R" : "缺数据"}
            </span>
          </div>

          <button
            type="button"
            onClick={onToggleCoachHints}
            className="inline-flex items-center gap-1 text-[#e8d5ce] hover:text-white cursor-pointer"
          >
            <Lightbulb className="w-3 h-3" />
            <span>{coachHintsVisible ? "隐藏破冰提示" : "破冰提示"}</span>
          </button>
        </div>

        {/* Synchronized Speech-to-Text / Manual Answer Input */}
        <textarea
          rows={3}
          value={liveTranscript}
          onChange={(e) => onChangeTranscript(e.target.value)}
          placeholder="开口作答时自动同步语音转写（也可直接键入或补全思路），提交后考官将听懂漏洞并语音追问..."
          className="w-full resize-none rounded-2xl bg-white/[0.04] px-3.5 py-2.5 text-xs leading-relaxed text-white placeholder:text-fg-muted outline-none border border-white/10 focus:border-[#e8d5ce]/45"
        />

        {/* Submit Turn & Advance Actions */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            {liveTranscript.trim().length > 0 && (
              <button
                type="button"
                onClick={() => onChangeTranscript("")}
                title="清空草稿"
                className="grid h-8 w-8 place-items-center rounded-full bg-white/[0.05] hover:bg-white/[0.12] text-fg-secondary hover:text-white transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            )}
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                onSelectQuestionIndex((currentQIdx + 1) % questions.length)
              }
            >
              <span>下一大题</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Button>
          </div>

          <Button
            size="sm"
            variant="default"
            disabled={isEvaluatingFollowUp}
            onClick={onSubmitTurnForFollowUp}
          >
            {isEvaluatingFollowUp ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Send className="w-3.5 h-3.5" />
            )}
            <span>
              {isEvaluatingFollowUp ? "考官思考中..." : "提交本轮 · 触发 AI 追问"}
            </span>
          </Button>
        </div>
      </div>
    </Card>
  );
}
