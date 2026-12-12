"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Landmark,
  Sparkles,
  Search,
  BookOpen,
  Mic,
  Radio,
  Loader2,
  ShieldCheck,
  CheckCircle2,
  MapPin,
  ChevronRight,
  Flame,
  ExternalLink,
  Star,
  FileSearch,
  Trash2,
} from "lucide-react";
import { SpotlightCard } from "@/components/ui/spotlight-card";
import { Drawer } from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  KAOGONG_INTERVIEW_QUESTIONS,
  KAOGONG_HOT_TOPICS,
  KAOGONG_TIPS,
  evaluateKaogongEligibility,
  type KaogongExamType,
  type KaogongPosition,
} from "@/data/kaogong-data";
import { useFlowStage } from "@/lib/flowstage-store";
import { createKaogongCaseFromPosition } from "@/lib/practice-case/demo-cases";
import { saveUserPracticeCase } from "@/lib/practice-case/storage";
import {
  TrackAiEvalPanel,
  type TrackDeepEvalResult,
} from "@/components/features/tracks/track-ai-eval-panel";
import {
  KaogongQuestionDrillSection,
  KaogongHotTopicsSection,
} from "@/components/features/tracks/kaogong-drill-and-topics";
import {
  loadLiveKaogongQuestions,
  loadLiveKaogongTopics,
} from "@/lib/kaogong-live-storage";
import {
  KaogongRadarPanel,
  ALL_CHINA_PROVINCES,
  type LiveTelemetry,
} from "@/components/features/tracks/kaogong-radar-panel";
import { cn } from "@/lib/utils";

type KaogongTab = "positions" | "interview" | "topics" | "tips";
type SystemSector =
  | "全部"
  | "党政机关"
  | "公检法执法"
  | "医院卫健"
  | "学校教育"
  | "社区基层";
type SortMode = "relevance" | "headcount" | "latest";

const MAJOR_DISCIPLINE_OPTIONS: { label: string; value: string; keywords: string[] }[] = [
  { label: "全部 / 不限专业", value: "", keywords: [] },
  { label: "计算机与软件", value: "计算机", keywords: ["计算机", "软件", "信息", "网络", "数据", "人工智能", "数字"] },
  { label: "电子信息与通信", value: "电子信息", keywords: ["电子", "通信", "自动化", "信息", "计算机"] },
  { label: "法学与政法", value: "法学", keywords: ["法", "司法", "检察", "法院", "调解", "公安", "执法"] },
  { label: "财会审计", value: "会计", keywords: ["会计", "财务", "审计", "财会", "税务", "财政"] },
  { label: "经济与金融", value: "经济学", keywords: ["经济", "金融", "财政", "税务", "统计", "银行"] },
  { label: "汉语言与新闻", value: "汉语言文学", keywords: ["汉语言", "中文", "新闻", "宣传", "文字", "文秘", "综合"] },
  { label: "数学与统计", value: "统计学", keywords: ["统计", "数学", "数据", "经济", "分析"] },
  { label: "医学与卫健", value: "医学", keywords: ["医", "护", "药", "卫健", "医院", "临床", "疾控", "卫生院", "保健院"] },
  { label: "教育与师范", value: "教育学", keywords: ["教", "师范", "中学", "小学", "幼儿园", "学院", "大学", "辅导员"] },
  { label: "土木水利与交通", value: "土木工程", keywords: ["土木", "水利", "交通", "住建", "规划", "工程", "建筑"] },
  { label: "农林与生态", value: "农林", keywords: ["农", "林", "生态", "环保", "畜牧", "水利"] },
];

function matchSystemSector(pos: KaogongPosition, sector: SystemSector): boolean {
  if (sector === "全部") return true;
  const hay = `${pos.org} ${pos.title} ${pos.department || ""}`;
  if (sector === "医院卫健") return /(医院|卫健|卫生院|保健院|疾控|医疗|医共体|护理)/.test(hay);
  if (sector === "学校教育") return /(中学|小学|幼儿园|学院|大学|学校|教育|教师|师范|辅导员)/.test(hay);
  if (sector === "公检法执法") return /(公安|法院|检察|司法|调解|城管|执法|警|治安|联防)/.test(hay);
  if (sector === "社区基层") return /(社区|街道|乡镇|农村|村|网格|信访|民政|协管)/.test(hay);
  return /(税务|海关|金融监管|统计|发改|人社|数据局|财政|政府|机关|委员会|办公厅|公务员|省考|国考)/.test(hay);
}

function sanitizeMajorInput(raw?: string): string {
  const cleaned = (raw || "").trim();
  if (!cleaned) return "";
  // 防止将成绩/绩点/分数段误填为专业名称
  if (/(gpa|绩点|\d+\s*\/\s*\d+|前\s*\d+%|\d{2,3}\s*分)/i.test(cleaned)) {
    return "";
  }
  // 防止将课程清单（如「数据结构、计算机网络、操作系统、编译原理」）误当作本科专业
  if (
    /(数据结构|计算机网络|操作系统|编译原理|高等数学|线性代数|概率论|离散数学|数据库原理|算法分析)/.test(
      cleaned
    ) ||
    ((cleaned.match(/[、，,;/]/g)?.length ?? 0) >= 2 && cleaned.length > 14)
  ) {
    return "";
  }
  return cleaned.replace(/[（(][^）)]*(gpa|绩点|\d)[^）)]*[）)]/gi, "").trim();
}

export function KaogongHub() {
  const router = useRouter();
  const {
    accountScope,
    resume,
    aiConfig,
    setWorkflowTrack,
    triggerToast,
  } = useFlowStage();

  const [activeTab, setActiveTab] = useState<KaogongTab>("positions");
  const [liveQCount, setLiveQCount] = useState(0);
  const [liveTCount, setLiveTCount] = useState(0);

  useEffect(() => {
    setLiveQCount(loadLiveKaogongQuestions().length);
    setLiveTCount(loadLiveKaogongTopics().length);
  }, []);
  const [poolView, setPoolView] = useState<"live" | "saved">("live");
  const [liveResults, setLiveResults] = useState<KaogongPosition[]>([]);
  const [savedPositions, setSavedPositions] = useState<KaogongPosition[]>([]);
  const [lastTelemetry, setLastTelemetry] = useState<LiveTelemetry | null>(null);

  const [examFilter, setExamFilter] = useState<KaogongExamType | "全部">("全部");
  const [regionFilter, setRegionFilter] = useState<string>("全部");
  const [majorPreset, setMajorPreset] = useState<string>("");
  const [userMajor, setUserMajor] = useState(() =>
    sanitizeMajorInput(resume.education.major)
  );
  const [degreeFilter, setDegreeFilter] = useState<
    "全部" | "大专及以上" | "本科及以上" | "硕士及以上"
  >("全部");
  const [sectorFilter, setSectorFilter] = useState<SystemSector>("全部");
  const [sortMode, setSortMode] = useState<SortMode>("relevance");
  const [isPartyMember, setIsPartyMember] = useState(false);
  const [isFreshGrad, setIsFreshGrad] = useState(true);
  const [hasMaster, setHasMaster] = useState(false);
  const [hasTwoYearExp, setHasTwoYearExp] = useState(false);
  const [onlyWithHeadcount, setOnlyWithHeadcount] = useState(false);
  const [onlyEligible, setOnlyEligible] = useState(false);
  const [keyword, setKeyword] = useState("");
  const [visibleCount, setVisibleCount] = useState(36);
  const [tipSubject, setTipSubject] = useState<
    "全部" | "行测" | "申论" | "面试" | "选岗避坑"
  >("全部");
  const [selectedPosId, setSelectedPosId] = useState<string | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailBodyMap, setDetailBodyMap] = useState<Record<string, { deadline?: string; bodyPreview: string }>>({});

  const [aiLoading, setAiLoading] = useState(false);
  const [aiResult, setAiResult] = useState<TrackDeepEvalResult | null>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem("flowstage-kaogong-saved-positions-v2");
      if (raw) {
        const parsed = JSON.parse(raw) as KaogongPosition[];
        if (Array.isArray(parsed)) setSavedPositions(parsed);
      }
    } catch {
      // ignore
    }
  }, []);

  const persistSaved = (next: KaogongPosition[]) => {
    setSavedPositions(next);
    try {
      window.localStorage.setItem(
        "flowstage-kaogong-saved-positions-v2",
        JSON.stringify(next.slice(0, 1500))
      );
    } catch {
      // ignore
    }
  };

  const handleReplaceLiveResults = (
    items: KaogongPosition[],
    info: LiveTelemetry
  ) => {
    setLiveResults(items);
    setLastTelemetry(info);
    setPoolView("live");
    setVisibleCount(36);
  };

  const handleAddSavedPositions = (items: KaogongPosition[], msg: string) => {
    setSavedPositions((prev) => {
      const seen = new Set(
        prev.map((x) => x.sourceUrl || `${x.org}|${x.title}|${x.positionCode || ""}`)
      );
      const uniqueNew = items.filter((it) => {
        const k = it.sourceUrl || `${it.org}|${it.title}|${it.positionCode || ""}`;
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
      });
      const next = [...uniqueNew, ...prev];
      try {
        window.localStorage.setItem(
          "flowstage-kaogong-saved-positions-v2",
          JSON.stringify(next.slice(0, 1500))
        );
      } catch {
        // ignore
      }
      return next;
    });
    setPoolView("saved");
    setVisibleCount(36);
    triggerToast(msg);
  };

  const isPositionSaved = (pos: KaogongPosition) => {
    const key = pos.sourceUrl || `${pos.org}|${pos.title}|${pos.positionCode || ""}`;
    return savedPositions.some(
      (x) => (x.sourceUrl || `${x.org}|${x.title}|${x.positionCode || ""}`) === key
    );
  };

  const toggleSavePosition = (pos: KaogongPosition) => {
    const key = pos.sourceUrl || `${pos.org}|${pos.title}|${pos.positionCode || ""}`;
    const exists = savedPositions.some(
      (x) => (x.sourceUrl || `${x.org}|${x.title}|${x.positionCode || ""}`) === key
    );
    if (exists) {
      persistSaved(
        savedPositions.filter(
          (x) => (x.sourceUrl || `${x.org}|${x.title}|${x.positionCode || ""}`) !== key
        )
      );
      triggerToast(`已移出收藏池：${pos.org}`);
    } else {
      persistSaved([pos, ...savedPositions]);
      triggerToast(`已收藏至对比池：${pos.org}`);
    }
  };

  const handleInspectDetailBody = async (pos: KaogongPosition) => {
    if (!pos.sourceUrl) {
      triggerToast("该条记录缺少原文链接");
      return;
    }
    setDetailLoading(true);
    try {
      const res = await fetch("/api/kaogong-fetch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "inspect_detail", url: pos.sourceUrl }),
      });
      const data = await res.json();
      if (!res.ok || !data.detail) {
        triggerToast(data.error || "公告正文拉取失败，请直接点击原文链接查看");
        return;
      }
      const d = data.detail as {
        positionCode?: string;
        majorReq: string;
        degreeReq: KaogongPosition["degreeReq"];
        partyRequired: boolean;
        freshGradOnly: boolean;
        workExpReq: string;
        headcount?: number;
        deadline?: string;
        bodyPreview: string;
      };
      setDetailBodyMap((prev) => ({
        ...prev,
        [pos.id]: { deadline: d.deadline, bodyPreview: d.bodyPreview },
      }));
      const patch = (list: KaogongPosition[]) =>
        list.map((item) =>
          item.id === pos.id
            ? {
                ...item,
                positionCode: d.positionCode || item.positionCode,
                majorReq: d.majorReq || item.majorReq,
                acceptsAnyMajor: /不限|多专业/.test(d.majorReq),
                degreeReq: d.degreeReq || item.degreeReq,
                partyRequired: d.partyRequired,
                freshGradOnly: d.freshGradOnly,
                workExpReq: d.workExpReq || item.workExpReq,
                headcount: d.headcount || item.headcount,
                scoreRangeNote: d.deadline
                  ? `报名时间：${d.deadline}`
                  : item.scoreRangeNote,
              }
            : item
        );
      setLiveResults((prev) => patch(prev));
      setSavedPositions((prev) => patch(prev));
      triggerToast("已实时提取公告正文中的专业、学历与报名信息！");
    } catch {
      triggerToast("拉取公告正文超时，请点击原文链接直接浏览");
    } finally {
      setDetailLoading(false);
    }
  };

  const activeSourceList = poolView === "live" ? liveResults : savedPositions;

  const evaluatedPositions = useMemo(() => {
    const selectedPresetObj = MAJOR_DISCIPLINE_OPTIONS.find(
      (o) => o.value === majorPreset && o.value !== ""
    );
    const effectiveMajor = userMajor.trim() || majorPreset.trim();

    const mapped = activeSourceList
      .filter((p) => {
        if (examFilter !== "全部" && p.examType !== examFilter) return false;
        if (
          regionFilter !== "全部" &&
          p.region !== regionFilter &&
          p.region !== "全国多省"
        ) {
          return false;
        }
        if (degreeFilter !== "全部" && p.degreeReq !== degreeFilter) return false;
        if (!matchSystemSector(p, sectorFilter)) return false;
        if (onlyWithHeadcount && (!p.headcount || p.headcount <= 0)) return false;
        if (keyword.trim()) {
          const kw = keyword.trim().toLowerCase();
          const hay = `${p.org} ${p.department || ""} ${p.title} ${p.positionCode || ""} ${p.region} ${p.majorReq}`.toLowerCase();
          if (!hay.includes(kw)) return false;
        }
        return true;
      })
      .map((pos) => {
        const hay = `${pos.org} ${pos.title} ${pos.majorReq}`.toLowerCase();
        const presetHit = selectedPresetObj
          ? selectedPresetObj.keywords.some((k) => hay.includes(k.toLowerCase()))
          : false;
        const posForEval: KaogongPosition = presetHit
          ? { ...pos, acceptsAnyMajor: true }
          : pos;
        return {
          pos,
          presetHit,
          eligibility: evaluateKaogongEligibility(posForEval, {
            major: effectiveMajor,
            isFreshGrad,
            isPartyMember,
            hasMaster,
            hasTwoYearExp,
          }),
        };
      })
      .filter((item) => (!onlyEligible ? true : item.eligibility.status === "eligible"));

    if (sortMode === "headcount") {
      mapped.sort((a, b) => (b.pos.headcount || 0) - (a.pos.headcount || 0));
    } else if (sortMode === "relevance") {
      const rank = (x: (typeof mapped)[number]) =>
        (x.eligibility.status === "eligible" ? 10 : x.eligibility.status === "manual_check" ? 4 : 0) +
        (x.presetHit ? 5 : 0) +
        (x.pos.headcount ? 1 : 0);
      mapped.sort((a, b) => rank(b) - rank(a));
    }

    return mapped;
  }, [
    activeSourceList,
    examFilter,
    regionFilter,
    degreeFilter,
    sectorFilter,
    sortMode,
    majorPreset,
    userMajor,
    isPartyMember,
    isFreshGrad,
    hasMaster,
    hasTwoYearExp,
    onlyWithHeadcount,
    onlyEligible,
    keyword,
  ]);

  const eligibleCount = useMemo(
    () =>
      evaluatedPositions.filter((x) => x.eligibility.status === "eligible").length,
    [evaluatedPositions]
  );

  const selectedEntry = useMemo(
    () => evaluatedPositions.find((x) => x.pos.id === selectedPosId) || null,
    [evaluatedPositions, selectedPosId]
  );
  const selectedPos = selectedEntry?.pos ?? null;

  const filteredTips = useMemo(
    () =>
      tipSubject === "全部"
        ? KAOGONG_TIPS
        : KAOGONG_TIPS.filter((t) => t.subject === tipSubject),
    [tipSubject]
  );

  const handleRunAiEval = async (focusOrg?: string) => {
    setAiLoading(true);
    try {
      const resumeSummary = `${resume.name}，学历专业：${resume.education.school} ${resume.education.degree} ${resume.education.major}，政治面貌：${isPartyMember ? "中共党员" : "共青团员/群众"}，是否应届：${isFreshGrad ? "是" : "否"}`;
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          task: "kaogong_deep_eval",
          apiKey: aiConfig.apiKey,
          baseUrl: aiConfig.baseUrl,
          model: aiConfig.model,
          allowServerFallback: true,
          userProfileJson: JSON.stringify({
            examPreference: examFilter,
            userMajor: userMajor || "未填写",
            isPartyMember,
            isFreshGrad,
            hasMaster,
            matchedCount: eligibleCount,
            focusOrg: focusOrg || "国考/省考/选调生/事业编综合规划",
          }),
          resumeSummary,
          instruction: focusOrg
            ? `请分析我备考「${focusOrg}」的资格核查重点、行测申论训练方法及结构化面试策略（不承诺稳进分或上岸成功率）`
            : "请根据我的专业与身份条件，分析国考、省考、选调生、事业编四条通道的报考资格核对清单及提分重点（不输出虚构成功率）",
        }),
      });
      const data = await res.json();
      if (res.ok && data?.evaluation) {
        setAiResult(data.evaluation as TrackDeepEvalResult);
        setSelectedPosId(null);
        triggerToast("大模型公考选岗与备考策略已生成");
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
              考公考编 · 选岗进面与面试压测
            </h1>
            <Badge variant="sky">国考 / 省考 / 选调 / 事业编</Badge>
          </div>
          <p className="text-xs sm:text-sm text-fg-secondary">
            零虚构预设岗：先选地域、考类与专业条件，一键并发实时拉取全国 31 省市真实招录，或跳转各大官方/职位库用免装书签插件单条/整表批量抓回分析；配套 {KAOGONG_INTERVIEW_QUESTIONS.length + liveQCount} 道真题刷题与 {KAOGONG_HOT_TOPICS.length + liveTCount} 专题时政金句库（支持从今日实时新闻持续扩展）。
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
            <span>{aiLoading ? "AI 分析选岗中..." : "AI 智能选岗诊断"}</span>
          </Button>
          <Button
            variant="outline"
            onClick={() => router.push("/studio")}
            className="rounded-full gap-1.5"
          >
            <Radio className="w-3.5 h-3.5 text-[#e8d5ce]" />
            <span>结构化面试演练</span>
          </Button>
        </div>
      </div>

      {/* Sub-Tabs */}
      <div className="inline-flex flex-wrap items-center gap-1 rounded-full bg-white/[0.04] border border-white/10 p-1">
        {[
          { id: "positions" as const, label: "智能选岗核对", icon: Landmark },
          {
            id: "interview" as const,
            label: `面试真题专项刷题 (${KAOGONG_INTERVIEW_QUESTIONS.length + liveQCount})`,
            icon: Mic,
          },
          {
            id: "topics" as const,
            label: `时政热点与金句库 (${KAOGONG_HOT_TOPICS.length + liveTCount})`,
            icon: Flame,
          },
          {
            id: "tips" as const,
            label: `行测 / 申论 / 面试攻略 (${KAOGONG_TIPS.length})`,
            icon: BookOpen,
          },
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

      {/* AI Deep Result */}
      <TrackAiEvalPanel
        title="AI 考公考编选岗与上岸提分报告"
        result={aiResult}
        onGoStudio={() => router.push("/studio")}
      />

      {/* TAB 1: REAL-TIME KAOGONG RADAR (ZERO FAKE PRESETS) */}
      {activeTab === "positions" && (
        <div className="space-y-4">
          {/* Step 1: Full Multi-Dimensional Filter Bar (Region, ExamType, 12 Major Disciplines, Degree, Sector, Sort) */}
          <div className="space-y-2.5 rounded-2xl bg-white/[0.04] border border-white/12 px-4 py-3.5 backdrop-blur-xl">
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={regionFilter}
                onChange={(e) => {
                  setRegionFilter(e.target.value);
                  setVisibleCount(36);
                }}
                aria-label="选择目标地域省份"
                className="rounded-xl bg-[#0d1322] border border-[#e8d5ce]/35 px-3 py-1.5 text-xs text-white outline-none focus:border-[#e8d5ce]"
              >
                <option value="全部" className="bg-[#0d1322] text-white">全国 31 省市（全部地域）</option>
                {ALL_CHINA_PROVINCES.map((r) => (
                  <option key={r} value={r} className="bg-[#0d1322] text-white">
                    {r}
                  </option>
                ))}
              </select>

              <select
                value={examFilter}
                onChange={(e) =>
                  setExamFilter(e.target.value as KaogongExamType | "全部")
                }
                aria-label="筛选考试类别"
                className="rounded-xl bg-[#0d1322] border border-[#e8d5ce]/35 px-3 py-1.5 text-xs text-white outline-none focus:border-[#e8d5ce]"
              >
                <option value="全部" className="bg-[#0d1322] text-white">全部考类</option>
                <option value="国考" className="bg-[#0d1322] text-white">国家公务员（国考）</option>
                <option value="省考" className="bg-[#0d1322] text-white">省考联考</option>
                <option value="选调生" className="bg-[#0d1322] text-white">定向/普通选调生</option>
                <option value="事业编" className="bg-[#0d1322] text-white">事业单位招聘</option>
              </select>

              <select
                value={majorPreset}
                onChange={(e) => {
                  setMajorPreset(e.target.value);
                  setUserMajor(e.target.value);
                }}
                aria-label="选择学科专业大类"
                className="rounded-xl bg-[#0d1322] border border-[#e8d5ce]/35 px-3 py-1.5 text-xs text-white outline-none focus:border-[#e8d5ce]"
              >
                {MAJOR_DISCIPLINE_OPTIONS.map((opt) => (
                  <option key={opt.label} value={opt.value} className="bg-[#0d1322] text-white">
                    {opt.label}
                  </option>
                ))}
              </select>

              <div className="relative flex-1 min-w-[160px] max-w-[220px]">
                <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-fg-muted" />
                <input
                  value={userMajor}
                  onChange={(e) => {
                    setUserMajor(e.target.value);
                    if (!e.target.value.trim()) setMajorPreset("");
                  }}
                  placeholder="自定义细分专业（如：软件工程）"
                  aria-label="自定义细分专业"
                  className="w-full rounded-xl bg-black/50 border border-white/12 pl-8 pr-3 py-1.5 text-xs text-white placeholder:text-fg-muted outline-none focus:border-[#e8d5ce]"
                />
              </div>

              <select
                value={degreeFilter}
                onChange={(e) =>
                  setDegreeFilter(
                    e.target.value as "全部" | "大专及以上" | "本科及以上" | "硕士及以上"
                  )
                }
                aria-label="筛选学历要求"
                className="rounded-xl bg-[#0d1322] border border-white/12 px-2.5 py-1.5 text-xs text-white outline-none focus:border-[#e8d5ce]/50"
              >
                <option value="全部" className="bg-[#0d1322] text-white">全部学历</option>
                <option value="大专及以上" className="bg-[#0d1322] text-white">大专及以上</option>
                <option value="本科及以上" className="bg-[#0d1322] text-white">本科及以上</option>
                <option value="硕士及以上" className="bg-[#0d1322] text-white">硕士及以上</option>
              </select>

              <select
                value={sectorFilter}
                onChange={(e) => setSectorFilter(e.target.value as SystemSector)}
                aria-label="筛选系统行业"
                className="rounded-xl bg-[#0d1322] border border-white/12 px-2.5 py-1.5 text-xs text-white outline-none focus:border-[#e8d5ce]/50"
              >
                <option value="全部" className="bg-[#0d1322] text-white">全部系统/行业</option>
                <option value="党政机关" className="bg-[#0d1322] text-white">党政与税务海关</option>
                <option value="公检法执法" className="bg-[#0d1322] text-white">公检法与行政执法</option>
                <option value="医院卫健" className="bg-[#0d1322] text-white">医院与卫健系统</option>
                <option value="学校教育" className="bg-[#0d1322] text-white">学校与教育系统</option>
                <option value="社区基层" className="bg-[#0d1322] text-white">社区街道与基层</option>
              </select>

              <select
                value={sortMode}
                onChange={(e) => setSortMode(e.target.value as SortMode)}
                aria-label="排序方式"
                className="rounded-xl bg-[#0d1322] border border-white/12 px-2.5 py-1.5 text-xs text-white outline-none focus:border-[#e8d5ce]/50"
              >
                <option value="relevance" className="bg-[#0d1322] text-white">匹配度优先</option>
                <option value="headcount" className="bg-[#0d1322] text-white">招录人数最多</option>
                <option value="latest" className="bg-[#0d1322] text-white">最新抓取顺序</option>
              </select>

              <div className="relative flex-1 min-w-[140px] max-w-[200px]">
                <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-fg-muted" />
                <input
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  placeholder="搜单位 / 关键词 / 代码..."
                  className="w-full rounded-xl bg-black/40 border border-white/10 pl-8 pr-3 py-1.5 text-xs text-white placeholder:text-fg-muted outline-none focus:border-[#e8d5ce]/50"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-white/[0.06]">
              <button
                type="button"
                onClick={() => setIsFreshGrad((v) => !v)}
                className={cn(
                  "inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs border transition-all cursor-pointer",
                  isFreshGrad
                    ? "bg-emerald-500/15 border-emerald-400/40 text-emerald-200 font-semibold"
                    : "bg-white/[0.03] border-white/10 text-white/60 hover:text-white"
                )}
              >
                <ShieldCheck className="w-3 h-3" />
                <span>应届身份</span>
              </button>
              <button
                type="button"
                onClick={() => setIsPartyMember((v) => !v)}
                className={cn(
                  "rounded-full px-3 py-1 text-xs border transition-all cursor-pointer",
                  isPartyMember
                    ? "bg-[#e8d5ce]/20 border-[#e8d5ce]/45 text-[#f5e7e1] font-semibold"
                    : "bg-white/[0.03] border-white/10 text-white/60 hover:text-white"
                )}
              >
                中共党员
              </button>
              <button
                type="button"
                onClick={() => setHasMaster((v) => !v)}
                className={cn(
                  "rounded-full px-3 py-1 text-xs border transition-all cursor-pointer",
                  hasMaster
                    ? "bg-sky-500/15 border-sky-400/40 text-sky-200 font-semibold"
                    : "bg-white/[0.03] border-white/10 text-white/60 hover:text-white"
                )}
              >
                硕士及以上
              </button>
              <button
                type="button"
                onClick={() => setHasTwoYearExp((v) => !v)}
                className={cn(
                  "rounded-full px-3 py-1 text-xs border transition-all cursor-pointer",
                  hasTwoYearExp
                    ? "bg-amber-500/15 border-amber-400/40 text-amber-200 font-semibold"
                    : "bg-white/[0.03] border-white/10 text-white/60 hover:text-white"
                )}
              >
                有 2 年基层经历
              </button>
              <button
                type="button"
                onClick={() => setOnlyWithHeadcount((v) => !v)}
                className={cn(
                  "rounded-full px-3 py-1 text-xs border transition-all cursor-pointer",
                  onlyWithHeadcount
                    ? "bg-sky-500/15 border-sky-400/40 text-sky-200 font-semibold"
                    : "bg-white/[0.03] border-white/10 text-white/60 hover:text-white"
                )}
              >
                仅看含招录人数
              </button>
              <button
                type="button"
                onClick={() => setOnlyEligible((v) => !v)}
                className={cn(
                  "rounded-full px-3 py-1 text-xs border transition-all cursor-pointer",
                  onlyEligible
                    ? "bg-white text-black border-white font-semibold"
                    : "bg-white/[0.03] border-white/10 text-white/70 hover:text-white"
                )}
              >
                仅看符合条件
              </button>
            </div>
          </div>

          {/* Step 2: Compact Single-Row Live Pull + Bookmarklet + External Channels Bar */}
          <KaogongRadarPanel
            region={regionFilter}
            examType={examFilter}
            major={userMajor || majorPreset}
            keyword={keyword}
            onReplaceLiveResults={handleReplaceLiveResults}
            onAddSavedPositions={handleAddSavedPositions}
            onToast={(msg) => triggerToast(msg)}
          />

          {/* Dual Pool Switcher: Current Live Search Results vs Saved/Bookmarklet/Excel Pool */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1 rounded-full bg-white/[0.04] border border-white/10 p-1">
              <button
                type="button"
                onClick={() => {
                  setPoolView("live");
                  setVisibleCount(36);
                }}
                className={cn(
                  "rounded-full px-3.5 py-1 text-xs font-medium transition-all cursor-pointer",
                  poolView === "live"
                    ? "bg-white text-black font-semibold"
                    : "text-fg-secondary hover:text-white"
                )}
              >
                本次实时拉取结果 ({liveResults.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  setPoolView("saved");
                  setVisibleCount(36);
                }}
                className={cn(
                  "inline-flex items-center gap-1 rounded-full px-3.5 py-1 text-xs font-medium transition-all cursor-pointer",
                  poolView === "saved"
                    ? "bg-[#e8d5ce] text-black font-semibold"
                    : "text-fg-secondary hover:text-white"
                )}
              >
                <Star className="w-3 h-3" />
                <span>收藏与插件/表实采池 ({savedPositions.length})</span>
              </button>
            </div>

            <div className="flex items-center gap-3 text-[11px] font-mono text-fg-muted">
              <span>
                当前显示 <strong className="text-white">{evaluatedPositions.length}</strong> 条 · 符合{" "}
                <strong className="text-emerald-300">{eligibleCount}</strong> 条
              </span>
              {poolView === "saved" && savedPositions.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    persistSaved([]);
                    triggerToast("已清空收藏与实采池");
                  }}
                  className="inline-flex items-center gap-1 text-fg-muted hover:text-rose-300 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>清空</span>
                </button>
              )}
            </div>
          </div>

          {/* Step 3: 100% Real Positions Grid */}
          {evaluatedPositions.length === 0 ? (
            <div className="rounded-[22px] bg-white/[0.03] border border-dashed border-white/15 p-10 text-center space-y-2.5">
              <div className="text-sm font-semibold text-white">
                {activeSourceList.length === 0
                  ? poolView === "live"
                    ? "请先选好地域与考类，点击上方「实时拉取」获取该频道真实招录"
                    : "收藏与插件/表实采池暂无岗位"
                  : "当前筛选条件下暂无匹配条目"}
              </div>
              <p className="text-xs text-fg-secondary max-w-xl mx-auto leading-relaxed">
                {activeSourceList.length === 0
                  ? poolView === "live"
                    ? "切换「国考 / 省考 / 选调生 / 事业编」与 31 省市后点击「实时拉取」，系统将严格分流抓取对应真实频道并刷新下方结果（绝不混用旧数据）。"
                    : "在实时拉取结果中点击卡片右上角「★ 收藏」，或使用书签插件/官方 Excel 导入，即可将心仪真实岗位永久保存在此处对比。"
                  : lastTelemetry
                  ? `上次拉取范围是「${lastTelemetry.querySummary}」，若您刚切换了地域或考类，请再次点击上方「实时拉取」刷新新频道数据。`
                  : "可适当放宽筛选条件或重新点击「实时拉取」。"}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {evaluatedPositions.slice(0, visibleCount).map(({ pos, eligibility }) => {
                const saved = isPositionSaved(pos);
                return (
                  <SpotlightCard
                    key={pos.id}
                    interactive
                    accent={
                      eligibility.status === "eligible"
                        ? "emerald"
                        : eligibility.status === "manual_check"
                        ? "amber"
                        : "rose"
                    }
                    onClick={() => setSelectedPosId(pos.id)}
                    className="p-5 flex flex-col justify-between gap-3.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-[11px] text-fg-muted flex-wrap">
                          <span className="text-[#e8d5ce] font-medium">
                            {pos.examType}
                          </span>
                          <span>·</span>
                          <span className="inline-flex items-center gap-0.5 truncate">
                            <MapPin className="w-3 h-3 shrink-0" />
                            {pos.region}
                          </span>
                          <span className="rounded px-1.5 py-0.5 text-[10px] bg-emerald-500/15 text-emerald-200 border border-emerald-400/25">
                            实时真源
                          </span>
                        </div>
                        <h3 className="mt-1 text-base font-bold text-white truncate">
                          {pos.org}
                        </h3>
                        <div className="text-xs text-fg-secondary line-clamp-2 mt-0.5 leading-relaxed">
                          {pos.title}
                        </div>
                        {(pos.positionCode || pos.headcount) && (
                          <div className="mt-1 font-mono text-[10px] text-[#e8d5ce]">
                            {pos.positionCode ? `代码：${pos.positionCode}` : ""}
                            {pos.positionCode && pos.headcount ? " · " : ""}
                            {pos.headcount ? `拟招 ${pos.headcount} 人` : ""}
                          </div>
                        )}
                      </div>
                      <div className="flex flex-col items-end gap-1.5 shrink-0">
                        <span
                          className={cn(
                            "rounded-full px-2.5 py-0.5 text-[10.5px] font-semibold border",
                            eligibility.status === "eligible"
                              ? "bg-emerald-500/15 text-emerald-300 border-emerald-400/30"
                              : eligibility.status === "manual_check"
                              ? "bg-amber-500/15 text-amber-200 border-amber-400/30"
                              : "bg-rose-500/15 text-rose-300 border-rose-400/30"
                          )}
                        >
                          {eligibility.label}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleSavePosition(pos);
                          }}
                          title={saved ? "移出收藏池" : "收藏到对比池"}
                          className={cn(
                            "inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[10px] border cursor-pointer transition-colors",
                            saved
                              ? "bg-[#e8d5ce]/20 border-[#e8d5ce]/45 text-[#e8d5ce]"
                              : "bg-white/[0.04] border-white/10 text-fg-muted hover:text-white"
                          )}
                        >
                          <Star className={`w-2.5 h-2.5 ${saved ? "fill-[#e8d5ce]" : ""}`} />
                          <span>{saved ? "已藏" : "收藏"}</span>
                        </button>
                      </div>
                    </div>

                    <div className="rounded-xl bg-black/30 border border-white/[0.06] p-3 space-y-1.5 text-[11px]">
                      <div className="text-fg-muted line-clamp-2">
                        专业要求：<span className="text-white/90">{pos.majorReq}</span>
                      </div>
                      {pos.sourceNote && (
                        <div className="text-[10.5px] text-sky-200/90 truncate">
                          来源：{pos.sourceNote}
                        </div>
                      )}
                      <div
                        className={cn(
                          "leading-relaxed",
                          eligibility.status === "eligible"
                            ? "text-emerald-200/90"
                            : eligibility.status === "manual_check"
                            ? "text-amber-200/90"
                            : "text-rose-200/95"
                        )}
                      >
                        判定：{eligibility.reasons[0]}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/[0.08] text-[11px]">
                      <span className="text-fg-secondary truncate">
                        {pos.degreeReq} · {pos.workExpReq || "详见原公告"}
                      </span>
                      <span className="inline-flex items-center gap-0.5 text-[#e8d5ce] shrink-0 font-medium">
                        <span>抓正文 / 看原文</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </SpotlightCard>
                );
              })}
            </div>
          )}

          {evaluatedPositions.length > visibleCount && (
            <div className="flex justify-center pt-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setVisibleCount((c) => c + 36)}
                className="rounded-full"
              >
                加载更多岗位（已显示 {visibleCount} / {evaluatedPositions.length}）
              </Button>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: XINGCE & SHENLUN HIGH-YIELD TIPS */}
      {activeTab === "tips" && (
        <div className="space-y-4">
          <div className="inline-flex flex-wrap gap-1.5 rounded-full bg-white/[0.03] border border-white/10 p-1">
            {(["全部", "行测", "申论", "面试", "选岗避坑"] as const).map((sub) => (
              <button
                key={sub}
                type="button"
                onClick={() => setTipSubject(sub)}
                className={cn(
                  "rounded-full px-3.5 py-1 text-xs transition-all cursor-pointer",
                  tipSubject === sub
                    ? "bg-white text-black font-semibold"
                    : "text-white/70 hover:text-white"
                )}
              >
                {sub}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {filteredTips.map((tip) => (
              <SpotlightCard key={tip.id} className="p-5 space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="sky">{tip.subject}</Badge>
                  {tip.timeBudget && (
                    <span className="text-[11px] font-mono text-[#e8d5ce]">
                      {tip.timeBudget}
                    </span>
                  )}
                </div>
                <h3 className="text-base font-bold text-white">{tip.title}</h3>
                <div className="rounded-xl bg-[#e8d5ce]/10 border border-[#e8d5ce]/25 px-3.5 py-2.5 text-xs font-mono text-[#f5e7e1]">
                  核心公式：{tip.keyFormula}
                </div>
                <ul className="space-y-2 text-xs text-white/85 leading-relaxed">
                  {tip.bullets.map((b, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5 text-emerald-400" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </SpotlightCard>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: INTERVIEW QUESTION DRILL (60+ QUESTIONS, TIMED OUTLINE + LIVE GENERATION + STUDIO) */}
      {activeTab === "interview" && (
        <KaogongQuestionDrillSection
          onLiveCountChange={setLiveQCount}
          onLaunchStudio={(qId) => {
            setWorkflowTrack("kaogong");
            router.push(`/studio?track=kaogong&qId=${encodeURIComponent(qId)}`);
          }}
        />
      )}

      {/* TAB 3: CURRENT AFFAIRS & QUOTES LIBRARY (30+ THEMES + LIVE GENERATION) */}
      {activeTab === "topics" && (
        <KaogongHotTopicsSection
          onLiveCountChange={setLiveTCount}
          onCopyQuote={(topic) =>
            triggerToast(`已复制「${topic}」金句与规范词，可直接用于答题或演练`)
          }
        />
      )}

      {/* Progressive-Disclosure Position Detail Drawer */}
      <Drawer
        open={Boolean(selectedPos)}
        onClose={() => setSelectedPosId(null)}
        title={selectedPos ? selectedPos.org : ""}
        subtitle={
          selectedPos
            ? `${selectedPos.examType} · ${selectedPos.region} · ${selectedPos.title}`
            : ""
        }
      >
        {selectedPos && (
          <div className="space-y-5">
            <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-4 space-y-2.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-white">报考资格核对结论</span>
                {selectedEntry && (
                  <Badge
                    variant={
                      selectedEntry.eligibility.status === "eligible"
                        ? "emerald"
                        : selectedEntry.eligibility.status === "manual_check"
                        ? "amber"
                        : "rose"
                    }
                  >
                    {selectedEntry.eligibility.label}
                  </Badge>
                )}
              </div>
              {selectedEntry && (
                <ul className="space-y-1 text-fg-secondary">
                  {selectedEntry.eligibility.reasons.map((r, i) => (
                    <li key={i}>• {r}</li>
                  ))}
                </ul>
              )}
              <div className="text-[11px] text-fg-muted pt-1 border-t border-white/[0.07] flex flex-wrap items-center justify-between gap-2">
                <span>
                  {selectedPos.sourceType === "official"
                    ? selectedPos.sourceNote || "来自官方职位表导入或官网实时拉取"
                    : "官方招录机关大盘参考 · 导入当年官方 Excel 职位表即可核对 12 位代码"}
                </span>
                {selectedPos.sourceUrl && (
                  <a
                    href={selectedPos.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[#e8d5ce] hover:underline"
                  >
                    <span>直达官方招录网站</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            </div>

            <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-4 space-y-2.5 text-xs">
              <div className="font-semibold text-white">硬性报考条件与招录信息</div>
              {selectedPos.positionCode && (
                <div className="text-fg-secondary font-mono">
                  官方职位代码：<span className="text-[#e8d5ce]">{selectedPos.positionCode}</span>
                  {selectedPos.headcount ? ` · 招考人数 ${selectedPos.headcount} 人` : ""}
                </div>
              )}
              {selectedPos.department && (
                <div className="text-fg-secondary">
                  用人司局/机构：<span className="text-white/90">{selectedPos.department}</span>
                </div>
              )}
              <div className="text-fg-secondary">
                专业要求：<span className="text-white/90">{selectedPos.majorReq}</span>
              </div>
              {selectedPos.scoreRangeNote && (
                <div className="text-sky-200/90 text-[11px] leading-relaxed">
                  公开进面参考：{selectedPos.scoreRangeNote}
                </div>
              )}
              <div className="flex flex-wrap gap-1.5 pt-1">
                <Badge variant="default">{selectedPos.degreeReq}</Badge>
                <Badge variant="default">
                  基层年限：{selectedPos.workExpReq || "无限制"}
                </Badge>
                {selectedPos.freshGradOnly && <Badge variant="sky">仅限应届</Badge>}
                {selectedPos.partyRequired && <Badge variant="sky">中共党员</Badge>}
              </div>
              {selectedPos.sourceUrl && (
                <div className="pt-2 border-t border-white/[0.07] space-y-2.5">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={detailLoading}
                    onClick={() => void handleInspectDetailBody(selectedPos)}
                    className="w-full rounded-full gap-1.5 border-[#e8d5ce]/40 text-[#e8d5ce] hover:bg-[#e8d5ce]/15"
                  >
                    {detailLoading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <FileSearch className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {detailLoading
                        ? "正在实时抓取原公告正文..."
                        : "实时抓取公告正文并提取专业 / 学历 / 报名时间"}
                    </span>
                  </Button>
                  {detailBodyMap[selectedPos.id] && (
                    <div className="rounded-xl bg-black/40 border border-white/10 p-3 space-y-1.5 text-[11px]">
                      {detailBodyMap[selectedPos.id].deadline && (
                        <div className="text-emerald-300 font-medium">
                          提取到报名时间：{detailBodyMap[selectedPos.id].deadline}
                        </div>
                      )}
                      <div className="text-white/85 leading-relaxed max-h-48 overflow-y-auto whitespace-pre-wrap">
                        {detailBodyMap[selectedPos.id].bodyPreview}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-4 space-y-2">
              <div className="text-xs font-semibold text-white">岗位亮点与备考建议</div>
              <ul className="space-y-2 text-xs text-fg-secondary">
                {selectedPos.highlights.map((h, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#e8d5ce]" />
                    <span className="text-white/85">{h}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl bg-white/[0.025] border border-white/[0.08] px-3.5 py-2.5 text-[11px] text-fg-muted leading-relaxed">
              报考条件以招录机关当年职位表为准。
            </div>

            <div className="flex flex-col sm:flex-row gap-2 pt-2">
              <Button
                onClick={() =>
                  void handleRunAiEval(`${selectedPos.org} - ${selectedPos.title}`)
                }
                disabled={aiLoading}
                className="flex-1 rounded-full gap-1.5 bg-[#e8d5ce] text-black hover:bg-[#f2e3dd]"
              >
                <Sparkles className="w-4 h-4" />
                <span>AI 生成该类岗位备考核查建议</span>
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  const pCase = createKaogongCaseFromPosition({
                    owner: accountScope,
                    position: selectedPos,
                    eligibilityLabel:
                      selectedEntry?.eligibility.label || "待人工核对",
                    eligibilityReasons:
                      selectedEntry?.eligibility.reasons || [
                        "请对照当年官方职位表核对专业、学历与基层年限要求",
                      ],
                    announcementBody: detailBodyMap[selectedPos.id]?.bodyPreview,
                  });
                  saveUserPracticeCase(accountScope, pCase);
                  triggerToast(
                    `已带入「${selectedPos.org} · ${selectedPos.title}」公告与报考条件，进入结构化面试`
                  );
                  router.push("/defense-lab?scenario=kaogong&tab=audit");
                }}
                className="min-h-[44px] rounded-full gap-1.5"
              >
                <Radio className="w-3.5 h-3.5" />
                <span>核对公告条件并进入结构化面试</span>
              </Button>
            </div>
          </div>
        )}
      </Drawer>

      <p className="text-center text-[11px] text-fg-muted pt-2">
        数据说明：历年进面分与竞争比基于近 3 年国考/省考/选调生/事业单位公开进面名单整理，实际报名请以招录机关最新职位表为准。
      </p>
    </div>
  );
}
