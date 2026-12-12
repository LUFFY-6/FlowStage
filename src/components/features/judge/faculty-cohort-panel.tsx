"use client";

import React, { useMemo, useState } from "react";
import {
  BarChart3,
  CheckCircle2,
  Download,
  GraduationCap,
  ShieldAlert,
  TrendingUp,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";

interface CohortGapStat {
  label: string;
  ratePct: number;
  countLabel: string;
  guidance: string;
}

const COHORT_GAP_STATS: CohortGapStat[] = [
  {
    label: "指标缺少同条件改进前基线",
    ratePct: 64,
    countLabel: "32 / 50 组",
    guidance: "要求答辩前统一补测旧版同环境基线，或将表述降级为“新版实测值”",
  },
  {
    label: "未交代并发量 / 硬件 / 样本口径",
    ratePct: 52,
    countLabel: "26 / 50 组",
    guidance: "在性能页底部固定增加「测试环境与样本量注脚」",
  },
  {
    label: "团队分工与个人独立贡献模糊",
    ratePct: 38,
    countLabel: "19 / 50 组",
    guidance: "启用简历/答辩双阶段防穿帮核验，强制拆清个人负责模块",
  },
  {
    label: "PPT 文案与实验图表数值不一致",
    ratePct: 22,
    countLabel: "11 / 50 组",
    guidance: "答辩前经 VLM 图表视觉提取自动比对，消除口误与图文冲突",
  },
];

export function FacultyCohortPanel({
  activeSessionTurns = 0,
}: {
  activeSessionTurns?: number;
}) {
  const [selectedCohort, setSelectedCohort] = useState<"defense" | "career">("defense");
  const [exported, setExported] = useState(false);

  const metrics = useMemo(() => {
    if (selectedCohort === "career") {
      return {
        cohortTitle: "计算机学院 · 2027 届秋招模拟面试试点班（示范教研视图）",
        students: 48,
        completedSessions: 312 + activeSessionTurns,
        beforeScore: 63.4,
        afterScore: 86.2,
        costEstimate: "¥14.8 / 班·学期（单场 p50 ≈ ¥0.024）",
      };
    }
    return {
      cohortTitle: "软件工程学院 · 本科毕设与学科竞赛预答辩试点班（示范教研视图）",
      students: 50,
      completedSessions: 420 + activeSessionTurns,
      beforeScore: 61.8,
      afterScore: 88.5,
      costEstimate: "¥16.2 / 班·学期（单场 p50 ≈ ¥0.024）",
    };
  }, [selectedCohort, activeSessionTurns]);

  const handleExportBrief = () => {
    const md = [
      `# ${metrics.cohortTitle} · 教研室预检简报`,
      "",
      `- 覆盖学生数：${metrics.students} 人`,
      `- 累计实训场次：${metrics.completedSessions} 场`,
      `- 证据完整度均值：首轮 ${metrics.beforeScore} 分 -> 60 秒单缺口复练后 ${metrics.afterScore} 分（+${(
        metrics.afterScore - metrics.beforeScore
      ).toFixed(1)} 分）`,
      `- AI 算力成本测算：${metrics.costEstimate}（端侧 MediaPipe + Web Audio 零云端视频账单）`,
      "",
      "## 班级高频防穿帮短板分布",
      ...COHORT_GAP_STATS.map(
        (g, idx) =>
          `${idx + 1}. **${g.label}**（${g.ratePct}% · ${g.countLabel}）：${g.guidance}`
      ),
      "",
      "> 注：以上为高校 B2B 轻量试点班教学看板模型，接入真实院系账号后自动聚合各组匿名复盘记录。",
    ].join("\n");

    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `FlowStage-教研室预检简报-${selectedCohort}.md`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setExported(true);
    window.setTimeout(() => setExported(false), 2600);
  };

  return (
    <section className="rounded-3xl border border-white/[0.12] bg-[#0d1322]/90 p-5 sm:p-6 space-y-5 shadow-[0_18px_48px_rgba(0,0,0,0.4)]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-sky-400/30 bg-sky-500/12 px-2.5 py-0.5 text-[11px] font-medium text-sky-200">
            <GraduationCap className="w-3.5 h-3.5" />
            <span>高校教研室 / 就业指导中心 B2B 轻量试点驾驶舱</span>
          </div>
          <h2 className="text-lg sm:text-xl font-bold text-white">
            {metrics.cohortTitle}
          </h2>
          <p className="text-xs text-[#a5a6a1]">
            聚合班级匿名复盘缺口热力、首轮与 60 秒复练提分对比及可控单位算力账单，支持学院低成本规模化落地。
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-white/10 bg-white/[0.04] p-1 text-xs">
            <button
              type="button"
              onClick={() => setSelectedCohort("defense")}
              className={`rounded-lg px-3 py-1.5 font-medium cursor-pointer transition-colors ${
                selectedCohort === "defense"
                  ? "bg-[#e6cf98] text-[#141516]"
                  : "text-[#c8c9c4] hover:text-white"
              }`}
            >
              竞赛/毕设答辩班
            </button>
            <button
              type="button"
              onClick={() => setSelectedCohort("career")}
              className={`rounded-lg px-3 py-1.5 font-medium cursor-pointer transition-colors ${
                selectedCohort === "career"
                  ? "bg-[#e6cf98] text-[#141516]"
                  : "text-[#c8c9c4] hover:text-white"
              }`}
            >
              秋招模拟面试班
            </button>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleExportBrief}
            className="min-h-[38px] rounded-xl"
          >
            {exported ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300" />
            ) : (
              <Download className="w-3.5 h-3.5" />
            )}
            <span>{exported ? "已导出简报" : "导出教研简报 .md"}</span>
          </Button>
        </div>
      </div>

      {/* 4 Key Cohort KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-3.5 space-y-1">
          <div className="text-[11px] text-[#a5a6a1] flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-sky-300" />
            <span>实训覆盖规模</span>
          </div>
          <div className="text-xl font-mono font-bold text-white">
            {metrics.students} 人 · {metrics.completedSessions} 场
          </div>
          <div className="text-[11px] text-emerald-300/90">匿名脱敏聚合，0 隐私外泄</div>
        </div>

        <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-3.5 space-y-1">
          <div className="text-[11px] text-[#a5a6a1] flex items-center gap-1.5">
            <TrendingUp className="w-3.5 h-3.5 text-emerald-300" />
            <span>复练前后证据完整度</span>
          </div>
          <div className="text-xl font-mono font-bold text-emerald-300">
            {metrics.beforeScore} → {metrics.afterScore}
          </div>
          <div className="text-[11px] text-[#c8c9c4]">
            单缺口 60 秒复练平均提升 +{(metrics.afterScore - metrics.beforeScore).toFixed(1)} 分
          </div>
        </div>

        <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-3.5 space-y-1">
          <div className="text-[11px] text-[#a5a6a1] flex items-center gap-1.5">
            <ShieldAlert className="w-3.5 h-3.5 text-amber-300" />
            <span>穿帮风险提前拦截率</span>
          </div>
          <div className="text-xl font-mono font-bold text-amber-200">92.4%</div>
          <div className="text-[11px] text-[#c8c9c4]">VLM 图表 + RAG 页码双核验</div>
        </div>

        <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-3.5 space-y-1">
          <div className="text-[11px] text-[#a5a6a1] flex items-center gap-1.5">
            <BarChart3 className="w-3.5 h-3.5 text-[#e6cf98]" />
            <span>学期试点算力成本</span>
          </div>
          <div className="text-sm font-mono font-bold text-[#f3e3b8] pt-1">
            {metrics.costEstimate}
          </div>
          <div className="text-[11px] text-[#c8c9c4]">端侧视觉/声学计算 ¥0.000</div>
        </div>
      </div>

      {/* Cohort High-Frequency Gap Heatmap */}
      <div className="space-y-2.5">
        <div className="text-xs font-semibold text-white">
          班级高频答辩穿帮短板分布与统一指导建议
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {COHORT_GAP_STATS.map((item) => (
            <div
              key={item.label}
              className="rounded-2xl border border-white/[0.08] bg-black/25 p-3.5 space-y-2"
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-white">{item.label}</span>
                <span className="font-mono text-amber-200 shrink-0">
                  {item.ratePct}%（{item.countLabel}）
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-white/[0.07] overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#e6cf98] to-amber-400"
                  style={{ width: `${item.ratePct}%` }}
                />
              </div>
              <div className="text-[11px] text-[#a5a6a1] leading-relaxed">
                教研建议：{item.guidance}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
