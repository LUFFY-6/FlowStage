"use client";

import React from "react";
import { Sparkles, AlertTriangle, CheckCircle2, Target, Radio } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export interface TrackDeepEvalResult {
  summary: string;
  strengths?: string[];
  weaknesses?: string[];
  recommendedTargets: {
    tier: "冲刺" | "稳妥" | "保底" | string;
    name: string;
    schoolTier?: string;
    region?: string;
    disciplineTag?: string;
    kaoyanRef?: string;
    reason: string;
    historicalFlow?: string;
    employmentNote?: string;
    reputationNote?: string;
  }[];
  gaps: {
    area: string;
    issue: string;
    fixAction: string;
  }[];
  resumeUpgradeTips: string[];
  interviewFocus: string[];
  evidenceMeta?: {
    undergradSchool?: string;
    undergradTier?: string;
    matchedLocalSchoolsCount?: number;
    webSearchUsed?: boolean;
    webSearchNote?: string;
    webSources?: {
      title: string;
      url: string;
      snippet: string;
      queryTag?: string;
    }[];
  };
}

interface TrackAiEvalPanelProps {
  title: string;
  result: TrackDeepEvalResult | null;
  onGoResume?: () => void;
  onGoStudio?: () => void;
}

export function TrackAiEvalPanel({
  title,
  result,
  onGoResume,
  onGoStudio,
}: TrackAiEvalPanelProps) {
  if (!result) return null;

  return (
    <Card className="p-5 space-y-4 border-[#e8d5ce]/30 bg-gradient-to-br from-[#e8d5ce]/[0.06] via-[#15131a]/95 to-[#121016]/95">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[#e8d5ce]" />
          <h3 className="text-sm font-bold text-white">{title}</h3>
          <Badge variant="sky">大模型深度诊断</Badge>
        </div>
        <div className="flex items-center gap-2">
          {onGoResume && (
            <Button size="sm" variant="outline" onClick={onGoResume}>
              去简历工坊定向包装
            </Button>
          )}
          {onGoStudio && (
            <Button size="sm" onClick={onGoStudio} className="gap-1.5">
              <Radio className="w-3.5 h-3.5" />
              <span>去演练舞台压测</span>
            </Button>
          )}
        </div>
      </div>

      <p className="text-xs sm:text-sm leading-relaxed text-white/90 rounded-2xl bg-white/[0.04] border border-white/10 p-3.5">
        {result.summary}
      </p>

      {result.recommendedTargets.length > 0 && (
        <div className="space-y-2">
          <div className="text-xs font-semibold text-[#e8d5ce] flex items-center gap-1.5">
            <Target className="w-3.5 h-3.5" />
            <span>AI 梯度定位推荐</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            {result.recommendedTargets.map((item, idx) => (
              <div
                key={idx}
                className="rounded-xl bg-white/[0.04] border border-white/10 p-3 space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-white truncate">
                    {item.name}
                  </span>
                  <Badge
                    variant={
                      item.tier === "冲刺"
                        ? "default"
                        : item.tier === "稳妥"
                        ? "sky"
                        : "default"
                    }
                  >
                    {item.tier}
                  </Badge>
                </div>
                <p className="text-[11px] text-fg-secondary leading-relaxed">
                  {item.reason}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        {result.gaps.length > 0 && (
          <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-3.5 space-y-2">
            <div className="text-xs font-semibold text-amber-200 flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>核心短板与立刻补齐动作</span>
            </div>
            <div className="space-y-2">
              {result.gaps.map((g, idx) => (
                <div
                  key={idx}
                  className="rounded-xl bg-black/25 border border-white/[0.07] p-2.5 text-xs space-y-1"
                >
                  <div className="font-semibold text-white">
                    {g.area} · <span className="text-rose-300 font-normal">{g.issue}</span>
                  </div>
                  <div className="text-[11px] text-fg-secondary">
                    改造建议：{g.fixAction}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-3.5 space-y-3">
          {result.resumeUpgradeTips.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-[#e8d5ce] flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>简历 / 文书定向包装策略</span>
              </div>
              <ul className="space-y-1 text-xs text-white/85">
                {result.resumeUpgradeTips.map((tip, i) => (
                  <li key={i} className="leading-relaxed">
                    • {tip}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {result.interviewFocus.length > 0 && (
            <div className="space-y-1.5 pt-2 border-t border-white/10">
              <div className="text-xs font-semibold text-white">
                复试 / 面试高频考察点
              </div>
              <ul className="space-y-1 text-xs text-fg-secondary">
                {result.interviewFocus.map((f, i) => (
                  <li key={i} className="leading-relaxed">
                    • {f}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </Card>
  );
}
