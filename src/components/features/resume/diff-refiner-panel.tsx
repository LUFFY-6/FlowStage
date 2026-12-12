"use client";

import React, { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Check,
  MessageSquarePlus,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Loader2,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ThinkingAccordion } from "@/components/ui/thinking-accordion";
import { CompareSlider } from "@/components/ui/compare-slider";
import {
  PACKAGING_LEVEL_META,
  type PackagingLevel,
} from "@/data/mocks/resume-mock";
import { useFlowStage } from "@/lib/flowstage-store";
import { buildDynamicDiffs } from "@/lib/resume-intelligence";

interface DiffRefinerPanelProps {
  level: PackagingLevel;
  onLevelChange: (level: PackagingLevel) => void;
}

const LEVELS: PackagingLevel[] = [0, 1, 2];

export function DiffRefinerPanel({
  level,
  onLevelChange,
}: DiffRefinerPanelProps) {
  const {
    resume,
    adoptedDiffIds,
    toggleAdoptDiff,
    aiConfig,
    hasAiAccess,
    setAiConfigOpen,
    triggerToast,
  } = useFlowStage();

  const dynamicDiffs = useMemo(() => buildDynamicDiffs(resume), [resume]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamRatio, setStreamRatio] = useState(1);
  const [openQuant, setOpenQuant] = useState(false);
  const [selectedQuant, setSelectedQuant] = useState<Record<string, string>>({});
  const [cloudOverrides, setCloudOverrides] = useState<
    Record<string, Record<PackagingLevel, string>>
  >({});
  const [callingCloud, setCallingCloud] = useState(false);

  const safeIndex = Math.min(activeIndex, Math.max(0, dynamicDiffs.length - 1));
  const item = dynamicDiffs[safeIndex];

  useEffect(() => {
    setIsStreaming(true);
    setStreamRatio(0.2);
    const interval = window.setInterval(() => {
      setStreamRatio((prev) => {
        if (prev >= 1) {
          window.clearInterval(interval);
          setIsStreaming(false);
          return 1;
        }
        return Math.min(1, prev + 0.18);
      });
    }, 45);
    return () => window.clearInterval(interval);
  }, [level, safeIndex, item.id]);

  const levelMeta = PACKAGING_LEVEL_META[level];
  const fullRewritten =
    cloudOverrides[item.id]?.[level] ?? item.rewritten[level];
  const quantNote = selectedQuant[item.id];
  const finalDisplayText = quantNote
    ? `${fullRewritten}（实测：${quantNote}）`
    : fullRewritten;
  const visibleText = finalDisplayText.slice(
    0,
    Math.max(14, Math.floor(finalDisplayText.length * streamRatio))
  );
  const isAdopted = adoptedDiffIds.includes(item.id);

  const handleCloudRefine = async () => {
    if (!hasAiAccess) {
      setAiConfigOpen(true);
      triggerToast("填写 API Key 后即可调用云端大模型实时精修");
      return;
    }
    setCallingCloud(true);
    try {
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          task: "refine",
          apiKey: aiConfig.apiKey,
          baseUrl: aiConfig.baseUrl,
          model: aiConfig.model,
          allowServerFallback: true,
          targetRole: resume.targetRole,
          projectName: item.projectTitle,
          bulletText: item.original,
        }),
      });
      const data = await res.json();
      if (res.ok && data.rewritten) {
        setCloudOverrides((prev) => ({
          ...prev,
          [item.id]: {
            0: data.rewritten[0] || item.rewritten[0],
            1: data.rewritten[1] || item.rewritten[1],
            2: data.rewritten[2] || item.rewritten[2],
          },
        }));
        triggerToast("云端大模型已基于你的真实项目生成 3 档精修版本");
      } else {
        triggerToast(data.error || "云端生成失败，已保留本地精修版本");
      }
    } catch {
      triggerToast("网络请求异常，已保留本地精修版本");
    } finally {
      setCallingCloud(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl double-bezel">
      <Card className="p-6 sm:p-8 space-y-6">
        {/* Top 3-Stop Tactile Slider */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="inline-flex rounded-full bg-white/[0.05] p-1">
            {LEVELS.map((tier) => {
              const active = level === tier;
              return (
                <button
                  key={tier}
                  type="button"
                  onClick={() => onLevelChange(tier)}
                  className={`relative rounded-full px-4 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    active ? "text-black font-semibold" : "text-fg-secondary hover:text-fg"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="packaging-tier-pill"
                      transition={{ type: "spring", stiffness: 400, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-white shadow-sm"
                    />
                  )}
                  <span className="relative z-10">
                    {PACKAGING_LEVEL_META[tier].label}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={handleCloudRefine}
              disabled={callingCloud}
            >
              {callingCloud ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Cpu className="w-3.5 h-3.5" />
              )}
              <span>{hasAiAccess ? "大模型实时重算" : "接入大模型"}</span>
            </Button>

            <Button
              size="sm"
              variant="outline"
              disabled={safeIndex === 0}
              onClick={() => {
                setActiveIndex((i) => Math.max(0, i - 1));
                setOpenQuant(false);
              }}
            >
              <ChevronLeft className="w-4 h-4" strokeWidth={1.75} />
            </Button>
            <span className="font-mono tabular-nums text-xs text-fg-secondary px-1.5">
              0{safeIndex + 1} / 0{dynamicDiffs.length}
            </span>
            <Button
              size="sm"
              variant="outline"
              disabled={safeIndex === dynamicDiffs.length - 1}
              onClick={() => {
                setActiveIndex((i) =>
                  Math.min(dynamicDiffs.length - 1, i + 1)
                );
                setOpenQuant(false);
              }}
            >
              <ChevronRight className="w-4 h-4" strokeWidth={1.75} />
            </Button>
          </div>
        </div>

        {/* Focused Single Project Diff Theater */}
        <AnimatePresence mode="wait">
          <motion.div
            key={`${item.id}-${level}`}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="space-y-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="font-mono text-xs text-[#e8d5ce]">
                  {item.sectionLabel}
                </span>
                <h3 className="text-lg font-semibold text-fg mt-0.5">
                  {item.projectTitle}
                </h3>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {item.addedMetrics[level].map((metric) => (
                  <Badge key={metric} variant="sky" className="font-mono">
                    +{metric}
                  </Badge>
                ))}
              </div>
            </div>

            {/* Aceternity-style Draggable Split-Screen Compare Slider */}
            <CompareSlider
              beforeLabel="修改前 · 原版平淡描述"
              afterLabel={`AI 精修后 · ${PACKAGING_LEVEL_META[level].label}`}
              beforeContent={
                <div className="pt-1">
                  <span className="line-through decoration-[#d4969e]/40">
                    {item.original}
                  </span>
                </div>
              }
              afterContent={
                <div className="pt-1 font-medium">
                  <span>{visibleText}</span>
                  {isStreaming && (
                    <span className="ml-1 inline-block h-4 w-1.5 animate-pulse bg-[#e8d5ce] align-middle" />
                  )}
                </div>
              }
            />

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <ThinkingAccordion
                title="查看 AI 推理链"
                steps={levelMeta.thinkingSteps}
                isThinking={isStreaming}
                durationText={levelMeta.aiDuration}
                className="flex-1 min-w-[240px]"
              />

              <div className="flex items-center gap-2.5 shrink-0">
                <Button
                  variant="outline"
                  onClick={() => setOpenQuant((v) => !v)}
                >
                  <MessageSquarePlus className="w-4 h-4" strokeWidth={1.75} />
                  <span>追问补全量化</span>
                </Button>

                <Button
                  variant={isAdopted ? "outline" : "default"}
                  onClick={() => {
                    toggleAdoptDiff(
                      item.id,
                      item.projectId,
                      finalDisplayText,
                      item.bulletIndex
                    );
                    triggerToast(
                      isAdopted ? "已取消采纳" : "已采纳并写入我的简历"
                    );
                  }}
                >
                  <Check className="w-4 h-4" strokeWidth={1.75} />
                  <span>{isAdopted ? "已采纳" : "采纳此修改"}</span>
                </Button>
              </div>
            </div>

            {openQuant && (
              <div className="rounded-2xl bg-[#e8d5ce]/[0.06] p-4 space-y-2.5 shadow-[inset_0_0_0_1px_rgba(232,213,206,0.24)]">
                <div className="flex items-center gap-1.5 text-xs font-medium text-[#f3e5df]">
                  <Sparkles className="w-4 h-4 text-[#e8d5ce]" strokeWidth={1.75} />
                  <span>{item.quantPrompt}</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {item.quantOptions.map((opt) => {
                    const picked = selectedQuant[item.id] === opt;
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => {
                          setSelectedQuant((prev) => ({
                            ...prev,
                            [item.id]: opt,
                          }));
                          triggerToast("已注入真实量化数据");
                        }}
                        className={`rounded-xl p-3 text-left text-xs transition-all cursor-pointer ${
                          picked
                            ? "bg-white/[0.14] text-white shadow-[inset_0_0_0_1px_rgba(255,255,255,0.4)]"
                            : "bg-white/[0.04] text-fg-secondary hover:text-fg"
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </Card>
    </div>
  );
}
