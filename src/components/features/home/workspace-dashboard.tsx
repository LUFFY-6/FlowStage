"use client";

import React, { useEffect, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  Radio,
  ArrowUpRight,
  History,
  ArrowRight,
  TrendingUp,
  CheckCircle2,
  Compass,
  Radar,
  FileEdit,
  Presentation,
  Award,
  BookOpenCheck,
  Landmark,
  Globe2,
  GraduationCap,
  Mic,
  BookOpen,
  ListChecks,
  Sparkles,
  Orbit,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { SpotlightCard } from "@/components/ui/spotlight-card";
import { Button } from "@/components/ui/button";
import { PortfolioWorksHub } from "@/components/features/home/portfolio-works-hub";
import { TrackOnboardingGate } from "@/components/features/home/track-onboarding-gate";
import { TrackNewsWidget } from "@/components/features/news/track-news-widget";
import {
  useFlowStage,
  WORKFLOW_TRACK_MAP,
  type WorkflowTrack,
} from "@/lib/flowstage-store";
import { analyzeJdMatch } from "@/lib/resume-intelligence";
import { WORKSPACE_TRACK_CATALOG_SNAPSHOT } from "@/data/kaoyan-constants";

interface TrackMetricItem {
  label: string;
  value: string;
  unit?: string;
  sub: string;
  href: string;
}

interface TrackActionCard {
  badge: string;
  title: string;
  desc: string;
  href: string;
  accent: "champagne" | "emerald" | "amber" | "sky" | "rose";
  Icon: React.ComponentType<{ className?: string }>;
}


const VALID_TRACKS: WorkflowTrack[] = [
  "career",
  "defense",
  "baoyan",
  "kaoyan",
  "kaogong",
  "abroad",
];

export function WorkspaceDashboard() {
  const router = useRouter();
  const {
    user,
    workflowTrack,
    setWorkflowTrack,
    hasChosenTrack,
    resetTrackChoice,
    resume,
    pptDeck,
    savedPpts,
    jdText,
    activeTargetJob,
    savedResumes,
    works,
    allReplaySessions,
    lastSavedAt,
  } = useFlowStage();

  // Carry over track selected from landing page (?pickTrack=...)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const picked = params.get("pickTrack") as WorkflowTrack | null;
    if (picked && VALID_TRACKS.includes(picked)) {
      setWorkflowTrack(picked);
      const url = new URL(window.location.href);
      url.searchParams.delete("pickTrack");
      window.history.replaceState({}, "", url.pathname + url.search);
    }
  }, [setWorkflowTrack]);

  const jdAnalysis = useMemo(
    () => analyzeJdMatch(resume, jdText),
    [resume, jdText]
  );

  const validTrackSessions = useMemo(
    () =>
      allReplaySessions.filter(
        (s) =>
          (s.sessionSource === "real_voice" || s.sessionSource === "text_only") &&
          s.recordQuality !== "insufficient" &&
          (!s.track || s.track === workflowTrack)
      ),
    [allReplaySessions, workflowTrack]
  );

  const effectiveLatestReplay = validTrackSessions[0] ?? null;
  const recentSessions = allReplaySessions
    .filter((s) => !s.track || s.track === workflowTrack)
    .slice(0, 5);

  const trendPoints = useMemo(() => {
    const ordered = [...validTrackSessions].slice(0, 6).reverse();
    if (ordered.length === 0) return [];
    const scores = ordered.map((s) => s.summary.overallScore);
    const minVal = Math.max(50, Math.min(...scores) - 6);
    const maxVal = Math.min(100, Math.max(...scores) + 4);
    const range = Math.max(10, maxVal - minVal);
    const W = 320;
    const H = 82;
    const padX = 16;
    const padY = 14;

    return ordered.map((s, idx) => {
      const x =
        ordered.length === 1
          ? W / 2
          : padX + (idx / (ordered.length - 1)) * (W - padX * 2);
      const y =
        H - padY - ((s.summary.overallScore - minVal) / range) * (H - padY * 2);
      return {
        id: s.id,
        x,
        y,
        score: s.summary.overallScore,
        label: s.createdAt.split(" ")[0] || `#${idx + 1}`,
      };
    });
  }, [validTrackSessions]);

  const scoreDelta = useMemo(() => {
    if (trendPoints.length < 2) return null;
    const first = trendPoints[0].score;
    const last = trendPoints[trendPoints.length - 1].score;
    return Number((last - first).toFixed(1));
  }, [trendPoints]);

  // First-time onboarding gate when the account has not chosen a future direction yet
  if (!hasChosenTrack) {
    return (
      <TrackOnboardingGate
        userName={user?.name}
        onSelectTrack={(track) => setWorkflowTrack(track)}
      />
    );
  }

  const activeTrackMeta =
    WORKFLOW_TRACK_MAP[workflowTrack] ?? WORKFLOW_TRACK_MAP.career;

  const totalDefenseBudgetMin = Math.max(
    1,
    Math.round(
      pptDeck.slides.reduce((acc, s) => acc + (s.budgetSeconds || 45), 0) / 60
    )
  );

  const trackSteps = (() => {
    switch (workflowTrack) {
      case "defense":
        return [
          { index: "01", label: "高定 PPT 共创", done: pptDeck.slides.length >= 4, href: "/ppt" },
          { index: "02", label: "控时答辩彩排", done: allReplaySessions.some((s) => s.mode === "defense"), href: "/studio?mode=defense" },
          { index: "03", label: "多维复盘精进", done: allReplaySessions.length > 0, href: "/replay" },
        ];
      case "baoyan":
        return [
          { index: "01", label: "保研定位与差距诊断", done: false, href: "/baoyan" },
          { index: "02", label: "学术简历与科研包装", done: resume.projects.length > 0, href: "/resume" },
          { index: "03", label: "中英文复试压测", done: allReplaySessions.length > 0, href: "/studio" },
        ];
      case "kaoyan":
        return [
          { index: "01", label: "估分对照官方复试线", done: false, href: "/kaoyan" },
          { index: "02", label: "复试学术简历精修", done: resume.projects.length > 0, href: "/resume" },
          { index: "03", label: "复试专业课模拟面", done: allReplaySessions.length > 0, href: "/studio" },
        ];
      case "kaogong":
        return [
          { index: "01", label: "国省考智能选岗", done: false, href: "/kaogong" },
          { index: "02", label: "结构化 5 题型压测", done: allReplaySessions.length > 0, href: "/studio" },
          { index: "03", label: "多维表现复盘", done: allReplaySessions.length > 0, href: "/replay" },
        ];
      case "abroad":
        return [
          { index: "01", label: "6 国对比与 QS 定校", done: false, href: "/abroad" },
          { index: "02", label: "国际英文 CV 转换", done: resume.projects.length > 0, href: "/resume" },
          { index: "03", label: "海外院校英文模拟面", done: allReplaySessions.length > 0, href: "/studio" },
        ];
      case "career":
      default:
        return [
          { index: "01", label: "岗位雷达锁定", done: Boolean(activeTargetJob), href: "/career" },
          { index: "02", label: "高定简历精修", done: jdAnalysis.matchScore >= 60, href: "/resume" },
          { index: "03", label: "AI 模拟面试", done: allReplaySessions.length > 0, href: "/studio" },
        ];
    }
  })();

  const primaryAction = (() => {
    switch (workflowTrack) {
      case "defense":
        return { label: "进入 PPT 共创作战室", href: "/ppt" };
      case "baoyan":
        return { label: "打开保研定位与差距诊断", href: "/baoyan" };
      case "kaoyan":
        return { label: "打开考研官方复试线对照", href: "/kaoyan" };
      case "kaogong":
        return { label: "打开公考选岗与提分中心", href: "/kaogong" };
      case "abroad":
        return { label: "打开出国留学全景指南", href: "/abroad" };
      default:
        return { label: "继续精修简历", href: "/resume" };
    }
  })();

  const studioCtaLabel = (() => {
    switch (workflowTrack) {
      case "defense":
        return "进入控时答辩舞台";
      case "baoyan":
        return "进入保研复试模拟";
      case "kaoyan":
        return "进入考研复试模拟";
      case "kaogong":
        return "进入结构化面试舞台";
      case "abroad":
        return "进入英文模拟面试";
      default:
        return "进入 AI 模拟面试";
    }
  })();

  const currentFocusTitle = (() => {
    switch (workflowTrack) {
      case "defense":
        return pptDeck.name || "答辩路演主课件";
      case "baoyan":
        return "64 所 985/211 保研生源库与主简历差距诊断";
      case "kaoyan":
        return `${WORKSPACE_TRACK_CATALOG_SNAPSHOT.kaoyanDirectorySchoolCount} 所高校目录（${WORKSPACE_TRACK_CATALOG_SNAPSHOT.kaoyanThreeYearOfficialSchoolCount} 校含 2024–2026 三年非国家线官方记录）估分对照`;
      case "kaogong":
        return "国考 / 省考 / 选调生 / 事业编智能选岗与结构化面试";
      case "abroad":
        return "美 / 英 / 欧 / 中国香港 / 中国澳门 / 新西兰 留学花销对比与 QS 定校";
      default:
        return activeTargetJob
          ? `${activeTargetJob.company} · ${activeTargetJob.title}`
          : resume.targetRole || "目标求职岗位";
    }
  })();

  const currentFocusHint = (() => {
    switch (workflowTrack) {
      case "defense":
        return `当前课件共 ${pptDeck.slides.length} 页`;
      case "baoyan":
        return "填写专业、排名、英语和科研经历，获取推免申请定位";
      case "kaoyan":
        return "按院系和专业查看已收录复试线、年份和来源";
      case "kaogong":
        return "按应届/党员/学历条件精准避坑，查历年进面分、练行测申论公式与结构化 5 大题型计时口述";
      case "abroad":
        return "一屏对比 6 大热门留学地区学制/花销/难度/QS 排名，支持一键转国际英文 CV 与英文模拟面";
      default:
        return `当前简历与目标岗位匹配度 ${jdAnalysis.matchScore}%`;
    }
  })();

  // Track-specific 4-metric strip (zero career JD leakage into non-career tracks)
  const trackMetrics: TrackMetricItem[] = (() => {
    const replayMetric: TrackMetricItem = {
      label:
        workflowTrack === "defense"
          ? "最新答辩得分"
          : workflowTrack === "kaogong"
          ? "最新结构化得分"
          : workflowTrack === "abroad"
          ? "最新英文面得分"
          : workflowTrack === "baoyan" || workflowTrack === "kaoyan"
          ? "最新复试得分"
          : "最新面试得分",
      value: effectiveLatestReplay
        ? effectiveLatestReplay.summary.overallScore.toFixed(1)
        : "--",
      unit: effectiveLatestReplay ? "分" : undefined,
      sub:
        validTrackSessions.length > 0
          ? `本赛道累计 ${validTrackSessions.length} 场有效实测`
          : "完成首场有效作答后自动生成",
      href: allReplaySessions.length > 0 ? "/replay" : "/studio",
    };

    switch (workflowTrack) {
      case "defense":
        return [
          {
            label: "当前答辩课件",
            value: `${pptDeck.slides.length}`,
            unit: "页",
            sub: "支持所见即所得点改与对话微调",
            href: "/ppt",
          },
          {
            label: "预计路演控时",
            value: `${totalDefenseBudgetMin}`,
            unit: "分钟",
            sub: "逐页演讲词与控时节奏自动对齐",
            href: "/studio?mode=defense",
          },
          {
            label: "账号已存 PPT 库",
            value: `${savedPpts.length}`,
            unit: "套",
            sub: "独立保存与原生 .pptx 导出",
            href: "/ppt",
          },
          replayMetric,
        ];
      case "baoyan":
        return [
          {
            label: "保研定位",
            value: "按专业分析",
            sub: "结合排名、英语和科研经历",
            href: "/baoyan",
          },
          {
            label: "简历适配形态",
            value: "学术简历",
            sub: "强化 GPA、科研项目与竞赛背书",
            href: "/resume",
          },
          {
            label: "演练复试材料",
            value: `${works.length}`,
            unit: "份",
            sub: "学术简历 / 自述 PPT 直投舞台",
            href: "/studio",
          },
          replayMetric,
        ];
      case "kaoyan":
        return [
          {
            label: "已收录分数的院校",
            value: String(WORKSPACE_TRACK_CATALOG_SNAPSHOT.kaoyanDirectorySchoolCount),
            unit: "所",
            sub: "按专业查看各年已收录记录",
            href: "/kaoyan",
          },
          {
            label: "复试简历版本",
            value: `${savedResumes.length}`,
            unit: "份",
            sub: "毕设亮点、初试成绩与科研梳理",
            href: "/resume",
          },
          {
            label: "复试演练题库",
            value: "专业 + 英语",
            sub: "英语口语 + 毕设深挖 + 抽题推导",
            href: "/studio",
          },
          replayMetric,
        ];
      case "kaogong":
        return [
          {
            label: "典型招录岗库",
            value: `${WORKSPACE_TRACK_CATALOG_SNAPSHOT.kaogongPositionCount}`,
            unit: "类",
            sub: "国考 / 省考 / 选调生 / 事业编",
            href: "/kaogong",
          },
          {
            label: "结构化模拟题",
            value: `${WORKSPACE_TRACK_CATALOG_SNAPSHOT.kaogongInterviewQuestionCount}`,
            unit: "类题型",
            sub: "综合分析 / 应急 / 人际 / 组织",
            href: "/kaogong",
          },
          {
            label: "行测 / 申论公式",
            value: "高频提分",
            sub: "时间预算与申论大作文结构模板",
            href: "/kaogong",
          },
          replayMetric,
        ];
      case "abroad":
        return [
          {
            label: "热门留学地区",
            value: `${WORKSPACE_TRACK_CATALOG_SNAPSHOT.abroadRegionCount}`,
            unit: "大地区",
            sub: "美/英/欧/中国香港/中国澳门/新西兰",
            href: "/abroad",
          },
          {
            label: "QS 世界名校库",
            value: `${WORKSPACE_TRACK_CATALOG_SNAPSHOT.abroadUniversityCount}`,
            unit: "所",
            sub: "按均分、雅思与预算自动冲稳保",
            href: "/abroad",
          },
          {
            label: "国际英文 CV 模式",
            value: "EN CV",
            sub: "遵循欧美规范隐藏照片/年龄等字段",
            href: "/resume",
          },
          replayMetric,
        ];
      case "career":
      default:
        return [
          {
            label: activeTargetJob
              ? `JD 契合 · ${activeTargetJob.company}`
              : "简历 JD 契合度",
            value: `${jdAnalysis.matchScore}%`,
            sub: activeTargetJob ? activeTargetJob.title : "对齐目标岗位关键词",
            href: "/resume?tab=refine-jd",
          },
          {
            label: "简历版本库",
            value: `${savedResumes.length}`,
            unit: "份",
            sub: "矢量 PDF 与纯流式 Word",
            href: "/resume?tab=library",
          },
          {
            label: "可演练作品",
            value: `${works.length}`,
            unit: "份",
            sub: "简历 / PPT / 讲稿直投舞台",
            href: "/studio",
          },
          replayMetric,
        ];
    }
  })();

  // Track-specific 3-card quick action bento in Zone 2 Left
  const trackActionCards: TrackActionCard[] = (() => {
    switch (workflowTrack) {
      case "defense":
        return [
          {
            badge: "STEP 01",
            title: "高定 PPT 共创作战室",
            desc: "10 套差异化视觉骨架 × 15 页模板，支持画布点改与对话微调。",
            href: "/ppt",
            accent: "amber",
            Icon: Presentation,
          },
          {
            badge: "STEP 02",
            title: "PPT 质量检查",
            desc: "自动标注信息密度与说服力风险，生成逐页演讲词与追问预测。",
            href: "/ppt",
            accent: "champagne",
            Icon: Sparkles,
          },
          {
            badge: "STEP 03",
            title: "5 分钟控时答辩彩排",
            desc: "16:9 原版大屏控时演练 + 画中画镜头 + 国赛主评委现场追问。",
            href: "/studio?mode=defense",
            accent: "emerald",
            Icon: Radio,
          },
        ];
      case "baoyan":
        return [
          {
            badge: "核心定位",
            title: "AI 保研定位",
            desc: "填写申请方向和个人背景，分析申请优势、差距与准备重点。",
            href: "/baoyan",
            accent: "emerald",
            Icon: Award,
          },
          {
            badge: "材料包装",
            title: "保研学术简历精修",
            desc: "自动切至学术模式，强化科研方法论、论文/专利与国奖竞赛亮点。",
            href: "/resume",
            accent: "champagne",
            Icon: FileEdit,
          },
          {
            badge: "复试压测",
            title: "高校教授复试模拟",
            desc: "2 分钟英文自我介绍 + 科研消融实验深挖 + 专业核心课快问。",
            href: "/studio",
            accent: "sky",
            Icon: GraduationCap,
          },
        ];
      case "kaoyan":
        return [
          {
            badge: "分数择校",
            title: "院系复试线与估分对照",
            desc: "输入预估总分，按相同分值口径对照往年复试线并查看来源。",
            href: "/kaoyan",
            accent: "sky",
            Icon: BookOpenCheck,
          },
          {
            badge: "复试简历",
            title: "考研复试学术简历",
            desc: "突出初试优势科目、本科毕设架构与工程/科研实践证明。",
            href: "/resume",
            accent: "champagne",
            Icon: FileEdit,
          },
          {
            badge: "复试模拟",
            title: "英语口语 + 毕设深挖",
            desc: "复试专家组全真压测，覆盖英语问答、毕设难点与陌生抽题推导。",
            href: "/studio",
            accent: "emerald",
            Icon: Radio,
          },
        ];
      case "kaogong":
        return [
          {
            badge: "精准选岗",
            title: "报考资格自查与典型示范岗",
            desc: "按应届、党员、学历过滤不可报岗位，对比最低/平均/稳进分数线。",
            href: "/kaogong",
            accent: "rose",
            Icon: Landmark,
          },
          {
            badge: "笔试提分",
            title: "行测 / 申论高频公式库",
            desc: "资料分析速算、判断推理口诀、申论大作文结构与选岗避坑清单。",
            href: "/kaogong",
            accent: "amber",
            Icon: BookOpen,
          },
          {
            badge: "结构化压测",
            title: "5 大题型计时口述演练",
            desc: "结构化主考官 3 分钟控时压测，聚焦政治站位、破题逻辑与基层实操。",
            href: "/studio",
            accent: "sky",
            Icon: Mic,
          },
        ];
      case "abroad":
        return [
          {
            badge: "全景定校",
            title: "6 大地区对比 & 29 所 QS 匹配",
            desc: "按均分、雅思与年度预算对比美/英/欧/港/澳/新学制花销与录取档位。",
            href: "/abroad",
            accent: "sky",
            Icon: Globe2,
          },
          {
            badge: "文书规范",
            title: "国际英文 CV 一键转换",
            desc: "遵循海外名校标准自动隐藏照片/年龄/民族，AI 一键转英文并另存副本。",
            href: "/resume",
            accent: "champagne",
            Icon: FileEdit,
          },
          {
            badge: "海外面试",
            title: "Overseas Mock Interview",
            desc: "全英文 Admission Committee 模拟面，深挖 Academic Fit 与 Research Reflection。",
            href: "/studio",
            accent: "emerald",
            Icon: ListChecks,
          },
        ];
      case "career":
      default:
        return [
          {
            badge: "STEP 01",
            title: "岗位雷达与 JD 拆解",
            desc: "锁定目标大厂/名企岗位，一键提取高频核心技术词与能力要求。",
            href: "/career",
            accent: "sky",
            Icon: Radar,
          },
          {
            badge: "STEP 02",
            title: "高定简历精修与导出",
            desc: "按岗位要求完善项目经历，导出 PDF 或 Word。",
            href: "/resume",
            accent: "champagne",
            Icon: FileEdit,
          },
          {
            badge: "STEP 03",
            title: "大厂技术压力模拟面",
            desc: "STAR 法则深度追问 + 本地视线专注度追踪 + 逐轮评分复盘。",
            href: "/studio",
            accent: "emerald",
            Icon: Radio,
          },
        ];
    }
  })();

  const replayEmptyHint = (() => {
    switch (workflowTrack) {
      case "defense":
        return "前往演练舞台完成首场 PPT 控时答辩彩排，系统将自动归档逐页耗时与评委追问复盘。";
      case "baoyan":
        return "前往演练舞台完成首场保研中英文复试模拟，系统将自动归档科研表达与学术深度评分。";
      case "kaoyan":
        return "前往演练舞台完成首场考研复试专业课与英语压测，系统将自动归档复盘与成长曲线。";
      case "kaogong":
        return "前往演练舞台完成首场结构化面试 3 分钟计时口述，系统将自动归档破题与仪态复盘。";
      case "abroad":
        return "前往演练舞台完成首场全英文 Overseas Mock Interview，系统将自动归档表达与逻辑复盘。";
      default:
        return "前往演练舞台完成首场简历模拟面试，系统将自动归档 STAR 评分与成长曲线。";
    }
  })();

  const polylinePath = trendPoints
    .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
    .join(" ");
  const areaPath =
    trendPoints.length >= 2
      ? `M ${trendPoints[0].x.toFixed(1)},82 L ${trendPoints
          .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
          .join(" L ")} L ${trendPoints[trendPoints.length - 1].x.toFixed(1)},82 Z`
      : "";

  return (
    <div className="mx-auto max-w-[1380px] px-4 pt-3 pb-16 sm:px-6 lg:px-8 space-y-5">
      {/* Primary Task Card: Start / Continue Active Track Evidence Practice */}
      <div className="rounded-3xl border border-[#e6cf98]/30 bg-gradient-to-r from-[#131a2c]/92 via-[#0f1626]/90 to-[#191620]/90 p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-[0_14px_40px_rgba(0,0,0,0.4)] backdrop-blur-xl">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-[11px] font-semibold text-[#e6cf98]">
            <Sparkles className="w-3.5 h-3.5" />
            <span>
              当前赛道：{activeTrackMeta.label} · 证据核验 → 追问演练 → 原文联动复盘 → 同题 60 秒复练
            </span>
          </div>
          <h2 className="text-base sm:text-lg font-semibold text-white">
            {workflowTrack === "career"
              ? "带着你的简历经历与岗位要求（JD），进入面试官证据追问与复盘"
              : workflowTrack === "defense"
              ? "上传你的答辩课件和项目报告，进入技术评委按证据追问与原文复盘"
              : `继续「${activeTrackMeta.label}」核心材料准备与按证据追问演练`}
          </h2>
          <p className="text-xs text-[#b5b7b2]">
            各赛道场次按账号与场景独立保存，无摄像头纯文字模式亦可完整作答并评分。
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Link
            href={
              workflowTrack === "career"
                ? "/defense-lab?scenario=interview"
                : workflowTrack === "defense"
                ? "/defense-lab?scenario=defense"
                : workflowTrack === "kaoyan"
                ? "/kaoyan"
                : workflowTrack === "baoyan"
                ? "/baoyan"
                : workflowTrack === "kaogong"
                ? "/kaogong"
                : "/abroad"
            }
          >
            <Button className="min-h-[44px] rounded-full">
              <span>
                {workflowTrack === "career"
                  ? "进入求职证据面试"
                  : workflowTrack === "defense"
                  ? "进入答辩材料体检与演练"
                  : `进入${activeTrackMeta.shortLabel}核心流程`}
              </span>
              <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
          {user?.role === "reviewer" && (
            <Link href="/judge">
              <Button variant="outline" className="min-h-[44px] rounded-full">
                <span>进入评审样例工作台</span>
              </Button>
            </Link>
          )}
        </div>
      </div>

      {/* Minimal Floating Cosmic Header */}
      <motion.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="flex flex-wrap items-end justify-between gap-4"
      >
        <div>
          <div className="inline-flex items-center gap-2 text-xs text-[#b0b3ad]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#e6cf98] shadow-[0_0_10px_#e6cf98]" />
            <span>
              {user ? `${user.name} 的备战星核` : "FlowStage 个人备战星核"}
              {lastSavedAt ? ` · 自动保存于 ${lastSavedAt}` : ""}
            </span>
          </div>
          <h1 className="mt-1 font-sans text-3xl sm:text-[34px] font-semibold tracking-tight bg-gradient-to-r from-[#ffffff] via-[#e8e9e4] to-[#e6cf98] bg-clip-text text-transparent">
            {activeTrackMeta.shortLabel}工作台
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.05] hover:bg-white/[0.11] border border-white/[0.14] hover:border-[#e6cf98]/45 px-3.5 py-2 text-xs text-[#d6d7d2] hover:text-white backdrop-blur-2xl shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] transition-all"
          >
            <Orbit className="w-3.5 h-3.5 text-[#e6cf98]" />
            <span>返回星核全景</span>
          </Link>
          <button
            type="button"
            onClick={resetTrackChoice}
            title="打开全屏方向引导页"
            className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.05] hover:bg-white/[0.11] border border-white/[0.14] hover:border-[#e6cf98]/45 px-3.5 py-2 text-xs text-[#d6d7d2] hover:text-white backdrop-blur-2xl shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] transition-all cursor-pointer"
          >
            <Compass className="w-3.5 h-3.5 text-[#e6cf98]" />
            <span className="hidden sm:inline">方向引导</span>
          </button>
        </div>
      </motion.div>

      {/* ROW 1: Above-the-Fold 8:4 Spatial Frosted-Glass Bento (Focus Stage + Live Telemetry) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left 8 Cols: Frosted Spatial Focus Stage */}
        <div className="lg:col-span-8 relative overflow-hidden rounded-[28px] bg-gradient-to-br from-white/[0.09] via-[#131b2e]/42 to-[#070b15]/52 border border-white/[0.15] backdrop-blur-2xl backdrop-saturate-150 shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_28px_70px_rgba(0,0,0,0.48)] flex flex-col justify-between">
          {/* Subtle internal cosmic orb glow echoing homepage */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full blur-[72px]"
            style={{
              background:
                "radial-gradient(circle, rgba(230,207,152,0.22) 0%, rgba(126,168,235,0.14) 48%, transparent 74%)",
            }}
          />

          <div className="relative z-10 p-6 sm:p-7 space-y-5">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 rounded-full bg-[#e6cf98]/[0.11] border border-[#e6cf98]/30 px-3 py-1 text-[10.5px] font-semibold uppercase tracking-[0.16em] text-[#f0dcb0]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#e6cf98]" />
                <span>ACTIVE TRACK · {activeTrackMeta.label}</span>
              </div>
              <h2 className="text-xl sm:text-[26px] font-semibold leading-snug tracking-tight text-[#f4f5f2]">
                {currentFocusTitle}
              </h2>
              <p className="text-xs sm:text-[13.5px] text-[#b4b7b1] max-w-2xl leading-relaxed">
                {currentFocusHint}
              </p>
            </div>

            {/* Compact 3-Step Frosted Progress Rail */}
            <div className="flex flex-wrap items-center gap-2">
              {trackSteps.map((step, i) => (
                <React.Fragment key={step.index}>
                  <Link
                    href={step.href}
                    className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs transition-all border backdrop-blur-md ${
                      step.done
                        ? "bg-[#e6cf98]/[0.14] border-[#e6cf98]/40 text-[#f6e9c8] hover:bg-[#e6cf98]/22"
                        : "bg-white/[0.045] border-white/[0.12] text-[#c2c5bf] hover:text-white hover:border-white/[0.24] hover:bg-white/[0.09]"
                    }`}
                  >
                    {step.done ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#e6cf98]" />
                    ) : (
                      <span className="font-mono text-[10px] text-[#8a8e87]">
                        {step.index}
                      </span>
                    )}
                    <span className="font-medium">{step.label}</span>
                  </Link>
                  {i < trackSteps.length - 1 && (
                    <span className="text-white/25 text-xs select-none">→</span>
                  )}
                </React.Fragment>
              ))}
            </div>

            {/* Focused Primary + Secondary CTA */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button
                size="lg"
                variant="default"
                onClick={() => router.push(primaryAction.href)}
              >
                <span>{primaryAction.label}</span>
                <ArrowRight className="w-4 h-4" />
              </Button>
              <Button
                size="lg"
                variant="outline"
                onClick={() =>
                  router.push(
                    workflowTrack === "defense" ? "/studio?mode=defense" : "/studio"
                  )
                }
              >
                <Radio className="w-4 h-4 text-[#e6cf98]" />
                <span>{studioCtaLabel}</span>
              </Button>
            </div>
          </div>

          {/* Translucent Integrated 4-Metric Frosted Strip */}
          <div className="relative z-10 grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-white/[0.08] border-t border-white/[0.1] bg-white/[0.025]">
            {trackMetrics.map((metric) => (
              <Link
                key={metric.label}
                href={metric.href}
                className="group px-5 py-3.5 hover:bg-white/[0.05] transition-colors"
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-[11px] text-[#a5a8a2] truncate">
                    {metric.label}
                  </span>
                  <ArrowUpRight className="w-3 h-3 text-[#7c807a] opacity-60 group-hover:opacity-100 group-hover:text-[#e6cf98] transition-all shrink-0" />
                </div>
                <div className="mt-1 flex items-baseline gap-1 font-sans text-xl font-semibold tracking-tight tabular-nums text-[#f4f5f2]">
                  <span>{metric.value}</span>
                  {metric.unit && (
                    <span className="text-[11px] font-normal text-[#8a8e87]">
                      {metric.unit}
                    </span>
                  )}
                </div>
                <div className="mt-0.5 text-[10.5px] text-[#8f938d] truncate">
                  {metric.sub}
                </div>
              </Link>
            ))}
          </div>
        </div>

        {/* Right 4 Cols: Frosted Telemetry & Growth Card (Above the Fold) */}
        <Card className="lg:col-span-4 h-full flex flex-col justify-between p-6 rounded-[28px] space-y-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between pb-3.5 border-b border-white/[0.09]">
              <div className="flex items-center gap-2 text-sm font-semibold tracking-tight text-[#f4f5f2]">
                <History className="w-4 h-4 text-[#e6cf98]" />
                <span>实战复盘与走势</span>
              </div>
              <Link
                href="/replay"
                className="text-xs text-[#e6cf98] hover:text-white inline-flex items-center gap-1 transition-colors"
              >
                <span>全部复盘</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {/* Big Editorial Readiness Readout */}
            <div className="flex items-end justify-between rounded-2xl bg-white/[0.04] border border-white/[0.09] px-4 py-3 backdrop-blur-md">
              <div>
                <div className="text-[11px] text-[#a5a8a2]">最新有效实战分</div>
                <div className="mt-0.5 flex items-baseline gap-1.5 font-sans text-3xl font-semibold tabular-nums text-[#f4f5f2]">
                  <span>
                    {effectiveLatestReplay
                      ? effectiveLatestReplay.summary.overallScore.toFixed(1)
                      : "--"}
                  </span>
                  <span className="text-xs font-normal text-[#8a8e87]">/ 100</span>
                </div>
              </div>
              <div className="text-right">
                <span className="inline-flex items-center gap-1 rounded-full bg-[#e6cf98]/12 border border-[#e6cf98]/28 px-2.5 py-0.5 text-[11px] font-mono text-[#e6cf98]">
                  {scoreDelta !== null
                    ? `${scoreDelta >= 0 ? `+${scoreDelta}` : scoreDelta} 分`
                    : `${validTrackSessions.length} 场有效`}
                </span>
              </div>
            </div>

            {/* Growth Sparkline Chart */}
            {trendPoints.length >= 2 && (
              <div className="rounded-2xl bg-white/[0.03] border border-white/[0.08] px-3.5 py-3">
                <div className="flex items-center justify-between text-[11px] mb-1.5">
                  <span className="inline-flex items-center gap-1.5 text-[#a5a8a2]">
                    <TrendingUp className="w-3.5 h-3.5 text-[#e6cf98]" />
                    <span>近 {trendPoints.length} 场曲线</span>
                  </span>
                </div>
                <svg
                  viewBox="0 0 320 86"
                  className="w-full h-[72px] overflow-visible"
                  role="img"
                  aria-label="实战综合分成长曲线"
                >
                  <defs>
                    <linearGradient id="wsTrendFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#e6cf98" stopOpacity="0.3" />
                      <stop offset="100%" stopColor="#e6cf98" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  <line
                    x1="16"
                    y1="22"
                    x2="304"
                    y2="22"
                    stroke="rgba(255,255,255,0.07)"
                    strokeDasharray="3 4"
                  />
                  <line
                    x1="16"
                    y1="52"
                    x2="304"
                    y2="52"
                    stroke="rgba(255,255,255,0.07)"
                    strokeDasharray="3 4"
                  />
                  {areaPath && <path d={areaPath} fill="url(#wsTrendFill)" />}
                  <polyline
                    fill="none"
                    stroke="#e6cf98"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={polylinePath}
                  />
                  {trendPoints.map((pt, idx) => {
                    const isLast = idx === trendPoints.length - 1;
                    return (
                      <g key={pt.id}>
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r={isLast ? 4 : 2.8}
                          fill={isLast ? "#ffffff" : "#e6cf98"}
                          stroke="#0a0e18"
                          strokeWidth="1.5"
                        />
                        <text
                          x={pt.x}
                          y={Math.max(10, pt.y - 8)}
                          textAnchor="middle"
                          fill={isLast ? "#ffffff" : "rgba(230,207,152,0.82)"}
                          fontSize="9.5"
                          fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                        >
                          {pt.score.toFixed(1)}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
            )}
          </div>

          {/* Compact Recent Replay List (top 3 for crisp density) */}
          <div className="flex-1 divide-y divide-white/[0.07]">
            {recentSessions.length === 0 ? (
              <div className="h-full min-h-[120px] flex flex-col items-center justify-center text-center px-3 py-4 space-y-2.5">
                <p className="text-xs text-[#9fa39d] leading-relaxed">
                  {replayEmptyHint}
                </p>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    router.push(
                      workflowTrack === "defense"
                        ? "/studio?mode=defense"
                        : "/studio"
                    )
                  }
                >
                  <Radio className="w-3.5 h-3.5 text-[#e6cf98]" />
                  <span>开始首场演练</span>
                </Button>
              </div>
            ) : (
              recentSessions.slice(0, 3).map((s) => (
                <Link
                  key={s.id}
                  href="/replay"
                  className="group flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-[#ecece9] truncate group-hover:text-[#e6cf98] transition-colors">
                      {s.workTitle || s.summary.sessionTitle}
                    </div>
                    <div className="mt-0.5 text-[10.5px] text-[#8a8e87]">
                      {s.createdAt} · {s.summary.durationLabel}
                    </div>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 font-mono text-[10.5px] tabular-nums border ${
                      s.sessionSource === "auto_demo"
                        ? "bg-sky-500/12 border-sky-400/28 text-sky-200"
                        : s.recordQuality === "insufficient" ||
                          s.sessionSource === "insufficient"
                        ? "bg-amber-500/12 border-amber-400/28 text-amber-200"
                        : s.sessionSource === "real_voice" ||
                          s.sessionSource === "text_only"
                        ? "bg-emerald-400/12 border-emerald-400/28 text-emerald-300"
                        : "bg-white/[0.06] border-white/[0.1] text-[#b0b3ad]"
                    }`}
                  >
                    {s.sessionSource === "auto_demo"
                      ? "自动演示"
                      : s.recordQuality === "insufficient" ||
                        s.sessionSource === "insufficient"
                      ? "数据不足"
                      : !s.sessionSource && s.isLiveRecord
                      ? "来源未确认"
                      : s.summary.overallScore.toFixed(1)}
                  </span>
                </Link>
              ))
            )}
          </div>
        </Card>
      </div>

      {/* ROW 2: 3 Luminous Frosted Action Portals (Full-Width Symmetric Bento) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {trackActionCards.map((item, idx) => {
          const Icon = item.Icon;
          return (
            <SpotlightCard
              key={item.title}
              interactive
              accent={item.accent}
              onClick={() => router.push(item.href)}
              className="p-6 flex flex-col justify-between gap-5 group"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="grid h-10 w-10 place-items-center rounded-2xl bg-gradient-to-br from-white/[0.12] to-white/[0.03] border border-white/[0.15] text-[#e6cf98] shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] group-hover:border-[#e6cf98]/45 transition-all">
                    <Icon className="w-4.5 h-4.5" />
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.05] border border-white/[0.1] px-2.5 py-0.5 text-[10px] font-mono tracking-wider text-[#a5a8a2]">
                    <span className="text-[#e6cf98]">0{idx + 1}</span>
                    <span>{item.badge}</span>
                  </span>
                </div>
                <div>
                  <h3 className="text-[15.5px] font-semibold text-[#f4f5f2] group-hover:text-[#e6cf98] transition-colors">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-xs text-[#a9aca6] leading-relaxed line-clamp-2">
                    {item.desc}
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-between pt-3.5 border-t border-white/[0.09] text-xs font-medium text-[#e6cf98]">
                <span>进入模块</span>
                <ArrowUpRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </div>
            </SpotlightCard>
          );
        })}
      </div>

      {/* ROW 2.5: Track-Scoped Real-Time Live News Digest Widget (Top 3 Live Headlines) */}
      <TrackNewsWidget />

      {/* ROW 3: Portfolio Works Hub (External resources moved to top-nav /resources) */}
      {workflowTrack !== "kaogong" && (
        <div className="space-y-4 pt-1">
          <PortfolioWorksHub />
        </div>
      )}
    </div>
  );
}
