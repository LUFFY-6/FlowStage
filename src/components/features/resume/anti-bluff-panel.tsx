"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronDown, Radio, Cpu, Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { AntiBluffQuestion, PackagingLevel } from "@/data/mocks/resume-mock";
import { useFlowStage } from "@/lib/flowstage-store";
import { buildDynamicAntiBluffQuestions } from "@/lib/resume-intelligence";

interface AntiBluffPanelProps {
  level: PackagingLevel;
}

export function AntiBluffPanel({ level }: AntiBluffPanelProps) {
  const { resume, aiConfig, hasAiAccess, setAiConfigOpen, triggerToast } = useFlowStage();
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [cloudQuestions, setCloudQuestions] = useState<AntiBluffQuestion[] | null>(
    null
  );
  const [loadingCloud, setLoadingCloud] = useState(false);

  const dynamicQuestions = useMemo(
    () => buildDynamicAntiBluffQuestions(resume),
    [resume]
  );
  const questions = cloudQuestions ?? dynamicQuestions;

  const handleGenerateCloudQuestions = async () => {
    if (!hasAiAccess) {
      setAiConfigOpen(true);
      triggerToast("配置 API Key 后可实时调用大模型生成深度追问");
      return;
    }
    setLoadingCloud(true);
    try {
      const summary = resume.projects
        .map((p) => `${p.name}（${p.techStack.join("/")}）：${p.highlights.join("；")}`)
        .join("\n");
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          task: "questions",
          apiKey: aiConfig.apiKey,
          baseUrl: aiConfig.baseUrl,
          model: aiConfig.model,
          allowServerFallback: true,
          targetRole: resume.targetRole,
          resumeSummary: summary,
        }),
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data.questions) && data.questions.length > 0) {
        const mapped: AntiBluffQuestion[] = data.questions.slice(0, 3).map(
          (
            q: {
              difficulty?: string;
              question?: string;
              interviewerIntent?: string;
              defenseHint?: string;
            },
            idx: number
          ) => ({
            id: `cloud-q-${Date.now()}-${idx}`,
            projectId: resume.projects[idx]?.id ?? "custom",
            sourceLabel: `云端大模型针对「${resume.name}」简历实时生成`,
            difficulty:
              q.difficulty === "原理追问" || q.difficulty === "边界压测"
                ? q.difficulty
                : "高风险深挖",
            question: q.question || "请结合核心项目说明架构权衡与性能瓶颈。",
            interviewerIntent: q.interviewerIntent || "检验真实工程深度",
            defenseHint: q.defenseHint || "建议按痛点、方案对比与实测口径作答。",
          })
        );
        setCloudQuestions(mapped);
        triggerToast("云端大模型已生成 3 道专属防穿帮追问");
      } else {
        triggerToast(data.error || "生成失败，已保留本地动态押题");
      }
    } catch {
      triggerToast("网络异常，已保留本地动态押题");
    } finally {
      setLoadingCloud(false);
    }
  };

  return (
    <div className="space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <span className="text-xs text-fg-secondary">
          已基于「{resume.name}」当前 {resume.projects.length} 段经历动态生成防穿帮追问
        </span>
        <Button
          size="sm"
          variant="outline"
          onClick={handleGenerateCloudQuestions}
          disabled={loadingCloud}
        >
          {loadingCloud ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Cpu className="w-3.5 h-3.5" />
          )}
          <span>{hasAiAccess ? "大模型重新押题" : "接入大模型押题"}</span>
        </Button>
      </div>

      {questions.map((item, idx) => {
        const isOpen = expandedId === item.id;
        return (
          <div
            key={item.id}
            className="rounded-2xl bg-white/[0.03] p-4 space-y-3 shadow-[inset_0_0_0_1px_var(--border-hairline)] transition-all"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[11px] text-fg-muted truncate">
                0{idx + 1} · {item.sourceLabel.replace("源自", "")}
              </span>
              <Badge
                variant={
                  level === 2 || item.difficulty === "高风险深挖"
                    ? "rose"
                    : item.difficulty === "原理追问"
                    ? "sky"
                    : "amber"
                }
              >
                {item.difficulty}
              </Badge>
            </div>

            <p className="text-[13px] font-medium text-fg leading-relaxed">
              {item.question}
            </p>

            <div className="flex items-center justify-between gap-2 pt-0.5">
              <button
                type="button"
                onClick={() => setExpandedId(isOpen ? null : item.id)}
                className="inline-flex items-center gap-1 text-xs text-fg-secondary hover:text-fg cursor-pointer"
              >
                <span>应答要点</span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform ${
                    isOpen ? "rotate-180" : ""
                  }`}
                  strokeWidth={1.75}
                />
              </button>

              <Link href={`/studio?questionId=${item.id}`}>
                <Button variant="default" size="sm">
                  <Radio className="w-4 h-4" strokeWidth={1.75} />
                  <span>去舞台专项演练</span>
                  <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
                </Button>
              </Link>
            </div>

            {isOpen && (
              <div className="rounded-xl bg-[#e8d5ce]/[0.07] p-3 text-xs text-[#e6dce0] leading-relaxed shadow-[inset_0_0_0_1px_rgba(232,213,206,0.18)]">
                {item.defenseHint}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
