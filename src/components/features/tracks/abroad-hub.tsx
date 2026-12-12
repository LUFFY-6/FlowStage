"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Globe2,
  Sparkles,
  CheckCircle2,
  Star,
  Clock,
  Wallet,
  Radio,
  FileEdit,
  Loader2,
  ListChecks,
  GraduationCap,
  Search,
  ChevronRight,
  AlertTriangle,
  ExternalLink,
  ShieldCheck,
} from "lucide-react";
import { SpotlightCard } from "@/components/ui/spotlight-card";
import { Drawer } from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  ABROAD_REGIONS,
  ABROAD_TIMELINE_STAGES,
  ABROAD_UNIVERSITIES,
  type AbroadRegionId,
} from "@/data/abroad-data";
import {
  ABROAD_PS_FRAMEWORK,
  ABROAD_RL_TEMPLATES,
  ABROAD_TRANSLATION_GLOSSARY,
} from "@/data/abroad-toolkit-data";
import { useFlowStage } from "@/lib/flowstage-store";
import { createAbroadCaseFromStatement } from "@/lib/practice-case/demo-cases";
import { saveUserPracticeCase } from "@/lib/practice-case/storage";
import {
  TrackAiEvalPanel,
  type TrackDeepEvalResult,
} from "@/components/features/tracks/track-ai-eval-panel";
import { cn } from "@/lib/utils";

type AbroadTab = "compare" | "timeline" | "schools" | "docs";
type MatchBand = "全部" | "冲刺" | "稳妥" | "保底";

export function AbroadHub() {
  const router = useRouter();
  const { accountScope, resume, aiConfig, triggerToast } =
    useFlowStage();

  const [activeTab, setActiveTab] = useState<AbroadTab>("compare");
  const [gpaPct, setGpaPct] = useState(85);
  const [ielts, setIelts] = useState(6.5);
  const [annualBudgetWan, setAnnualBudgetWan] = useState(38);
  const [selectedRegion, setSelectedRegion] = useState<AbroadRegionId | "all">(
    "all"
  );
  const [bandFilter, setBandFilter] = useState<MatchBand>("全部");
  const [keyword, setKeyword] = useState("");
  const [checkedSteps, setCheckedSteps] = useState<string[]>([]);

  const [drawerRegionId, setDrawerRegionId] = useState<AbroadRegionId | null>(
    null
  );
  const [drawerSchoolId, setDrawerSchoolId] = useState<string | null>(null);

  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState<TrackDeepEvalResult | null>(null);
  const [statementDraft, setStatementDraft] = useState(
    "Paragraph 1: In my undergraduate research project on real-time web inference, I refactored the frontend evaluation pipeline and improved responsiveness by 45% under browser testing. I am eager to join your graduate program to bridge systems engineering with rigorous empirical evaluation."
  );
  const [hydrated, setHydrated] = useState(false);
  const abroadStorageKey = `fs-abroad-state-v1:${accountScope}`;

  useEffect(() => {
    setHydrated(false);
    try {
      const raw = window.localStorage.getItem(abroadStorageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as {
          gpaPct?: number;
          ielts?: number;
          annualBudgetWan?: number;
          checkedSteps?: string[];
          aiResult?: TrackDeepEvalResult | null;
        };
        if (typeof parsed.gpaPct === "number") setGpaPct(parsed.gpaPct);
        if (typeof parsed.ielts === "number") setIelts(parsed.ielts);
        if (typeof parsed.annualBudgetWan === "number")
          setAnnualBudgetWan(parsed.annualBudgetWan);
        if (Array.isArray(parsed.checkedSteps))
          setCheckedSteps(parsed.checkedSteps);
        if (parsed.aiResult) setAiResult(parsed.aiResult);
      }
    } catch {
      // ignore storage errors
    } finally {
      setHydrated(true);
    }
  }, [abroadStorageKey]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(
        abroadStorageKey,
        JSON.stringify({
          gpaPct,
          ielts,
          annualBudgetWan,
          checkedSteps,
          aiResult,
        })
      );
    } catch {
      // ignore quota errors
    }
  }, [hydrated, abroadStorageKey, gpaPct, ielts, annualBudgetWan, checkedSteps, aiResult]);

  const toggleCheck = (key: string) => {
    setCheckedSteps((prev) =>
      prev.includes(key) ? prev.filter((x) => x !== key) : [...prev, key]
    );
  };

  const matchedSchools = useMemo(() => {
    return ABROAD_UNIVERSITIES.filter((u) =>
      selectedRegion === "all" ? true : u.regionId === selectedRegion
    )
      .map((u) => {
        const gpaGap = gpaPct - u.minGpaPct;
        const langGap = ielts - u.ieltsReq;
        const totalBudgetCap = Number((annualBudgetWan * u.durationYears).toFixed(1));
        const budgetDiff = Number((totalBudgetCap - u.totalCostWan).toFixed(1));
        const budgetOk = u.totalCostWan <= totalBudgetCap;
        let band: "冲刺" | "稳妥" | "保底" = "稳妥";
        if (gpaGap >= 3 && langGap >= 0) band = "保底";
        else if (gpaGap < -2 || langGap < -0.5) band = "冲刺";
        return { u, band, budgetOk, totalBudgetCap, budgetDiff, gpaGap, langGap };
      })
      .filter((item) => {
        if (bandFilter !== "全部" && item.band !== bandFilter) return false;
        if (keyword.trim()) {
          const kw = keyword.trim().toLowerCase();
          const hay =
            `${item.u.name} ${item.u.englishName} ${item.u.strengths.join(" ")}`.toLowerCase();
          if (!hay.includes(kw)) return false;
        }
        return true;
      })
      .sort((a, b) => a.u.qsRank - b.u.qsRank);
  }, [selectedRegion, gpaPct, ielts, annualBudgetWan, bandFilter, keyword]);

  const activeDrawerRegion = useMemo(
    () => ABROAD_REGIONS.find((r) => r.id === drawerRegionId) || null,
    [drawerRegionId]
  );

  const activeDrawerSchool = useMemo(() => {
    if (!drawerSchoolId) return null;
    const u = ABROAD_UNIVERSITIES.find((s) => s.id === drawerSchoolId);
    if (!u) return null;
    const gpaGap = gpaPct - u.minGpaPct;
    const langGap = ielts - u.ieltsReq;
    const totalBudgetCap = Number((annualBudgetWan * u.durationYears).toFixed(1));
    const budgetDiff = Number((totalBudgetCap - u.totalCostWan).toFixed(1));
    const budgetOk = u.totalCostWan <= totalBudgetCap;
    let band: "冲刺" | "稳妥" | "保底" = "稳妥";
    if (gpaGap >= 3 && langGap >= 0) band = "保底";
    else if (gpaGap < -2 || langGap < -0.5) band = "冲刺";
    const regionName =
      ABROAD_REGIONS.find((r) => r.id === u.regionId)?.name || "";
    return { u, band, budgetOk, totalBudgetCap, budgetDiff, gpaGap, langGap, regionName };
  }, [drawerSchoolId, gpaPct, ielts, annualBudgetWan]);

  const handleRunAiEval = async (focusRegionName?: string) => {
    setAiLoading(true);
    try {
      const resumeSummary = `${resume.name}，本科：${resume.education.school} ${resume.education.major}，均分约 ${gpaPct}%，雅思 ${ielts}，年度预算约 ${annualBudgetWan} 万人民币，项目经历：${resume.projects.map((p) => p.name).join("、")}`;
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          task: "abroad_deep_eval",
          apiKey: aiConfig.apiKey,
          baseUrl: aiConfig.baseUrl,
          model: aiConfig.model,
          allowServerFallback: true,
          userProfileJson: JSON.stringify({
            gpaPct,
            ielts,
            annualBudgetWan,
            focusRegion: focusRegionName || "美/英/欧/港/澳/新 综合评估",
          }),
          resumeSummary,
          instruction: focusRegionName
            ? `请重点评估我申请「${focusRegionName}」硕士的录取概率、推荐冲稳保院校清单与英文文书包装建议`
            : "请结合我的 GPA、语言成绩、年度预算与主简历，推荐最适合的留学国家组合、QS 冲稳保名校清单及时间线行动建议",
        }),
      });
      const data = await res.json();
      if (res.ok && data?.evaluation) {
        setAiResult(data.evaluation as TrackDeepEvalResult);
        setDrawerRegionId(null);
        setDrawerSchoolId(null);
        triggerToast("大模型留学规划与定校报告已生成");
      } else {
        triggerToast(data?.error || "大模型分析失败，请核对 API 配置");
      }
    } catch {
      triggerToast("网络异常，请重试");
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 pb-20 space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pt-3">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-2xl sm:text-[30px] font-bold tracking-tight text-white">
              出国留学 · 6 大地区全景与 QS 定校
            </h1>
            <Badge variant="sky">美国 / 英国 / 欧洲 / 中国香港 / 中国澳门 / 新西兰</Badge>
          </div>
          <p className="text-xs sm:text-sm text-fg-secondary">
            一屏对比 6 大留学目的地学制、花销估算、申请难度与工签政策，动态校准均分与雅思匹配 29 所 QS 名校，直通国际英文 CV 与英文模拟面试。
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            onClick={() => void handleRunAiEval()}
            disabled={aiLoading}
            className="rounded-full gap-1.5 bg-[#e8d5ce] text-black hover:bg-[#f2e3dd]"
          >
            {aiLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            <span>{aiLoading ? "AI 定制方案中..." : "AI 留学定校规划"}</span>
          </Button>
          <Button
            variant="outline"
            onClick={() => router.push("/resume")}
            className="rounded-full gap-1.5"
          >
            <FileEdit className="w-3.5 h-3.5 text-[#e8d5ce]" />
            <span>国际英文 CV</span>
          </Button>
          <Button
            variant="outline"
            onClick={() => router.push("/studio")}
            className="rounded-full gap-1.5"
          >
            <Radio className="w-3.5 h-3.5 text-[#e8d5ce]" />
            <span>英文模拟面</span>
          </Button>
        </div>
      </div>

      {/* Compact Calibration Strip */}
      <SpotlightCard className="p-5 grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-fg-muted">本科加权均分（百分制）</span>
            <strong className="font-mono text-[#e8d5ce]">{gpaPct} 分</strong>
          </div>
          <input
            type="range"
            min={70}
            max={96}
            value={gpaPct}
            onChange={(e) => setGpaPct(Number(e.target.value))}
            className="w-full accent-[#e8d5ce]"
          />
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-fg-muted">雅思成绩（或托福等效）</span>
            <strong className="font-mono text-[#e8d5ce]">
              IELTS {ielts.toFixed(1)}
            </strong>
          </div>
          <input
            type="range"
            min={5.5}
            max={8.0}
            step={0.5}
            value={ielts}
            onChange={(e) => setIelts(Number(e.target.value))}
            className="w-full accent-[#e8d5ce]"
          />
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-fg-muted">年度留学预算上限</span>
            <strong className="font-mono text-emerald-300">
              ¥ {annualBudgetWan} 万/年
            </strong>
          </div>
          <input
            type="range"
            min={15}
            max={80}
            step={5}
            value={annualBudgetWan}
            onChange={(e) => setAnnualBudgetWan(Number(e.target.value))}
            className="w-full accent-emerald-400"
          />
        </div>
      </SpotlightCard>

      {/* Sub-Tabs */}
      <div className="inline-flex flex-wrap items-center gap-1 rounded-full bg-white/[0.04] border border-white/10 p-1">
        {[
          { id: "compare" as const, label: "6 大地区全景对比", icon: Globe2 },
          {
            id: "schools" as const,
            label: `QS 名校定校 (${ABROAD_UNIVERSITIES.length} 所)`,
            icon: GraduationCap,
          },
          { id: "timeline" as const, label: "5 步申请流程清单", icon: ListChecks },
          { id: "docs" as const, label: "文书与翻译清单 (PS/RL)", icon: FileEdit },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium cursor-pointer transition-all",
                active
                  ? "bg-white text-black font-semibold shadow-sm"
                  : "text-fg-secondary hover:text-white"
              )}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* AI Result */}
      <TrackAiEvalPanel
        title="AI 出国留学国家选择与定校深度报告"
        result={aiResult}
        onGoResume={() => router.push("/resume")}
        onGoStudio={() => router.push("/studio")}
      />

      {/* TAB 1: 6 DESTINATIONS COMPARISON (SLIM 3-ANCHOR CARDS) */}
      {activeTab === "compare" && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {ABROAD_REGIONS.map((reg) => {
            const fitsBudget = annualBudgetWan >= reg.annualCostMinWan;
            return (
              <SpotlightCard
                key={reg.id}
                interactive
                accent={fitsBudget ? "emerald" : "champagne"}
                onClick={() => setDrawerRegionId(reg.id)}
                className="p-5 flex flex-col justify-between gap-4"
              >
                {/* Anchor 1: Region Header + Budget Fit */}
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-baseline gap-2">
                      <h3 className="text-lg font-bold text-white">{reg.name}</h3>
                      <span className="text-[11px] font-mono text-fg-muted">
                        {reg.englishName}
                      </span>
                    </div>
                    <div className="mt-1 flex items-center gap-1 text-xs">
                      <span className="text-fg-muted mr-0.5 text-[11px]">
                        申请难度
                      </span>
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star
                          key={i}
                          className={cn(
                            "w-3 h-3",
                            i < reg.difficulty
                              ? "fill-amber-300 text-amber-300"
                              : "text-white/15"
                          )}
                        />
                      ))}
                    </div>
                  </div>
                  <span
                    className={cn(
                      "rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold border shrink-0",
                      fitsBudget
                        ? "bg-emerald-500/15 text-emerald-300 border-emerald-400/30"
                        : "bg-white/[0.05] text-fg-muted border-white/10"
                    )}
                  >
                    {fitsBudget ? "契合预算" : "略超预算"}
                  </span>
                </div>

                {/* Anchor 2: Duration & Annual Cost */}
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-xl bg-black/30 border border-white/[0.06] p-3">
                    <div className="text-[10.5px] text-fg-muted flex items-center gap-1">
                      <Clock className="w-3 h-3 text-[#e8d5ce]" />
                      主流学制
                    </div>
                    <div className="mt-1 text-xs font-semibold text-white">
                      {reg.duration}
                    </div>
                  </div>
                  <div className="rounded-xl bg-black/30 border border-white/[0.06] p-3">
                    <div className="text-[10.5px] text-fg-muted flex items-center gap-1">
                      <Wallet className="w-3 h-3 text-emerald-300" />
                      预估年花销
                    </div>
                    <div className="mt-1 text-xs font-semibold text-emerald-300 font-mono">
                      {reg.annualCostRmb}
                    </div>
                  </div>
                </div>

                {/* Anchor 3: QS Highlight & Drawer Cue */}
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/[0.08] text-[11px]">
                  <span className="text-fg-secondary truncate">
                    {reg.qsHighlight}
                  </span>
                  <span className="inline-flex items-center gap-0.5 text-[#e8d5ce] shrink-0 font-medium">
                    <span>攻略</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </SpotlightCard>
            );
          })}
        </div>
      )}

      {/* TAB 2: QS SCHOOLS SMART MATCHER */}
      {activeTab === "schools" && (
        <div className="space-y-4">
          {/* Single-row serene frosted toolbar */}
          <div className="flex flex-wrap items-center gap-2.5 rounded-2xl bg-white/[0.03] border border-white/10 px-3.5 py-2.5 backdrop-blur-md">
            <select
              value={selectedRegion}
              onChange={(e) =>
                setSelectedRegion(e.target.value as AbroadRegionId | "all")
              }
              aria-label="筛选留学地区"
              className="rounded-xl bg-black/40 border border-white/10 px-3 py-1.5 text-xs text-white outline-none focus:border-[#e8d5ce]/50"
            >
              <option value="all" className="bg-[#0d1322] text-white">全部 6 大地区</option>
              {ABROAD_REGIONS.map((r) => (
                <option key={r.id} value={r.id} className="bg-[#0d1322] text-white">
                  {r.name}
                </option>
              ))}
            </select>

            <div className="relative flex-1 min-w-[180px] max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-fg-muted" />
              <input
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="搜院校名称 / 强势方向..."
                className="w-full rounded-xl bg-black/40 border border-white/10 pl-8 pr-3 py-1.5 text-xs text-white placeholder:text-fg-muted outline-none focus:border-[#e8d5ce]/50"
              />
            </div>

            <div className="flex items-center gap-1 rounded-full bg-black/30 border border-white/10 p-0.5">
              {(["全部", "冲刺", "稳妥", "保底"] as MatchBand[]).map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => setBandFilter(b)}
                  className={cn(
                    "rounded-full px-2.5 py-1 text-[11px] transition-all cursor-pointer",
                    bandFilter === b
                      ? "bg-white text-black font-semibold"
                      : "text-white/65 hover:text-white"
                  )}
                >
                  {b}
                </button>
              ))}
            </div>

            <span className="ml-auto font-mono text-[11px] text-fg-muted">
              匹配 <strong className="text-[#e8d5ce]">{matchedSchools.length}</strong> 所
            </span>
          </div>

          {/* Slim 3-Anchor School Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {matchedSchools.map(({ u, band, budgetOk, budgetDiff }) => {
              const regionName =
                ABROAD_REGIONS.find((r) => r.id === u.regionId)?.name || "";
              return (
                <SpotlightCard
                  key={u.id}
                  interactive
                  accent={
                    !budgetOk
                      ? "rose"
                      : band === "保底"
                      ? "emerald"
                      : band === "稳妥"
                      ? "amber"
                      : "champagne"
                  }
                  onClick={() => setDrawerSchoolId(u.id)}
                  className="p-5 flex flex-col justify-between gap-4"
                >
                  {/* Anchor 1 */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-[11px] font-mono flex-wrap">
                        <span className="text-[#e8d5ce] font-semibold">
                          {u.qsEdition} #{u.qsRank}
                        </span>
                        <span className="text-fg-muted">·</span>
                        <span className="text-fg-muted">{regionName}</span>
                        {u.qsSourceType === "official" && (
                          <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[9.5px] text-emerald-300">
                            官方原值
                          </span>
                        )}
                      </div>
                      <h3 className="mt-1 text-base font-bold text-white truncate">
                        {u.name}
                      </h3>
                      <div className="text-[11px] font-mono text-fg-muted truncate">
                        {u.englishName}
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <span
                        className={cn(
                          "rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold border",
                          budgetOk
                            ? "bg-emerald-500/15 text-emerald-300 border-emerald-400/30"
                            : "bg-rose-500/15 text-rose-300 border-rose-400/35"
                        )}
                      >
                        {budgetOk
                          ? "预算内"
                          : `超预算 ¥${Math.abs(budgetDiff)}万`}
                      </span>
                      <span className="text-[10px] text-fg-muted">
                        规则参考：{band}
                      </span>
                    </div>
                  </div>

                  {/* Anchor 2 */}
                  <div className="grid grid-cols-3 gap-2 rounded-xl bg-black/30 border border-white/[0.06] p-2.5 text-center">
                    <div>
                      <div className="text-[10px] text-fg-muted">参考均分</div>
                      <div className="text-sm font-mono font-bold text-white tabular-nums">
                        {u.minGpaPct}%+
                      </div>
                    </div>
                    <div className="border-x border-white/[0.08]">
                      <div className="text-[10px] text-fg-muted">雅思线</div>
                      <div className="text-sm font-mono font-bold text-white tabular-nums">
                        {u.ieltsReq.toFixed(1)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-fg-muted">
                        全程估算({u.durationYears}年)
                      </div>
                      <div
                        className={cn(
                          "text-sm font-mono font-bold tabular-nums",
                          budgetOk ? "text-emerald-300" : "text-rose-300"
                        )}
                      >
                        ¥{u.totalCostWan}万
                      </div>
                    </div>
                  </div>

                  {/* Anchor 3 */}
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/[0.08] text-[11px]">
                    <span className="text-fg-secondary truncate">
                      {u.duration} · {u.strengths.slice(0, 2).join(" / ")}
                    </span>
                    <span className="inline-flex items-center gap-0.5 text-[#e8d5ce] shrink-0 font-medium">
                      <span>详情</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </SpotlightCard>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: 5-STEP APPLICATION TIMELINE & INTERACTIVE CHECKLIST */}
      {activeTab === "timeline" && (
        <div className="space-y-3.5">
          {ABROAD_TIMELINE_STAGES.map((stage) => {
            const doneCount = stage.checklist.filter((_, idx) =>
              checkedSteps.includes(`${stage.step}-${idx}`)
            ).length;
            return (
              <SpotlightCard
                key={stage.step}
                className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-4 items-start"
              >
                <div className="lg:col-span-4 space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex h-7 w-7 items-center justify-center rounded-xl bg-[#e8d5ce] text-black font-mono text-xs font-bold">
                      {stage.step}
                    </span>
                    <Badge variant="sky">{stage.period}</Badge>
                    <span className="ml-auto font-mono text-[11px] text-fg-muted">
                      {doneCount}/{stage.checklist.length}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-white pt-0.5">
                    {stage.title}
                  </h3>
                  <p className="text-xs text-fg-secondary leading-relaxed">
                    {stage.summary}
                  </p>
                </div>
                <div className="lg:col-span-8 space-y-2">
                  {stage.checklist.map((item, idx) => {
                    const key = `${stage.step}-${idx}`;
                    const done = checkedSteps.includes(key);
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => toggleCheck(key)}
                        className={cn(
                          "w-full flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-left text-xs transition-all cursor-pointer",
                          done
                            ? "bg-emerald-500/12 border-emerald-400/35 text-emerald-200 line-through"
                            : "bg-white/[0.03] border-white/10 text-white/90 hover:border-white/25"
                        )}
                      >
                        <CheckCircle2
                          className={cn(
                            "w-4 h-4 shrink-0",
                            done ? "text-emerald-400" : "text-white/25"
                          )}
                        />
                        <span>{item}</span>
                      </button>
                    );
                  })}
                </div>
              </SpotlightCard>
            );
          })}
        </div>
      )}

      {/* Region Detail Drawer */}
      <Drawer
        open={Boolean(activeDrawerRegion)}
        onClose={() => setDrawerRegionId(null)}
        title={activeDrawerRegion ? activeDrawerRegion.name : ""}
        subtitle={
          activeDrawerRegion
            ? `${activeDrawerRegion.englishName} · 学制 ${activeDrawerRegion.duration} · ${activeDrawerRegion.annualCostRmb}`
            : ""
        }
      >
        {activeDrawerRegion && (
          <div className="space-y-5">
            <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-4 space-y-2.5 text-xs leading-relaxed">
              <div>
                <span className="text-fg-muted">QS 排名与院校格局：</span>
                <span className="text-white/90">
                  {activeDrawerRegion.qsHighlight}
                </span>
              </div>
              <div>
                <span className="text-fg-muted">语言与标化要求：</span>
                <span className="text-white/90">
                  {activeDrawerRegion.languageReq} ·{" "}
                  {activeDrawerRegion.standardizedTest}
                </span>
              </div>
              <div>
                <span className="text-fg-muted">毕业工签与留任政策：</span>
                <span className="text-white/90">
                  {activeDrawerRegion.workVisa}
                </span>
              </div>
            </div>

            <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-4 space-y-2">
              <div className="text-xs font-semibold text-[#e8d5ce]">
                核心申请优势
              </div>
              {activeDrawerRegion.pros.map((p, i) => (
                <div
                  key={i}
                  className="text-xs text-white/85 flex items-start gap-2"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5 text-emerald-400" />
                  <span>{p}</span>
                </div>
              ))}
            </div>

            <div className="rounded-2xl bg-rose-500/10 border border-rose-400/20 p-4 space-y-1.5">
              <div className="text-xs font-semibold text-rose-200 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>需要留意的挑战</span>
              </div>
              {activeDrawerRegion.cons.map((c, i) => (
                <div key={i} className="text-xs text-rose-100/85">
                  · {c}
                </div>
              ))}
            </div>

            <div className="rounded-xl bg-white/[0.025] border border-white/[0.08] px-3.5 py-2.5 text-[11px] text-fg-muted leading-relaxed">
              语言与均分要求请以项目官网为准。费用为估算，受汇率和生活开支影响。
            </div>

            <div className="flex flex-col sm:flex-row gap-2 pt-2">
              <Button
                onClick={() => void handleRunAiEval(activeDrawerRegion.name)}
                disabled={aiLoading}
                className="flex-1 rounded-full gap-1.5 bg-[#e8d5ce] text-black hover:bg-[#f2e3dd]"
              >
                <Sparkles className="w-4 h-4" />
                <span>AI 评估申请该地区方案</span>
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  setSelectedRegion(activeDrawerRegion.id);
                  setDrawerRegionId(null);
                  setActiveTab("schools");
                }}
                className="rounded-full"
              >
                查看该地区 QS 名校
              </Button>
            </div>
          </div>
        )}
      </Drawer>

      {/* School Detail Drawer */}
      <Drawer
        open={Boolean(activeDrawerSchool)}
        onClose={() => setDrawerSchoolId(null)}
        title={activeDrawerSchool ? activeDrawerSchool.u.name : ""}
        subtitle={
          activeDrawerSchool
            ? `${activeDrawerSchool.u.englishName} · ${activeDrawerSchool.u.qsEdition} #${activeDrawerSchool.u.qsRank} · ${activeDrawerSchool.regionName}`
            : ""
        }
      >
        {activeDrawerSchool && (
          <div className="space-y-5">
            <div className="grid grid-cols-3 gap-2.5 text-center">
              <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-3">
                <div className="text-[10.5px] text-fg-muted">均分差（规则参考）</div>
                <div
                  className={cn(
                    "mt-0.5 text-base font-mono font-bold",
                    activeDrawerSchool.gpaGap >= 0
                      ? "text-emerald-300"
                      : "text-rose-300"
                  )}
                >
                  {activeDrawerSchool.gpaGap >= 0 ? "+" : ""}
                  {activeDrawerSchool.gpaGap} 分
                </div>
                <div className="text-[10px] text-fg-muted mt-0.5">
                  参考 {activeDrawerSchool.u.minGpaPct}%+
                </div>
              </div>
              <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-3">
                <div className="text-[10.5px] text-fg-muted">语言差值</div>
                <div
                  className={cn(
                    "mt-0.5 text-base font-mono font-bold",
                    activeDrawerSchool.langGap >= 0
                      ? "text-emerald-300"
                      : "text-rose-300"
                  )}
                >
                  {activeDrawerSchool.langGap >= 0 ? "+" : ""}
                  {activeDrawerSchool.langGap.toFixed(1)}
                </div>
                <div className="text-[10px] text-fg-muted mt-0.5">
                  雅思 {activeDrawerSchool.u.ieltsReq.toFixed(1)}
                </div>
              </div>
              <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-3">
                <div className="text-[10.5px] text-fg-muted">
                  预算核对（{activeDrawerSchool.u.durationYears} 年）
                </div>
                <div
                  className={cn(
                    "mt-0.5 text-base font-mono font-bold",
                    activeDrawerSchool.budgetOk
                      ? "text-emerald-300"
                      : "text-rose-300"
                  )}
                >
                  {activeDrawerSchool.budgetOk
                    ? `¥${activeDrawerSchool.u.totalCostWan}万`
                    : `超预算 ¥${Math.abs(activeDrawerSchool.budgetDiff)}万`}
                </div>
                <div className="text-[10px] text-fg-muted mt-0.5">
                  上限 ¥{activeDrawerSchool.totalBudgetCap}万（{annualBudgetWan}×{activeDrawerSchool.u.durationYears}年）
                </div>
              </div>
            </div>

            {(activeDrawerSchool.u.qsSourceUrl ||
              activeDrawerSchool.u.tuitionSourceUrl ||
              activeDrawerSchool.u.tuitionNote) && (
              <div className="rounded-2xl bg-emerald-500/[0.06] border border-emerald-400/25 p-4 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-white">官方出处与学费说明</span>
                  <Badge variant="emerald">官方原值</Badge>
                </div>
                {activeDrawerSchool.u.tuitionNote && (
                  <p className="text-white/85 leading-relaxed">
                    {activeDrawerSchool.u.tuitionNote}
                  </p>
                )}
                <div className="flex flex-wrap gap-3 pt-1">
                  {activeDrawerSchool.u.qsSourceUrl && (
                    <a
                      href={activeDrawerSchool.u.qsSourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] text-[#e8d5ce] hover:underline"
                    >
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                      <span>
                        {activeDrawerSchool.u.qsEdition} 官方页面 (#
                        {activeDrawerSchool.u.qsRank})
                      </span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                  {activeDrawerSchool.u.tuitionSourceUrl && (
                    <a
                      href={activeDrawerSchool.u.tuitionSourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] text-[#e8d5ce] hover:underline"
                    >
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                      <span>查看官方学费细则</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </div>
            )}

            <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-4 space-y-2.5">
              <div className="text-xs font-semibold text-white">优势学科与项目方向</div>
              <div className="flex flex-wrap gap-1.5">
                {activeDrawerSchool.u.strengths.map((s, i) => (
                  <Badge key={i} variant="default">
                    {s}
                  </Badge>
                ))}
              </div>
            </div>

            <div className="rounded-xl bg-white/[0.025] border border-white/[0.08] px-3.5 py-2.5 text-[11px] text-fg-muted leading-relaxed">
              语言与均分要求请以项目官网为准。费用为估算，受汇率和生活开支影响。
            </div>

            <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-4 space-y-2">
              <div className="text-xs font-semibold text-white">
                申请文书选段（Personal Statement / SoP，复盘将直接回跳到此处原句）
              </div>
              <textarea
                value={statementDraft}
                onChange={(e) => setStatementDraft(e.target.value)}
                rows={3}
                className="w-full rounded-xl border border-white/15 bg-black/35 p-2.5 text-xs text-white outline-none focus:border-[#e6cf98]"
                placeholder="Paste a paragraph of your Personal Statement / SoP..."
              />
            </div>

            <div className="flex flex-col sm:flex-row gap-2 pt-2">
              <Button
                onClick={() => {
                  const pCase = createAbroadCaseFromStatement({
                    owner: accountScope,
                    universityName: activeDrawerSchool.u.name,
                    programName:
                      activeDrawerSchool.u.strengths[0] ||
                      "Graduate Computer Science",
                    statementText: statementDraft,
                  });
                  saveUserPracticeCase(accountScope, pCase);
                  triggerToast(
                    `已带入 ${activeDrawerSchool.u.name} 与申请文书进入英文模拟面试`
                  );
                  router.push("/defense-lab?scenario=abroad&tab=stage");
                }}
                className="flex-1 min-h-[44px] rounded-full gap-1.5 bg-[#e8d5ce] text-black hover:bg-[#f2e3dd]"
              >
                <Radio className="w-4 h-4" />
                <span>带目标项目与文书进入英文模拟面</span>
              </Button>
              <Button
                variant="outline"
                onClick={() =>
                  void handleRunAiEval(
                    `${activeDrawerSchool.regionName} - ${activeDrawerSchool.u.name}`
                  )
                }
                disabled={aiLoading}
                className="min-h-[44px] rounded-full gap-1.5"
              >
                <Sparkles className="w-4 h-4" />
                <span>AI 评估申请概率</span>
              </Button>
            </div>
          </div>
        )}
      </Drawer>

      {/* TAB 4: OVERSEAS DOCUMENT & TRANSLATION TOOLKIT (PS / RL / Bilingual Glossary) */}
      {activeTab === "docs" && (
        <div className="space-y-5">
          {/* PS / SoP 4-Part Framework */}
          <SpotlightCard className="p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-white">
                  Personal Statement / SoP 个人陈述 4 段式高分结构
                </h3>
                <p className="text-xs text-fg-muted mt-0.5">
                  提炼自 120+ 份英美港新真实申请文书规律，直接套用结构避免写成长篇流水账
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  size="sm"
                  onClick={() => {
                    const pCase = createAbroadCaseFromStatement({
                      owner: accountScope,
                      universityName: "Target Overseas Program",
                      programName: "MSc Computer Science / AI",
                      statementText: statementDraft,
                    });
                    saveUserPracticeCase(accountScope, pCase);
                    triggerToast("已带入申请文书进入英文模拟面试");
                    router.push("/defense-lab?scenario=abroad&tab=stage");
                  }}
                  className="min-h-[40px] rounded-full"
                >
                  <Radio className="w-3.5 h-3.5" />
                  <span>带文书进入英文模拟面试</span>
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => router.push("/resume")}
                  className="min-h-[40px] rounded-full"
                >
                  去配套打磨 LSE/Oxford/Harvard 英文 CV
                </Button>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {ABROAD_PS_FRAMEWORK.map((sec) => (
                <div
                  key={sec.step}
                  className="rounded-xl border border-white/10 bg-black/30 p-4 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#e8d5ce]">
                      {sec.step} · {sec.title}
                    </span>
                    <Badge variant="default">{sec.wordRatio}</Badge>
                  </div>
                  <p className="text-xs text-white/85 leading-relaxed">{sec.goal}</p>
                  <div className="rounded-lg bg-white/[0.04] border border-white/8 px-3 py-2 font-mono text-[11px] text-sky-200/90 leading-relaxed">
                    {sec.englishStarter}
                  </div>
                  <p className="text-[11px] text-amber-200/85">避坑：{sec.pitfall}</p>
                </div>
              ))}
            </div>
          </SpotlightCard>

          {/* Reference Letter Templates */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {ABROAD_RL_TEMPLATES.map((rl) => (
              <SpotlightCard key={rl.id} className="p-5 space-y-3">
                <div>
                  <h4 className="text-sm font-bold text-white">{rl.role}</h4>
                  <p className="text-[11.5px] text-fg-muted mt-0.5">{rl.bestFor}</p>
                </div>
                <ul className="list-disc pl-4 space-y-1 text-xs text-white/85 leading-relaxed">
                  {rl.structure.map((s, idx) => (
                    <li key={idx}>{s}</li>
                  ))}
                </ul>
                <div className="rounded-xl bg-black/35 border border-white/10 p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-medium text-[#e8d5ce]">
                      英文开篇参考范例
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        void navigator.clipboard?.writeText(rl.sampleSnippet);
                        triggerToast("已复制推荐信英文参考范例");
                      }}
                      className="text-[11px] text-sky-300 hover:underline cursor-pointer"
                    >
                      一键复制
                    </button>
                  </div>
                  <p className="font-mono text-[11px] text-fg-secondary leading-relaxed">
                    {rl.sampleSnippet}
                  </p>
                </div>
              </SpotlightCard>
            ))}
          </div>

          {/* Bilingual Proof & Award Translation Table */}
          <SpotlightCard className="p-5 space-y-3">
            <div>
              <h3 className="text-sm font-bold text-white">
                留学申请证明件与 CV 奖项高频中英翻译对照清单
              </h3>
              <p className="text-xs text-fg-muted mt-0.5">
                涵盖在读证明、成绩单、国家奖学金、挑战杯/数模/ICPC 等高频条目，点击即可复制标准英文译法
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {ABROAD_TRANSLATION_GLOSSARY.map((item, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    void navigator.clipboard?.writeText(item.en);
                    triggerToast(`已复制：${item.en}`);
                  }}
                  className="text-left rounded-xl border border-white/10 bg-black/30 hover:border-[#e8d5ce]/40 p-3 space-y-1 transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-white">
                      {item.zh}
                    </span>
                    <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] text-[#e8d5ce]">
                      {item.category}
                    </span>
                  </div>
                  <div className="font-mono text-[11px] text-sky-200/95">
                    {item.en}
                  </div>
                  {item.note && (
                    <div className="text-[10.5px] text-fg-muted">{item.note}</div>
                  )}
                </button>
              ))}
            </div>
          </SpotlightCard>
        </div>
      )}

      <p className="text-center text-[11px] text-fg-muted pt-2">
        QS 名次以标注年份为准，费用为估算。
      </p>
    </div>
  );
}
