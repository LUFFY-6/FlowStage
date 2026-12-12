"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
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
  Plus,
  CheckCircle2,
  Sparkles,
  Loader2,
  Target,
  Lightbulb,
  AlertTriangle,
  Cpu,
  ArrowRight,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AnimatedCounter } from "@/components/ui/animated-counter";
import { useFlowStage } from "@/lib/flowstage-store";
import { analyzeJdMatch } from "@/lib/resume-intelligence";

interface DeepJobAnalysis {
  overallVerdict: string;
  implicitSkills: {
    skill: string;
    whyItMatters: string;
    howToShow: string;
  }[];
  interviewerFocus: string[];
  rewriteActions: {
    section: string;
    issue: string;
    suggestion: string;
  }[];
}

export function JdRadarPanel() {
  const {
    resume,
    setResume,
    jdText,
    setJdText,
    activeTargetJob,
    aiConfig,
    hasAiAccess,
    setAiConfigOpen,
    triggerToast,
  } = useFlowStage();

  const [deepLoading, setDeepLoading] = useState(false);
  const [deepAnalysis, setDeepAnalysis] = useState<DeepJobAnalysis | null>(null);

  const analysis = useMemo(
    () => analyzeJdMatch(resume, jdText),
    [resume, jdText]
  );

  // Local instant rule-based diagnostic suggestions (0 API latency, works offline)
  const localDiagnostics = useMemo(() => {
    const tips: { level: "warn" | "tip" | "ok"; title: string; detail: string }[] = [];

    // 1. Quantification check on project highlights
    const allBullets = resume.projects.flatMap((p) => p.highlights);
    const quantified = allBullets.filter((b) =>
      /\d+(\.\d+)?(%|倍|ms|秒|万|千|人|次|个|小时|天|K|M|QPS)/i.test(b)
    ).length;
    if (allBullets.length > 0 && quantified / allBullets.length < 0.6) {
      tips.push({
        level: "warn",
        title: `项目量化指标偏少（${quantified}/${allBullets.length} 条含数据）`,
        detail: "建议为每条核心经历补齐前后对比数据（如耗时、准确率、吞吐量或转化率）。",
      });
    } else if (allBullets.length > 0) {
      tips.push({
        level: "ok",
        title: `量化表达扎实（${quantified}/${allBullets.length} 条含明确指标）`,
        detail: "面试官容易围绕你的数据口径追问，建议提前准备压测/统计方式。",
      });
    }

    // 2. Role title alignment with activeTargetJob
    if (activeTargetJob) {
      const targetCore = activeTargetJob.title.slice(0, 4).toLowerCase();
      if (!resume.targetRole.toLowerCase().includes(targetCore)) {
        tips.push({
          level: "warn",
          title: `求职意向与目标岗位「${activeTargetJob.title}」未完全对齐`,
          detail: `当前简历意向为「${resume.targetRole}」，建议微调岗位标题以提升初筛通过率。`,
        });
      }
    }

    // 3. Missing core JD keywords
    if (analysis.missingKeywords.length > 0) {
      const topMissing = analysis.missingKeywords
        .slice(0, 3)
        .map((m) => m.keyword)
        .join("、");
      tips.push({
        level: "tip",
        title: `检测到 ${analysis.missingKeywords.length} 项 JD 关键词缺口`,
        detail: `优先补齐「${topMissing}」到技能栏或项目描述中，可点击下方缺口词一键写入。`,
      });
    } else {
      tips.push({
        level: "ok",
        title: "核心 JD 关键词覆盖度高",
        detail: "建议点击下方「AI 深度岗位洞察」，进一步挖掘 JD 之外面试官隐性考察的工程能力。",
      });
    }

    return tips;
  }, [resume, activeTargetJob, analysis.missingKeywords]);

  const handleInjectKeyword = (keyword: string) => {
    const alreadyHas = resume.skills.some((s) =>
      s.toLowerCase().includes(keyword.toLowerCase())
    );
    if (alreadyHas) return;
    setResume((prev) => ({
      ...prev,
      skills: [...prev.skills, `${keyword}（工程实践）`],
    }));
    triggerToast(`已实时同步「${keyword}」到右侧简历技能栏，契合度已重算！`);
  };

  const handleSyncRoleTitle = () => {
    if (!activeTargetJob) return;
    setResume((prev) => ({ ...prev, targetRole: activeTargetJob.title }));
    triggerToast(`已将简历求职意向对齐为「${activeTargetJob.title}」`);
  };

  const handleRunDeepAiAnalysis = async () => {
    if (!hasAiAccess) {
      setAiConfigOpen(true);
      triggerToast("请先配置您的 API Key，即可调用大模型深度剖析岗位隐性技能与面试官要求");
      return;
    }

    setDeepLoading(true);
    try {
      const resumeSummary = `姓名：${resume.name}，学历：${resume.education.school} ${resume.education.degree} ${resume.education.major}，意向：${resume.targetRole}，技能：${resume.skills.join("、")}，项目：${resume.projects
        .map((p) => `${p.name}(${p.role}): ${p.highlights.join("；")}`)
        .join(" | ")}`;

      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          task: "resume_job_deep_analysis",
          apiKey: aiConfig.apiKey,
          baseUrl: aiConfig.baseUrl,
          model: aiConfig.model,
          allowServerFallback: true,
          company: activeTargetJob?.company || "目标企业",
          targetRole: activeTargetJob?.title || resume.targetRole,
          jdText,
          resumeSummary,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "深度分析失败");
      setDeepAnalysis(data as DeepJobAnalysis);
      triggerToast("AI 深度岗位洞察已完成！已挖掘面试官看重的隐性技能与改写建议");
    } catch (err) {
      triggerToast(err instanceof Error ? err.message : "深度分析失败");
    } finally {
      setDeepLoading(false);
    }
  };

  return (
    <div className="double-bezel">
      <Card className="p-6 sm:p-7 space-y-6">
        {/* Header + Locked Target Job Alignment */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-lg font-bold tracking-tight text-fg">
                目标岗位对齐 · 本地诊断 + AI 深度洞察
              </h2>
              {activeTargetJob ? (
                <Badge variant="emerald">
                  <Target className="w-3.5 h-3.5" />
                  <span>
                    已对齐：{activeTargetJob.company} · {activeTargetJob.title}
                  </span>
                </Badge>
              ) : (
                <Link
                  href="/career"
                  className="inline-flex items-center gap-1 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 px-3 py-1 text-xs text-[#e8d5ce] transition-colors"
                >
                  <span>去岗位雷达锁定真实岗位</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              )}
            </div>
            <p className="text-sm text-fg-secondary mt-1.5">
              本地即时解析目标 JD（命中 {analysis.matchedCount}/{analysis.totalExtracted} 项核心词），右侧简历实时联动更新
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            {activeTargetJob &&
              resume.targetRole !== activeTargetJob.title && (
                <Button size="sm" variant="outline" onClick={handleSyncRoleTitle}>
                  <span>一键对齐意向标题</span>
                </Button>
              )}
            <div className="flex items-baseline gap-2 rounded-full bg-white/[0.08] border border-white/20 px-4 py-1.5">
              <span className="text-xs text-[#d4ced3]">实时契合度</span>
              <AnimatedCounter
                value={analysis.matchScore}
                suffix="%"
                className="text-xl font-bold text-white"
              />
            </div>
          </div>
        </div>

        {/* Radar + JD Input */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
          <div className="md:col-span-6 h-[250px] rounded-2xl bg-white/[0.03] p-3">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={analysis.radarData} outerRadius="72%">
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
                  name="JD 基准"
                  dataKey="jdTarget"
                  stroke="#d4969e"
                  fill="#d4969e"
                  fillOpacity={0.14}
                  strokeWidth={1.75}
                />
                <Radar
                  name="当前简历"
                  dataKey="resumeScore"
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
                    fontSize: "13px",
                  }}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>

          <div className="md:col-span-6 space-y-2">
            <span className="text-xs font-semibold text-fg-secondary">
              当前目标岗位 JD（已与岗位雷达联动，可直接修改重算）
            </span>
            <textarea
              rows={8}
              value={jdText}
              onChange={(e) => setJdText(e.target.value)}
              className="w-full resize-none rounded-2xl bg-white/[0.04] p-4 text-[13px] leading-relaxed text-fg-secondary outline-none shadow-[inset_0_0_0_1px_var(--border-hairline)] focus:shadow-[inset_0_0_0_1.5px_rgba(232,213,206,0.45)]"
            />
          </div>
        </div>

        {/* Layer 1: Local Instant Diagnostic Advice (0 latency) */}
        <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#e8d5ce]">
              <Lightbulb className="w-4 h-4" />
              <span>本地即时诊断建议（免 API 实时计算）</span>
            </div>
            <Badge variant="default">本地引擎</Badge>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {localDiagnostics.map((tip) => (
              <div
                key={tip.title}
                className="rounded-xl bg-black/30 border border-white/8 p-3.5 space-y-1.5"
              >
                <div className="flex items-center gap-1.5 text-[13px] font-semibold text-white">
                  {tip.level === "warn" ? (
                    <AlertTriangle className="w-4 h-4 text-[#f0b4a8] shrink-0" />
                  ) : tip.level === "ok" ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
                  ) : (
                    <Lightbulb className="w-4 h-4 text-[#e8d5ce] shrink-0" />
                  )}
                  <span className="line-clamp-1">{tip.title}</span>
                </div>
                <p className="text-xs leading-relaxed text-fg-secondary">
                  {tip.detail}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Dynamic Missing Keyword Pills */}
        <div className="space-y-3">
          <span className="text-sm font-semibold text-white">
            当前 JD 缺失高频词（点击一键同步至右侧简历技能栏）
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {analysis.missingKeywords.map((item) => {
              const done = resume.skills.some((s) =>
                s.toLowerCase().includes(item.keyword.toLowerCase())
              );
              return (
                <button
                  key={item.keyword}
                  type="button"
                  onClick={() => handleInjectKeyword(item.keyword)}
                  className={`flex items-center justify-between gap-2.5 rounded-2xl p-4 text-left transition-all cursor-pointer ${
                    done
                      ? "bg-white/[0.08] shadow-[inset_0_0_0_1px_rgba(232,213,206,0.35)]"
                      : "bg-white/[0.03] hover:bg-white/[0.08] shadow-[inset_0_0_0_1px_var(--border-hairline)]"
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-sm font-semibold text-fg truncate">
                        {item.keyword}
                      </span>
                      <Badge
                        variant={item.priority === "高优先" ? "rose" : "amber"}
                      >
                        {item.priority}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-fg-secondary line-clamp-1">
                      {item.hint}
                    </p>
                  </div>
                  {done ? (
                    <CheckCircle2
                      className="w-4.5 h-4.5 text-[#e8d5ce] shrink-0"
                      strokeWidth={1.75}
                    />
                  ) : (
                    <Plus
                      className="w-4.5 h-4.5 text-fg-muted shrink-0"
                      strokeWidth={1.75}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Layer 2: AI Deep Analysis (Implicit Skills + Interviewer Expectations) */}
        <div className="rounded-2xl bg-[#191520]/90 border border-[#e8d5ce]/25 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-base font-bold text-[#e8d5ce]">
                <Cpu className="w-4.5 h-4.5" />
                <span>AI 深度岗位洞察 · 挖掘 JD 之外的面试官隐性要求</span>
              </div>
              <p className="text-xs text-fg-secondary mt-1">
                调用已接入的大模型深度拆解该岗位的「隐性加分技能、真实工程门槛与简历改写重点」，更好对齐面试官心理预期
              </p>
            </div>
            <Button
              size="sm"
              variant="default"
              disabled={deepLoading}
              onClick={() => void handleRunDeepAiAnalysis()}
            >
              {deepLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
              <span>
                {deepLoading
                  ? "大模型正在深度拆解..."
                  : deepAnalysis
                  ? "重新深度分析"
                  : "AI 深度分析岗位隐性技能"}
              </span>
            </Button>
          </div>

          {deepAnalysis && (
            <div className="space-y-4 pt-1">
              <div className="rounded-xl bg-white/[0.05] border border-white/10 px-4 py-3.5 text-sm leading-relaxed text-[#e8d5ce]">
                <strong className="text-white">总官研判：</strong>
                {deepAnalysis.overallVerdict}
              </div>

              {deepAnalysis.implicitSkills.length > 0 && (
                <div className="space-y-2.5">
                  <div className="text-sm font-semibold text-white">
                    面试官看重的隐性技能与工程加分项（点击一键同步至右侧简历）
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {deepAnalysis.implicitSkills.map((sk, idx) => {
                      const added = resume.skills.some((s) =>
                        s.toLowerCase().includes(sk.skill.toLowerCase().slice(0, 4))
                      );
                      return (
                        <div
                          key={`${sk.skill}-${idx}`}
                          className="rounded-xl bg-black/35 border border-white/10 p-4 space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-semibold text-[#e8d5ce]">
                              {sk.skill}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleInjectKeyword(sk.skill)}
                              className="inline-flex items-center gap-1 rounded-full bg-white/[0.1] hover:bg-white hover:text-black px-3 py-1 text-xs font-medium text-white transition-colors cursor-pointer shrink-0"
                            >
                              {added ? (
                                <>
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  <span>已写入</span>
                                </>
                              ) : (
                                <>
                                  <Plus className="w-3.5 h-3.5" />
                                  <span>写入简历</span>
                                </>
                              )}
                            </button>
                          </div>
                          <p className="text-xs leading-relaxed text-fg-secondary">
                            为什么重要：{sk.whyItMatters}
                          </p>
                          <p className="text-xs leading-relaxed text-fg-muted">
                            简历体现法：{sk.howToShow}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {deepAnalysis.rewriteActions.length > 0 && (
                  <div className="rounded-xl bg-black/30 border border-white/10 p-4 space-y-2">
                    <div className="text-sm font-semibold text-white">
                      简历针对性改写动作
                    </div>
                    <ul className="space-y-2 text-xs text-fg-secondary">
                      {deepAnalysis.rewriteActions.map((act, i) => (
                        <li key={i} className="leading-relaxed">
                          <span className="text-[#e8d5ce] font-semibold">
                            [{act.section}]
                          </span>{" "}
                          {act.issue} → {act.suggestion}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {deepAnalysis.interviewerFocus.length > 0 && (
                  <div className="rounded-xl bg-black/30 border border-white/10 p-4 space-y-2">
                    <div className="text-sm font-semibold text-white">
                      面试官高频深挖方向（已同步至演练舞台）
                    </div>
                    <ul className="space-y-2 text-xs text-fg-secondary">
                      {deepAnalysis.interviewerFocus.map((f, i) => (
                        <li key={i} className="leading-relaxed">
                          • {f}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
