"use client";

import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Eye,
  Gauge,
  MessageSquareWarning,
  Lightbulb,
  StopCircle,
  Timer,
  Sparkles,
  Settings2,
  Volume2,
  ArrowRight,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { StudioQuestion } from "@/data/mocks/studio-mock";

interface TelemetryTowerProps {
  questions: StudioQuestion[];
  currentIndex: number;
  currentQuestion: StudioQuestion;
  onSelectQuestionIndex: (idx: number) => void;
  eyeContact: number;
  wpm: number;
  fillerCount: number;
  audioLevel: number;
  onIncrementFiller: () => void;
  stallCountdown: number | null;
  coachHintsVisible: boolean;
  onTriggerStallSimulation: () => void;
  hasCustomApiKey: boolean;
  isGeneratingAiQuestion: boolean;
  onOpenLlmModal: () => void;
  onGenerateLiveAiQuestion: () => void;
  onSpeakQuestion: () => void;
  onFinishAndReplay: () => void;
  roleTitle?: string;
}

export function TelemetryTower({
  questions,
  currentIndex,
  currentQuestion,
  onSelectQuestionIndex,
  eyeContact,
  wpm,
  fillerCount,
  audioLevel,
  onIncrementFiller,
  stallCountdown,
  coachHintsVisible,
  onTriggerStallSimulation,
  hasCustomApiKey,
  isGeneratingAiQuestion,
  onOpenLlmModal,
  onGenerateLiveAiQuestion,
  onSpeakQuestion,
  onFinishAndReplay,
  roleTitle = "AI 考官",
}: TelemetryTowerProps) {
  const orbScale = 1 + Math.min(0.45, audioLevel / 180);
  const hasNext = currentIndex < questions.length - 1;

  return (
    <div className="flex flex-col gap-4">
      <div className="double-bezel">
        <Card className="p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              <div className="relative flex h-10 w-10 shrink-0 items-center justify-center">
                <motion.span
                  animate={{
                    scale: audioLevel > 5 ? orbScale : [1, 1.25, 1],
                    opacity: audioLevel > 5 ? 0.65 : [0.22, 0.45, 0.22],
                  }}
                  transition={{
                    duration: audioLevel > 5 ? 0.12 : 2.4,
                    repeat: audioLevel > 5 ? 0 : Infinity,
                    ease: "easeInOut",
                  }}
                  className="absolute inset-0 rounded-full bg-[#e8d5ce]/35 blur-sm"
                />
                <span className="relative flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-white via-[#e8d5ce] to-[#d4969e]">
                  <span className="h-2 w-2 rounded-full bg-[#171419]" />
                </span>
              </div>

              <div className="min-w-0">
                <div className="text-sm font-semibold text-fg">{roleTitle}</div>
                <div className="text-[11px] text-[#e8d5ce] truncate">
                  {currentQuestion.sourceRef}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={onSpeakQuestion}
                title="朗读当前问题"
                className="grid h-7 w-7 place-items-center rounded-full bg-white/[0.06] text-[#e8d5ce] hover:bg-white hover:text-black transition-colors cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" strokeWidth={1.75} />
              </button>
              <button
                type="button"
                onClick={onOpenLlmModal}
                className="inline-flex items-center gap-1 rounded-full bg-white/[0.06] px-2.5 py-1 text-[11px] font-medium text-fg-secondary hover:text-fg transition-colors cursor-pointer"
              >
                <Settings2 className="w-3.5 h-3.5 text-[#e8d5ce]" strokeWidth={1.75} />
                <span>{hasCustomApiKey ? "云端已连" : "AI 引擎"}</span>
              </button>
            </div>
          </div>

          <p className="rounded-2xl bg-white/[0.04] p-4 text-[13px] leading-relaxed text-fg">
            “{currentQuestion.question}”
          </p>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex rounded-full bg-white/[0.05] p-0.5">
              {questions.map((q, idx) => {
                const active = idx === currentIndex;
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => onSelectQuestionIndex(idx)}
                    className={`rounded-full px-3 py-1 font-mono text-[11px] font-medium transition-colors cursor-pointer ${
                      active
                        ? "bg-white text-black font-semibold"
                        : "text-fg-muted hover:text-fg"
                    }`}
                  >
                    题 0{idx + 1}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1.5">
              {hasCustomApiKey && (
                <Button
                  size="sm"
                  variant="outline"
                  disabled={isGeneratingAiQuestion}
                  onClick={onGenerateLiveAiQuestion}
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#e8d5ce]" strokeWidth={1.75} />
                  <span>{isGeneratingAiQuestion ? "生成中..." : "AI 追问"}</span>
                </Button>
              )}

              {hasNext && (
                <Button
                  size="sm"
                  variant="default"
                  onClick={() => onSelectQuestionIndex(currentIndex + 1)}
                >
                  <span>下一题</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Button>
              )}
            </div>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <Card className="p-4 text-center">
          <Eye className="mx-auto w-4 h-4 text-[#e8d5ce]" strokeWidth={1.75} />
          <div className="mt-2 font-mono tabular-nums text-xl font-semibold text-fg">
            {eyeContact}%
          </div>
          <div className="mt-0.5 text-[11px] text-fg-muted">眼神接触</div>
        </Card>

        <Card className="p-4 text-center">
          <Gauge className="mx-auto w-4 h-4 text-white" strokeWidth={1.75} />
          <div className="mt-2 font-mono tabular-nums text-xl font-semibold text-fg">
            {wpm}
          </div>
          <div className="mt-0.5 text-[11px] text-fg-muted">字/分</div>
        </Card>

        <Card
          onClick={onIncrementFiller}
          title="点击模拟口头禅计数"
          className="p-4 text-center cursor-pointer"
        >
          <MessageSquareWarning
            className="mx-auto w-4 h-4 text-[#d4969e]"
            strokeWidth={1.75}
          />
          <div className="mt-2 font-mono tabular-nums text-xl font-semibold text-fg">
            {fillerCount}
          </div>
          <div className="mt-0.5 text-[11px] text-fg-muted">口头禅</div>
        </Card>
      </div>

      <div className="double-bezel">
        <Card className="p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-fg">
              <Lightbulb className="w-4 h-4 text-[#dfc2a8]" strokeWidth={1.75} />
              <span>卡壳提词卡</span>
            </div>

            <Button
              size="sm"
              variant="outline"
              onClick={onTriggerStallSimulation}
              disabled={stallCountdown !== null}
            >
              <Timer className="w-3.5 h-3.5 text-[#dfc2a8]" strokeWidth={1.75} />
              <span>
                {stallCountdown !== null
                  ? `${stallCountdown}s...`
                  : "模拟卡壳 5s"}
              </span>
            </Button>
          </div>

          <AnimatePresence mode="wait">
            {coachHintsVisible ? (
              <motion.div
                key="hints"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="space-y-2"
              >
                {currentQuestion.coachKeywords.map((item, idx) => (
                  <div
                    key={item.keyword}
                    className="flex items-center justify-between gap-2 rounded-2xl bg-white/[0.07] px-3.5 py-2.5 text-xs shadow-[inset_0_0_0_1px_rgba(232,213,206,0.22)]"
                  >
                    <span className="font-medium text-fg">{item.keyword}</span>
                    <Badge variant="sky" className="font-mono">
                      0{idx + 1}
                    </Badge>
                  </div>
                ))}
              </motion.div>
            ) : (
              <motion.div
                key="idle"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="rounded-2xl bg-white/[0.03] px-4 py-3 text-center text-xs text-fg-muted"
              >
                {stallCountdown !== null
                  ? `检测到停顿，${stallCountdown} 秒后推送关键词...`
                  : "停顿满 5 秒自动浮现 3 个破冰关键词"}
              </motion.div>
            )}
          </AnimatePresence>

          <Button
            variant="default"
            size="lg"
            className="w-full"
            onClick={onFinishAndReplay}
          >
            <StopCircle className="w-4 h-4" strokeWidth={1.75} />
            <span>结束演练并归档复盘</span>
          </Button>
        </Card>
      </div>
    </div>
  );
}
