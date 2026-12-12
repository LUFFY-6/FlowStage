"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Presentation,
  FileText,
  Volume2,
  VolumeX,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Timer,
  EyeOff,
  Eye,
  Video,
  PictureInPicture2,
  Zap,
  Flag,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { VoicePill } from "@/components/ui/voice-pill";
import { VideoHudStage } from "@/components/features/studio/video-hud-stage";
import { ExaminerPresenceCard } from "@/components/features/studio/examiner-presence-card";
import {
  PreStageCockpit,
  type InterviewerStyle,
  type StagePreset,
} from "@/components/features/studio/pre-stage-cockpit";
import {
  LiveDialogueDock,
  type DialogueTurn,
} from "@/components/features/studio/live-dialogue-dock";
import { PptSlideCanvas } from "@/components/features/ppt/ppt-slide-canvas";
import { RenderedResumeSheet } from "@/components/features/resume/rendered-resume-sheet";
import type { StudioQuestion } from "@/data/mocks/studio-mock";
import type {
  ReplaySessionRecord,
  ReplayTurnAudit,
  SlideTimingRecord,
  TimelineAnomaly,
  TimelineSample,
} from "@/data/mocks/replay-mock";
import type { NeuralVoiceId } from "@/app/api/tts/route";
import { useFlowStage } from "@/lib/flowstage-store";
import {
  buildQuestionsForWork,
  parseUploadedWorkFile,
} from "@/lib/work-file-parser";
import { analyzeJdMatch } from "@/lib/resume-intelligence";
import type { EdgeVisionTelemetry } from "@/lib/algorithms/edge-vision-tracker";
import { EdgeProsodyAnalyzer } from "@/lib/algorithms/edge-prosody-analyzer";
import { getTrackStageProfile } from "@/data/track-stage-presets";
import {
  matchCareerRoleFamily,
  buildCareerPresetQuestions,
} from "@/lib/career-role-matcher";
import {
  evaluateAnswerContent,
  type ContentEvaluationAudit,
} from "@/lib/algorithms/answer-evaluator";

interface DeepQuestionMeta {
  interviewerIntent?: string;
  redFlags?: string;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: Event) => void) | null;
  start: () => void;
  stop: () => void;
}

type MainStageView = "dual" | "ppt" | "resume";

const NEURAL_VOICES: {
  id: NeuralVoiceId;
  label: string;
  gender: "女声" | "男声" | "Female" | "Male";
}[] = [
  { id: "female-warm", label: "晓晓 · 知性考官", gender: "女声" },
  { id: "male-steady", label: "云希 · 沉稳技术官", gender: "男声" },
  { id: "male-judge", label: "云健 · 浑厚评委", gender: "男声" },
  { id: "female-senior", label: "晓伊 · 温和学姐", gender: "女声" },
];

const EN_NEURAL_VOICES: {
  id: NeuralVoiceId;
  label: string;
  gender: "女声" | "男声" | "Female" | "Male";
}[] = [
  { id: "en-female", label: "Aria · Admissions (EN)", gender: "Female" },
  { id: "en-male", label: "Guy · Professor (EN)", gender: "Male" },
];

function formatSec(totalSec: number): string {
  const safe = Math.max(0, totalSec);
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function nowTimeLabel(): string {
  return new Date().toLocaleTimeString("zh-CN", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function isEnglishPrompt(text: string): boolean {
  const clean = text.replace(/[\s\d.,!?;:'"()\-—/]+/g, "");
  if (clean.length < 6) return false;
  const latinCount = (clean.match(/[a-zA-Z]/g) ?? []).length;
  return latinCount / clean.length >= 0.55;
}

function buildLocalSmartFollowUp(params: {
  answer: string;
  hasContext: boolean;
  hasAction: boolean;
  hasResult: boolean;
  workTitle: string;
  style: InterviewerStyle;
  workflowTrack?: string;
  currentQuestion?: StudioQuestion;
  activePromptText?: string;
  roleTitle?: string;
}): {
  reaction: string;
  followUpQuestion: string;
  score: number;
  strengths: string[];
  gaps: string[];
  keywords: string[];
  upgradedAnswer: string;
  audit: ContentEvaluationAudit;
} {
  const {
    answer,
    workTitle,
    style,
    workflowTrack,
    currentQuestion,
    activePromptText,
    roleTitle,
  } = params;
  const promptForEval =
    activePromptText || currentQuestion?.question || workTitle;
  const contentAudit = evaluateAnswerContent({
    questionPrompt: promptForEval,
    answerText: answer,
    referenceKeywords: currentQuestion?.coachKeywords.map((k) => k.keyword),
    track: workflowTrack,
  });
  const baseScore = contentAudit.contentOverall;

  // Overseas English Mock Interview
  if (workflowTrack === "abroad" || isEnglishPrompt(promptForEval)) {
    const wordCount = answer.trim().split(/\s+/).filter(Boolean).length;
    return {
      reaction: contentAudit.isFabricated
        ? "You mentioned the metric was unmeasured or fabricated—admissions committees value intellectual honesty over inflated numbers."
        : contentAudit.isOffTopic
        ? "Your response does not directly address the question yet. Let's refocus on the prompt."
        : "Thanks for the response. Let's probe deeper into your personal contribution and methodology.",
      followUpQuestion:
        "Could you clarify your exact personal contribution versus the team's work, and what major limitation you would address next?",
      score: baseScore,
      strengths: [
        `[Content] ${contentAudit.strengths[0] || "Attempted to address the prompt"}`,
        `[Expression] ${wordCount >= 25 ? "Sufficient elaboration length" : "Concise delivery"}`,
      ],
      gaps: [
        `[Content] ${contentAudit.gaps[0] || contentAudit.missingEvidence[0] || "Clarify baseline & evaluation setup"}`,
        `[Expression] ${wordCount < 25 ? "Expand with smoother academic transition phrases" : "Use stronger ownership verbs (e.g., designed, evaluated)"}`,
      ],
      keywords: ["Personal Ownership", "Baseline & Method", "Academic Transitions"],
      upgradedAnswer:
        "In this project, I personally designed the evaluation pipeline and compared our method against the baseline under identical test conditions, then documented the main failure cases for future iteration.",
      audit: contentAudit,
    };
  }

  // Admitted fabrication / unmeasured data
  if (contentAudit.isFabricated) {
    return {
      reaction:
        "你明确提到这个数据没有实测或是随手编的，在真实面试与答辩中编造指标是红线，本轮证据分计 0 分。",
      followUpQuestion:
        "请抛开未测过的数字，如实说明你当时具体做了哪些排查动作；如果现在让你补做一次可信测量，你会怎么设计测试条件与对照口径？",
      score: baseScore,
      strengths: [],
      gaps: contentAudit.gaps,
      keywords: ["如实交代未测边界", "陈述真实排查动作", "给出可复核验证方案"],
      upgradedAnswer:
        "坦诚说明：这个指标我当时尚未在生产环境做系统压测，不过我实际完成了瓶颈定位与方案改造；如果补测，我会在固定弱网/并发条件下采 500 次样本，对比改造前后的 P95 耗时。",
      audit: contentAudit,
    };
  }

  // Clearly off-topic answer
  if (contentAudit.isOffTopic) {
    return {
      reaction:
        "刚才这段回答偏离了当前题目考察点，与题目要求解决的问题没有直接关联。",
      followUpQuestion:
        "请先回到原题，结合与本岗位/本赛道相关的真实经历或思路，按「核心立场/场景 → 具体做法 → 支撑依据」重新回答一遍。",
      score: baseScore,
      strengths: [],
      gaps: contentAudit.gaps,
      keywords: ["紧扣当前题干", "给出专业做法", "补充事实依据"],
      upgradedAnswer:
        "结论先行：先直接回应题干核心问题，再分步说明具体应对或实施方案，最后给出可验证的案例或结果支撑。",
      audit: contentAudit,
    };
  }

  const strengths = contentAudit.strengths;
  const gaps =
    contentAudit.gaps.length > 0
      ? contentAudit.gaps
      : contentAudit.missingEvidence;

  // Track-specific & Question-type-specific follow-up routing (P0-3)
  if (workflowTrack === "kaogong") {
    const qAll = `${currentQuestion?.tag || ""} ${promptForEval}`;
    if (/(动机|报考|初心|为什么|自我认知|岗位匹配)/.test(qAll)) {
      return {
        reaction:
          "你的报考意愿表达出来了，我再进一步核查你对具体岗位职责与基层工作节奏的真实认知。",
        followUpQuestion:
          "如果入职后前半年主要承担繁琐重复的台账核查与基层接待，与你的专业预期存在落差，你具体做了哪些履职准备来稳住心态并做出实绩？",
        score: baseScore,
        strengths,
        gaps,
        keywords: ["岗位职责认知", "基层落差应对", "实绩与履职准备"],
        upgradedAnswer:
          "我报考该岗位基于对政策执行与群众服务的长期认同。针对基层基础工作繁琐的特点，我提前梳理了岗位日常流程与相关法规，并准备通过台账标准化与一线走访把小事做细，在服务群众中沉淀专业能力。",
        audit: contentAudit,
      };
    }
    if (/(应急|突发|舆情|投诉|冲突|现场|危机)/.test(qAll)) {
      return {
        reaction:
          "你的处置方向基本稳妥，考官重点看你在高压突发场景下的风险轻重缓急判断与处置顺序。",
        followUpQuestion:
          "如果现场同时出现群众情绪激动围观和网络短视频发酵两个风险点，你会先稳控哪一环？按什么先后顺序分工上报并形成后续长效机制？",
        score: baseScore,
        strengths,
        gaps,
        keywords: ["先稳控现场风险", "分级核实与上报", "舆情回应与长效机制"],
        upgradedAnswer:
          "坚持「先稳控后核查、先线下后线上」顺序：第一步到场亮明身份安抚情绪、疏散围观防次生风险；第二步分头核实政策口径并向上级汇报；第三步统一口径公开回应舆情，事后复盘流程漏洞建立长效预防机制。",
        audit: contentAudit,
      };
    }
    return {
      reaction:
        "观点比较清晰，下面我从一线落地与群众获得感角度追问一步。",
      followUpQuestion:
        "在推进你刚才提到的这项工作时，如果基层人手紧、部分群众不理解不配合，你会如何开展摸底调研并确保政策既合规又落地见效？",
      score: baseScore,
      strengths,
      gaps,
      keywords: ["群众立场与调研", "多部门联动", "合规落地与复盘"],
      upgradedAnswer:
        "先通过实地走访和分类座谈摸清不同群体诉求，再联合相关部门细化便民执行方案，做到政策解释通俗透明、推进节奏分批试点，最后用群众回访满意度检验整改闭环。",
      audit: contentAudit,
    };
  }

  if (workflowTrack === "baoyan" || workflowTrack === "kaoyan") {
    return {
      reaction:
        "研究思路比较清楚，导师组会继续追问你的方法论严谨性与个人独立贡献边界。",
      followUpQuestion:
        "在这个课题或核心课程设计里，你为什么选择当前方法而不是主流基线方案？如果实验结果与你的假设不符，你会如何设计消融实验定位根因？",
      score: baseScore,
      strengths,
      gaps,
      keywords: ["基线对比依据", "消融实验设计", "个人独立贡献"],
      upgradedAnswer:
        "针对现有基线在目标场景下的瓶颈，我独立负责了核心模块设计与对照实验，通过控制变量与消融分析验证了关键改进项的有效性，并明确记录了边界条件与后续优化方向。",
      audit: contentAudit,
    };
  }

  if (workflowTrack === "defense") {
    return {
      reaction:
        style === "gentle"
          ? "答辩主线清楚，评委席会针对当前页的核心论点做一轮细节核验。"
          : "结论听到了，评委席需要核实你当前页方案的落地边界与实测口径。",
      followUpQuestion:
        contentAudit.evidenceScore < 55
          ? "你刚才讲了方案设计，但缺少可复核的对比实验或实测条件：请问对照组如何设置，关键结论是在什么样本规模下验证的？"
          : `围绕《${workTitle}》当前展示的方案，如果评委质疑它的可复现性或极端场景下的失效风险，你的兜底策略和证据是什么？`,
      score: baseScore,
      strengths,
      gaps,
      keywords: ["对照组与样本口径", "失效边界兜底", "紧扣当前页论点"],
      upgradedAnswer: `围绕《${workTitle}》，我们先明确了基准对照组与测试条件，逐项验证了核心模块的收益，并对极端边界场景给出了降级兜底方案。`,
      audit: contentAudit,
    };
  }

  // Career track: distinguish design/product/general vs engineering
  const isNonEngCareer = /(视觉|设计|运营|市场|产品|人力|职能|编辑|策划)/i.test(
    `${roleTitle || ""} ${promptForEval}`
  );
  if (isNonEngCareer) {
    return {
      reaction:
        "方案思路比较清晰，我从岗位实际交付与跨团队协作角度再追问一层。",
      followUpQuestion:
        contentAudit.evidenceScore < 55
          ? "你刚才描述了整体做法，能补充一个具体交付案例吗？当时受众反馈或业务指标有什么可观察的变化，你是怎么复盘迭代的？"
          : "如果在排期压缩一半、且上游需求方与研发/合作方对视觉或方案规范有明显分歧时，你会怎样取舍并推动落地？",
      score: baseScore,
      strengths,
      gaps,
      keywords: ["交付规范与取舍", "跨团队共识推进", "用户/业务反馈验证"],
      upgradedAnswer:
        "我会先对齐核心业务目标与不可妥协的体验底线，把方案拆为 MVP 必保项与后续迭代项，用可交互原型或样例对齐合作方预期，并在上线后通过用户反馈与转化数据复盘优化。",
      audit: contentAudit,
    };
  }

  // Engineering career follow-up
  const triggerHit = currentQuestion?.followUpTriggers?.find((t) =>
    new RegExp(t.pattern, "i").test(answer)
  );
  const needsTestCondition = contentAudit.evidenceScore < 65;

  return {
    reaction: needsTestCondition
      ? style === "gentle"
        ? "你的排查与优化思路很清晰，不过技术面试官还会重点核实测试条件与前后对比口径。"
        : "思路本身是合理的，但还没有给出具体的测试环境、样本口径和优化前后对比数据。"
      : "主线和证据口径比较扎实，我顺着你刚才的方案深挖一层边界与权衡。",
    followUpQuestion:
      triggerHit?.probe ||
      (needsTestCondition
        ? "能补充一下你这套优化的测试条件和前后对比数据吗？比如在什么设备/网络/并发条件下测的，优化前后的核心指标分别是多少？"
        : `围绕《${workTitle}》，在你刚才的方案基础上，如果流量规模扩大或出现弱网/异常依赖，最先暴露的瓶颈会是什么，你怎么权衡取舍与兜底？`),
    score: baseScore,
    strengths,
    gaps,
    keywords: needsTestCondition
      ? ["测试环境与工具", "优化前后双端对比", "统计口径（均值/P95）"]
      : ["方案 A/B 权衡", "极端边界兜底", "可观测监控验证"],
    upgradedAnswer: `结论先行：围绕《${workTitle}》，我先通过性能/压测工具定位核心瓶颈，对比备选方案后实施分阶段改造，在同等测试条件下验证了优化前后的 P95 指标收益，并补齐了异常降级兜底。`,
    audit: contentAudit,
  };
}

export function StudioStage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const {
    accountScope,
    workflowTrack,
    setWorkflowTrack,
    activeTargetJob,
    setActiveTargetJob,
    resume,
    activeTemplateId,
    jdText,
    setJdText,
    works,
    selectedWorkId,
    setSelectedWorkId,
    addCustomWork,
    pptDeck,
    aiConfig,
    hasAiAccess,
    saveReplaySession,
    triggerToast,
  } = useFlowStage();

  const [stagePhase, setStagePhase] = useState<"setup" | "live">("setup");
  const [practiceMode, setPracticeMode] = useState<"practice" | "exam">("practice");
  const [selectedPresetId, setSelectedPresetId] = useState<string>(
    workflowTrack === "defense" ? "defense-5m" : "interview-15m"
  );
  const [presetDurationSec, setPresetDurationSec] = useState<number>(
    workflowTrack === "defense" ? 300 : 900
  );
  const [interviewerStyle, setInterviewerStyle] = useState<InterviewerStyle>(
    workflowTrack === "defense" ? "judge" : "strict"
  );
  const [ttsEnabled, setTtsEnabled] = useState(true);
  const [selectedVoice, setSelectedVoice] =
    useState<NeuralVoiceId>("female-warm");
  const [isSpeaking, setIsSpeaking] = useState(false);

  const [mainStageView, setMainStageView] = useState<MainStageView>("dual");
  const [carryCameraToLive, setCarryCameraToLive] = useState(false);
  const [showPipCamera, setShowPipCamera] = useState(true);
  const [teleprompterVisible, setTeleprompterVisible] = useState(true);
  const [defenseSlideIdx, setDefenseSlideIdx] = useState(0);
  const [slideSpentMap, setSlideSpentMap] = useState<Record<number, number>>({});
  const [uploadingFile, setUploadingFile] = useState(false);

  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlRef = useRef<string | null>(null);
  const usedAutoDemoRef = useRef(false);
  const realSpeechReceivedRef = useRef(false);
  const hasExplicitSlideParamRef = useRef(false);
  const turnAuditsRef = useRef<ReplayTurnAudit[]>([]);
  const ttsAbortRef = useRef<AbortController | null>(null);
  const ttsSeqRef = useRef(0);
  const [ttsFallbackNote, setTtsFallbackNote] = useState<string | null>(null);

  const academicDirection = resume.education.major?.trim() || "未填写";

  useEffect(() => {
    const modeParam = searchParams.get("mode");
    const workIdParam = searchParams.get("workId");
    const trackParam = searchParams.get("track");
    const jobIdParam = searchParams.get("jobId");
    const slideParam = searchParams.get("slide");

    // Sync explicit jobId from URL so Career handoff never reverts to a preset job
    if (jobIdParam && (trackParam || workflowTrack) === "career" && typeof window !== "undefined") {
      try {
        const raw =
          window.localStorage.getItem(`fs-u:${accountScope}:collectedJobs`) ||
          window.localStorage.getItem("flowstage-collected-jobs-v1");
        if (raw) {
          const parsed = JSON.parse(raw) as {
            id: string;
            title: string;
            company: string;
            salary?: string;
            source?: string;
            jd: string;
          }[];
          const hit = Array.isArray(parsed)
            ? parsed.find((j) => j.id === jobIdParam)
            : null;
          if (hit && activeTargetJob?.id !== hit.id) {
            setActiveTargetJob({
              id: hit.id,
              title: hit.title,
              company: hit.company,
              salary: hit.salary,
              source: hit.source,
            });
            setJdText(
              `目标岗位：${hit.title}（${hit.company} · ${hit.salary || "薪资面议"}）\n${hit.jd}`
            );
          }
        }
      } catch {
        // ignore
      }
    }

    // Force defense track whenever entering with mode=defense or workId=work-live-ppt
    const forcedTrack =
      modeParam === "defense" || workIdParam === "work-live-ppt"
        ? "defense"
        : trackParam;

    const validTracks = ["career", "defense", "baoyan", "kaoyan", "kaogong", "abroad"];
    if (
      forcedTrack &&
      validTracks.includes(forcedTrack) &&
      forcedTrack !== workflowTrack
    ) {
      setWorkflowTrack(
        forcedTrack as "career" | "defense" | "baoyan" | "kaoyan" | "kaogong" | "abroad"
      );
      return;
    }

    if (slideParam) {
      const n = Number(slideParam);
      if (Number.isFinite(n) && n >= 1) {
        hasExplicitSlideParamRef.current = true;
        setDefenseSlideIdx(Math.max(0, Math.floor(n) - 1));
      }
    }

    const profile = getTrackStageProfile(workflowTrack);
    const defaultPreset = profile.presets[1] ?? profile.presets[0];
    if (defaultPreset) {
      setSelectedPresetId(defaultPreset.id);
      setPresetDurationSec(defaultPreset.durationSec);
    }
    setInterviewerStyle(profile.defaultStyle);
    setSelectedVoice((prev) => {
      if (workflowTrack === "abroad") {
        return prev === "en-female" || prev === "en-male" ? prev : "en-female";
      }
      return prev === "en-female" || prev === "en-male" ? "female-warm" : prev;
    });
    setCustomLiveQuestions(null);
    setStagePhase("setup");
    setDialogueTurns([]);
    turnAuditsRef.current = [];
    setElapsedSec(0);

    const qIdParam = searchParams.get("qId");
    if (qIdParam && profile.customQuestions) {
      const customList = profile.customQuestions(
        resume.name,
        academicDirection
      );
      const foundIdx = customList.findIndex((q) => q.id === qIdParam);
      setCurrentQIdx(foundIdx >= 0 ? foundIdx : 0);
    } else {
      setCurrentQIdx(0);
    }
    setMainStageView(workflowTrack === "defense" ? "ppt" : "dual");

    if (workIdParam && works.some((w) => w.id === workIdParam)) {
      setSelectedWorkId(workIdParam);
      return;
    }
    if (modeParam === "defense" || workflowTrack === "defense") {
      if (works.some((w) => w.id === "work-live-ppt")) {
        setSelectedWorkId("work-live-ppt");
      }
    } else if (works.some((w) => w.id === "work-live-resume")) {
      setSelectedWorkId("work-live-resume");
    }
  }, [
    searchParams,
    works,
    workflowTrack,
    setWorkflowTrack,
    setSelectedWorkId,
    resume.name,
    academicDirection,
    accountScope,
    activeTargetJob?.id,
    setActiveTargetJob,
    setJdText,
  ]);

  const activeWork = useMemo(
    () => works.find((w) => w.id === selectedWorkId) ?? works[0],
    [works, selectedWorkId]
  );

  const stageMode: "interview" | "defense" | "script" =
    activeWork?.category === "ppt"
      ? "defense"
      : activeWork?.category === "script"
      ? "script"
      : "interview";

  const jdLocalMatch = useMemo(
    () => analyzeJdMatch(resume, jdText),
    [resume, jdText]
  );

  const trackStageProfile = useMemo(
    () => getTrackStageProfile(workflowTrack),
    [workflowTrack]
  );

  const careerRoleMatch = useMemo(
    () =>
      matchCareerRoleFamily({
        jobTitle: activeTargetJob?.title,
        jdText,
        resumeTargetRole: resume.targetRole,
      }),
    [activeTargetJob?.title, jdText, resume.targetRole]
  );

  const activeStagePreset = useMemo(
    () =>
      trackStageProfile.presets.find((p) => p.id === selectedPresetId) ??
      trackStageProfile.presets[0],
    [trackStageProfile.presets, selectedPresetId]
  );

  const lockedQId = searchParams.get("qId");

  const generatedQuestions = useMemo(() => {
    if (trackStageProfile.customQuestions && stageMode !== "defense") {
      const baseList = trackStageProfile.customQuestions(
        resume.name,
        academicDirection
      );
      const ordered = lockedQId
        ? [
            ...baseList.filter((q) => q.id === lockedQId),
            ...baseList.filter((q) => q.id !== lockedQId),
          ]
        : baseList;
      if (
        workflowTrack === "kaogong" &&
        activeStagePreset?.questionCount &&
        activeStagePreset.questionCount > 0
      ) {
        return ordered.slice(0, activeStagePreset.questionCount);
      }
      return ordered;
    }
    if (!activeWork) return [];
    if (stageMode === "interview") {
      const roleName = activeTargetJob?.title || resume.targetRole || "目标岗位";
      const companyName = activeTargetJob?.company || "目标企业";
      const sanitizeProjectTitle = (raw?: string) => {
        const clean = (raw || "").trim();
        if (!clean || /可点击修改|导入的核心项目经历/.test(clean)) {
          return `${roleName}核心实践项目`;
        }
        return clean;
      };
      const topProject = sanitizeProjectTitle(resume.projects[0]?.name);
      const topHighlight =
        resume.projects[0]?.highlights?.[0] || "核心模块设计与落地";

      return buildCareerPresetQuestions({
        family: careerRoleMatch.family,
        companyName,
        roleName,
        topProjectName: topProject,
        topProjectHighlight: topHighlight,
      });
    }
    return buildQuestionsForWork(activeWork, interviewerStyle);
  }, [
    activeWork,
    stageMode,
    activeTargetJob,
    resume,
    interviewerStyle,
    academicDirection,
    trackStageProfile,
    careerRoleMatch,
    lockedQId,
    workflowTrack,
    activeStagePreset,
  ]);

  const [customLiveQuestions, setCustomLiveQuestions] = useState<
    StudioQuestion[] | null
  >(null);
  const [questionMetaMap, setQuestionMetaMap] = useState<
    Record<string, DeepQuestionMeta>
  >({});
  const [isGeneratingDeepPack, setIsGeneratingDeepPack] = useState(false);

  const questions = customLiveQuestions ?? generatedQuestions;
  const [currentQIdx, setCurrentQIdx] = useState(0);
  const safeQIdx = Math.min(currentQIdx, Math.max(0, questions.length - 1));
  const currentQuestion = questions[safeQIdx] ?? generatedQuestions[0];

  // Multi-turn dialogue turns inside Live Stage
  const [dialogueTurns, setDialogueTurns] = useState<DialogueTurn[]>([]);
  const [isEvaluatingFollowUp, setIsEvaluatingFollowUp] = useState(false);

  const [isPracticing, setIsPracticing] = useState(false);
  const [isAutoDemo, setIsAutoDemo] = useState(false);
  const [liveTranscript, setLiveTranscript] = useState("");
  const [elapsedSec, setElapsedSec] = useState(0);
  const [audioLevel, setAudioLevel] = useState(0);

  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const samplesRef = useRef<TimelineSample[]>([]);
  const realVisionActiveRef = useRef(false);
  const realEyeRef = useRef(91);
  const prosodyAnalyzerRef = useRef<EdgeProsodyAnalyzer | null>(null);
  const prosodyScoreRef = useRef(74);

  const [eyeContact, setEyeContact] = useState(0);
  const [gazeOffsetDeg, setGazeOffsetDeg] = useState(0);
  const [wpm, setWpm] = useState(0);
  const [fillerCount, setFillerCount] = useState(0);

  const handleRealVisionUpdate = useCallback(
    (telemetry: EdgeVisionTelemetry | null) => {
      if (!telemetry) {
        realVisionActiveRef.current = false;
        return;
      }
      realVisionActiveRef.current = true;
      realEyeRef.current = telemetry.eyeContact;
      setEyeContact(telemetry.eyeContact);
      setGazeOffsetDeg(telemetry.yawDeg);
    },
    []
  );

  const [stallCountdown, setStallCountdown] = useState<number | null>(null);
  const [coachHintsVisible, setCoachHintsVisible] = useState(false);

  useEffect(() => {
    setCustomLiveQuestions(null);
    setStagePhase("setup");
    setDialogueTurns([]);
    turnAuditsRef.current = [];
    setElapsedSec(0);
    setCurrentQIdx(0);
    if (!hasExplicitSlideParamRef.current) {
      setDefenseSlideIdx(0);
    }
    setSlideSpentMap({});
  }, [selectedWorkId]);

  const stopSpeech = useCallback(() => {
    ttsSeqRef.current += 1;
    if (ttsAbortRef.current) {
      ttsAbortRef.current.abort();
      ttsAbortRef.current = null;
    }
    if (audioPlayerRef.current) {
      audioPlayerRef.current.pause();
      audioPlayerRef.current = null;
    }
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }, []);

  const speakText = useCallback(
    async (text: string, overrideVoice?: NeuralVoiceId) => {
      if (!ttsEnabled && !overrideVoice) return;
      stopSpeech();
      const seq = ++ttsSeqRef.current;
      const promptIsEnglish = isEnglishPrompt(text);
      const voiceToUse: NeuralVoiceId =
        overrideVoice ??
        (promptIsEnglish || workflowTrack === "abroad"
          ? selectedVoice.startsWith("en-")
            ? selectedVoice
            : "en-female"
          : selectedVoice.startsWith("en-")
          ? "female-warm"
          : selectedVoice);
      const controller = new AbortController();
      ttsAbortRef.current = controller;
      setIsSpeaking(true);
      setTtsFallbackNote(null);

      try {
        const res = await fetch("/api/tts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            text,
            voiceId: voiceToUse,
            rate: interviewerStyle === "strict" ? "+4%" : "+0%",
          }),
        });
        if (seq !== ttsSeqRef.current) return;
        if (!res.ok) throw new Error("Neural TTS failed");

        const blob = await res.blob();
        if (seq !== ttsSeqRef.current) return;
        const url = URL.createObjectURL(blob);
        audioUrlRef.current = url;
        const audio = new Audio(url);
        audioPlayerRef.current = audio;
        audio.onended = () => {
          if (seq === ttsSeqRef.current) setIsSpeaking(false);
        };
        audio.onerror = () => {
          if (seq === ttsSeqRef.current) setIsSpeaking(false);
        };
        await audio.play();
      } catch (err) {
        if (controller.signal.aborted || seq !== ttsSeqRef.current) return;
        if (typeof window !== "undefined" && "speechSynthesis" in window) {
          const isEn =
            promptIsEnglish ||
            workflowTrack === "abroad" ||
            voiceToUse.startsWith("en-");
          setTtsFallbackNote(
            isEn
              ? "Online TTS unavailable · Using browser fallback English voice"
              : "在线神经语音暂不可用 · 当前使用浏览器备用语音"
          );
          const utter = new SpeechSynthesisUtterance(text);
          utter.lang = isEn ? "en-US" : "zh-CN";
          utter.rate = interviewerStyle === "strict" ? 1.06 : 0.98;
          utter.onend = () => {
            if (seq === ttsSeqRef.current) setIsSpeaking(false);
          };
          utter.onerror = () => {
            if (seq === ttsSeqRef.current) setIsSpeaking(false);
          };
          window.speechSynthesis.speak(utter);
        } else {
          setTtsFallbackNote(
            err instanceof Error
              ? `语音合成失败（${err.message}），当前为静音字幕模式`
              : "语音合成不可用，当前为静音字幕模式"
          );
          setIsSpeaking(false);
        }
      }
    },
    [ttsEnabled, selectedVoice, interviewerStyle, workflowTrack, stopSpeech]
  );

  useEffect(() => {
    return () => stopSpeech();
  }, [stopSpeech]);

  useEffect(() => {
    if (!isPracticing) return;
    const t = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
      if (mainStageView === "ppt") {
        setSlideSpentMap((prev) => ({
          ...prev,
          [defenseSlideIdx]: (prev[defenseSlideIdx] ?? 0) + 1,
        }));
      }
    }, 1000);
    return () => window.clearInterval(t);
  }, [isPracticing, mainStageView, defenseSlideIdx]);

  const totalDefenseSlides =
    activeWork?.id === "work-live-ppt"
      ? pptDeck.slides.length
      : Math.max(1, activeWork?.slides?.length ?? 1);

  useEffect(() => {
    if (stagePhase !== "live" || mainStageView !== "ppt") return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "TEXTAREA" || target.tagName === "INPUT")
      ) {
        return;
      }
      if (e.key === "ArrowRight") {
        setDefenseSlideIdx((i) => Math.min(totalDefenseSlides - 1, i + 1));
      } else if (e.key === "ArrowLeft") {
        setDefenseSlideIdx((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [stagePhase, mainStageView, totalDefenseSlides]);

  useEffect(() => {
    if (stagePhase !== "live") return;
    const timer = window.setInterval(() => {
      // Strictly reflect real sensor availability (P0-2): never synthesize fake ~88% eye or ~182 WPM
      const realVisionOn = realVisionActiveRef.current;
      const realSpeechOn =
        realSpeechReceivedRef.current &&
        liveTranscript.trim().length >= 6 &&
        elapsedSec >= 3;

      if (realVisionOn) {
        setEyeContact(realEyeRef.current);
      } else {
        setEyeContact(0);
        setGazeOffsetDeg(0);
      }

      const computedWpm =
        isPracticing && realSpeechOn
          ? Math.max(
              60,
              Math.min(
                280,
                Math.round(
                  (liveTranscript.trim().length / Math.max(elapsedSec, 5)) * 60
                )
              )
            )
          : 0;
      setWpm(computedWpm);

      if (isPracticing && (realVisionOn || realSpeechOn)) {
        samplesRef.current = [
          ...samplesRef.current,
          {
            sec: elapsedSec,
            timeLabel: formatSec(elapsedSec),
            audioAmp: audioLevel > 0 ? Math.min(98, audioLevel) : 0,
            eyeStability: realVisionOn ? realEyeRef.current : 0,
            wpm: computedWpm,
          },
        ].slice(-36);
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [
    stagePhase,
    isPracticing,
    audioLevel,
    liveTranscript,
    elapsedSec,
  ]);

  const autoDemoScript = useMemo(() => {
    const title = activeWork?.title || "我的作品";
    const keyHighlight =
      activeWork?.highlights[0]?.slice(0, 56) ||
      "采用模块化架构与量化指标验证核心方案";
    return `关于《${title}》，我核心解决的痛点是「${keyHighlight}」。在方案选型上我先做了多组基准压测对比，最终把核心链路耗时优化了 42%，同时补齐了边界异常兜底机制。`;
  }, [activeWork]);

  useEffect(() => {
    if (!isPracticing || !isAutoDemo) return;
    let charIdx = 0;
    setLiveTranscript("");
    setCoachHintsVisible(false);

    const typer = window.setInterval(() => {
      charIdx += 3;
      if (charIdx <= autoDemoScript.length) {
        setLiveTranscript(autoDemoScript.slice(0, charIdx));
        setAudioLevel(Math.round(48 + Math.random() * 40));
      } else {
        window.clearInterval(typer);
        setAudioLevel(10);
        setStallCountdown(4);
      }
    }, 95);

    return () => window.clearInterval(typer);
  }, [isPracticing, isAutoDemo, autoDemoScript]);

  useEffect(() => {
    if (stallCountdown === null) return;
    if (stallCountdown <= 0) {
      setStallCountdown(null);
      setCoachHintsVisible(true);
      triggerToast("已为你浮现 3 个破冰救场关键词");
      return;
    }
    const t = window.setTimeout(() => {
      setStallCountdown((prev) => (prev !== null ? prev - 1 : null));
    }, 600);
    return () => window.clearTimeout(t);
  }, [stallCountdown, triggerToast]);

  const stopAudioMeter = () => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((t) => t.stop());
      micStreamRef.current = null;
    }
    setAudioLevel(0);
  };

  const startRealMicMeter = async () => {
    try {
      if (!navigator.mediaDevices?.getUserMedia) return;
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: false,
      });
      micStreamRef.current = stream;
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 1024;
      source.connect(analyser);
      const timeBuffer = new Float32Array(analyser.fftSize);
      const prosody = new EdgeProsodyAnalyzer(ctx.sampleRate);
      prosodyAnalyzerRef.current = prosody;
      let lastProsodyTick = 0;

      const tick = () => {
        analyser.getFloatTimeDomainData(timeBuffer);
        const now = Date.now();
        if (now - lastProsodyTick >= 65) {
          lastProsodyTick = now;
          const snap = prosody.analyzeFrame(timeBuffer, now);
          setAudioLevel(snap.audioLevel);
          prosodyScoreRef.current = snap.pitchVariability;
        }
        rafRef.current = requestAnimationFrame(tick);
      };
      tick();
    } catch {
      // ignore if mic denied
    }
  };

  const handleStartVoicePractice = () => {
    setIsAutoDemo(false);
    setIsPracticing(true);
    setCoachHintsVisible(false);
    void startRealMicMeter();

    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstance;
      webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
    };
    const SpeechRec = w.SpeechRecognition || w.webkitSpeechRecognition;

    if (SpeechRec) {
      try {
        const rec = new SpeechRec();
        rec.lang = workflowTrack === "abroad" ? "en-US" : "zh-CN";
        rec.continuous = true;
        rec.interimResults = true;
        rec.onresult = (event) => {
          let text = "";
          for (let i = 0; i < event.results.length; i++) {
            text += event.results[i][0].transcript;
          }
          if (text.trim().length >= 4) {
            realSpeechReceivedRef.current = true;
          }
          setLiveTranscript(text);
          const matches = text.match(/(嗯|那个|就是|然后|反正)/g);
          setFillerCount(matches ? matches.length : 0);
        };
        rec.onerror = () => {
          triggerToast("语音识别受限，声波正常采集，可直接输入或点「自动演示」");
        };
        rec.start();
        recognitionRef.current = rec;
        triggerToast("麦克风实时收音已开启，请开口作答");
      } catch {
        triggerToast("已进入麦克风声波采集状态");
      }
    } else {
      triggerToast("已开启实时声波采集，支持手动编辑或自动演示");
    }
  };

  const handleStartAutoDemo = () => {
    stopAudioMeter();
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      recognitionRef.current = null;
    }
    usedAutoDemoRef.current = true;
    setIsAutoDemo(true);
    setIsPracticing(true);
    triggerToast(`已开启自动演示（本场将单独归档为「自动演示」，不计入个人实测成绩）`);
  };

  const handleStopPractice = () => {
    stopAudioMeter();
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      recognitionRef.current = null;
    }
    setIsPracticing(false);
    setIsAutoDemo(false);
    setStallCountdown(null);
  };

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
      stopAudioMeter();
    };
  }, []);

  const handleUploadDirectInGreenRoom = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setUploadingFile(true);
    try {
      const parsed = await parseUploadedWorkFile(fileList[0]);
      addCustomWork(parsed);
      setCustomLiveQuestions(null);
    setStagePhase("setup");
    setDialogueTurns([]);
    turnAuditsRef.current = [];
    setElapsedSec(0);
      triggerToast(`已原版载入「${parsed.title}」，点击登台即可演练`);
    } catch {
      triggerToast("解析失败，请上传 PDF / DOCX / PPTX / MD / TXT / 图片");
    } finally {
      setUploadingFile(false);
    }
  };

  const handleSelectPreset = (preset: StagePreset) => {
    setSelectedPresetId(preset.id);
    setPresetDurationSec(preset.durationSec);
    setInterviewerStyle(preset.recommendedStyle);
  };

  const createExaminerTurnFromQuestion = useCallback(
    (q: StudioQuestion): DialogueTurn => ({
      id: `ex-${q.id}-${Date.now()}`,
      role: "examiner",
      text: q.question,
      tag: `${q.tag} · ${q.id}`,
      intent: questionMetaMap[q.id]?.interviewerIntent || q.assessmentFocus,
      redFlags: questionMetaMap[q.id]?.redFlags,
      keywords:
        practiceMode === "exam"
          ? []
          : q.coachKeywords.map((k) => k.keyword),
      timestamp: nowTimeLabel(),
    }),
    [questionMetaMap, practiceMode]
  );

  const handleEnterLiveStage = (keepCameraOn = false) => {
    setCarryCameraToLive(keepCameraOn);
    // Preserve explicit ?qId= or ?slide= selection instead of resetting to 0
    const qIdParam = searchParams.get("qId");
    const slideParam = searchParams.get("slide");
    const activeQList = customLiveQuestions ?? generatedQuestions;
    let startQIdx = 0;
    if (qIdParam) {
      const idx = activeQList.findIndex((q) => q.id === qIdParam);
      if (idx >= 0) startQIdx = idx;
    } else if (currentQIdx > 0 && currentQIdx < activeQList.length) {
      startQIdx = currentQIdx;
    }
    setCurrentQIdx(startQIdx);

    const maxSlideIdx = Math.max(0, totalDefenseSlides - 1);
    const startSlideIdx = slideParam
      ? Math.max(0, Math.min(maxSlideIdx, Math.floor(Number(slideParam)) - 1))
      : Math.max(0, Math.min(maxSlideIdx, defenseSlideIdx));
    setDefenseSlideIdx(startSlideIdx);
    setSlideSpentMap({});
    setElapsedSec(0);
    setFillerCount(0);
    setLiveTranscript("");
    setCoachHintsVisible(false);
    samplesRef.current = [];
    turnAuditsRef.current = [];
    usedAutoDemoRef.current = false;
    realSpeechReceivedRef.current = false;

    // Pick best initial main stage view based on work category
    setMainStageView(stageMode === "defense" ? "ppt" : "dual");

    const firstQ = activeQList[startQIdx] ?? activeQList[0];
    if (stageMode === "defense" && activeWork?.id === "work-live-ppt") {
      const targetSlide = pptDeck.slides[startSlideIdx];
      const slidePromptText = targetSlide
        ? `当前从第 ${startSlideIdx + 1} 页《${targetSlide.title}》开始答辩：请用 60 秒讲清本页核心论点（${targetSlide.bullets[0] || "核心方案"}）并说明你的验证依据。`
        : firstQ?.question || "请开始你的答辩陈述。";
      setDialogueTurns([
        {
          id: `ex-slide-${startSlideIdx + 1}-${Date.now()}`,
          role: "examiner",
          questionId: firstQ?.id || `ppt-slide-${startSlideIdx + 1}`,
          text: slidePromptText,
          tag: `第 ${startSlideIdx + 1} 页评委质询`,
          intent: `核查第 ${startSlideIdx + 1} 页《${targetSlide?.title || "当前页"}》的论证逻辑与实证口径`,
          keywords:
            practiceMode === "exam"
              ? []
              : ["紧扣本页结论", "交代对比条件", "控制单页节奏"],
          timestamp: nowTimeLabel(),
        },
      ]);
    } else if (firstQ) {
      setDialogueTurns([
        {
          ...createExaminerTurnFromQuestion(firstQ),
          questionId: firstQ.id,
        },
      ]);
      if (ttsEnabled) {
        void speakText(firstQ.question);
      }
    } else {
      setDialogueTurns([]);
    }

    setStagePhase("live");
    triggerToast(
      stageMode === "defense"
        ? `演播室就绪：已定位至《${activeWork?.title}》第 ${startSlideIdx + 1} 页`
        : `演播室就绪：已载入《${activeWork?.title}》`
    );
  };

  const handleSelectQuestionIndex = (idx: number) => {
    const safeIdx = Math.max(0, Math.min(questions.length - 1, idx));
    setCurrentQIdx(safeIdx);
    setCoachHintsVisible(false);
    setStallCountdown(null);
    const nextQ = questions[safeIdx];
    if (nextQ) {
      setDialogueTurns((prev) => [
        ...prev,
        createExaminerTurnFromQuestion(nextQ),
      ]);
      if (ttsEnabled) {
        void speakText(nextQ.question);
      }
    }
  };

  const localAnswerAnalysis = useMemo(() => {
    const text = liveTranscript.trim();
    const hasContext = /(背景|场景|当时|痛点|项目|需求|问题|目标)/.test(text);
    const hasAction = /(负责|设计|实现|优化|搭建|引入|采用|解决|排查|重构)/.test(
      text
    );
    const hasResult = /\d+(\.\d+)?(%|倍|ms|秒|万|千|人|次|QPS|分)/.test(text);
    const starScore =
      (hasContext ? 30 : 0) + (hasAction ? 35 : 0) + (hasResult ? 35 : 0);
    return { hasContext, hasAction, hasResult, starScore };
  }, [liveTranscript]);

  const handleSubmitTurnForFollowUp = async () => {
    const cleanAnswer = liveTranscript.trim();
    if (cleanAnswer.length < 8) {
      triggerToast("请先开口作答或在输入框填写至少 8 字，再触发考官实时追问");
      return;
    }

    const candidateTurn: DialogueTurn = {
      id: `cand-${Date.now()}`,
      role: "candidate",
      text: cleanAnswer,
      timestamp: nowTimeLabel(),
    };
    const nextHistory = [...dialogueTurns, candidateTurn];
    setDialogueTurns(nextHistory);
    setLiveTranscript("");
    setCoachHintsVisible(false);
    setIsEvaluatingFollowUp(true);

    const lastExaminerTurn = [...dialogueTurns]
      .reverse()
      .find((t) => t.role === "examiner");
    const activeExaminerPrompt =
      lastExaminerTurn?.text || currentQuestion?.question || "";
    const activeTurnQuestionId =
      lastExaminerTurn?.questionId || currentQuestion?.id || `q-${safeQIdx + 1}`;
    const activeTurnQuestionTag =
      lastExaminerTurn?.tag || currentQuestion?.tag || `第 ${safeQIdx + 1} 题`;

    const localTurnAudit = evaluateAnswerContent({
      questionPrompt: activeExaminerPrompt,
      answerText: cleanAnswer,
      referenceKeywords: currentQuestion?.coachKeywords.map((k) => k.keyword),
      track: workflowTrack,
    });

    const applyFollowUpResult = (result: {
      reaction: string;
      followUpQuestion: string;
      score: number;
      strengths: string[];
      gaps: string[];
      keywords: string[];
      upgradedAnswer?: string;
      audit?: ContentEvaluationAudit;
    }) => {
      const effectiveAudit = result.audit ?? localTurnAudit;
      // Never let a cloud LLM override an explicit fabrication or off-topic penalty upward
      const finalTurnScore =
        effectiveAudit.isFabricated || effectiveAudit.isOffTopic
          ? effectiveAudit.contentOverall
          : result.score;

      const turnRecord: ReplayTurnAudit = {
        turnIndex: turnAuditsRef.current.length + 1,
        questionId: activeTurnQuestionId,
        questionTag: activeTurnQuestionTag,
        questionText: activeExaminerPrompt,
        answerText: cleanAnswer,
        score: finalTurnScore,
        relevanceScore: effectiveAudit.relevanceScore,
        argumentScore: effectiveAudit.argumentScore,
        evidenceScore: effectiveAudit.evidenceScore,
        evidenceTierLabel: effectiveAudit.evidenceTierLabel,
        isOffTopic: effectiveAudit.isOffTopic,
        isFabricated: effectiveAudit.isFabricated,
        matchedQuote: effectiveAudit.matchedQuote,
        quoteSupports: effectiveAudit.quoteSupports,
        missingEvidence: effectiveAudit.missingEvidence,
        followUpQuestion: result.followUpQuestion,
      };
      turnAuditsRef.current = [...turnAuditsRef.current, turnRecord];

      const examinerTurn: DialogueTurn = {
        id: `ex-fu-${Date.now()}`,
        role: "examiner",
        tag: `第 ${turnRecord.turnIndex} 轮追问 · ${effectiveAudit.evidenceTierLabel}`,
        questionId: activeTurnQuestionId,
        text: result.followUpQuestion,
        reaction: result.reaction,
        score: finalTurnScore,
        evidenceTierLabel: effectiveAudit.evidenceTierLabel,
        turnAudit: turnRecord,
        strengths: result.strengths,
        gaps: result.gaps,
        keywords: result.keywords,
        upgradedAnswer: result.upgradedAnswer,
        timestamp: nowTimeLabel(),
      };
      setDialogueTurns((prev) => [...prev, examinerTurn]);
      if (ttsEnabled) {
        void speakText(`${result.reaction} ${result.followUpQuestion}`);
      }
    };

    try {
      if (hasAiAccess) {
        const res = await fetch("/api/ai", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            task: "studio_live_followup",
            apiKey: aiConfig.apiKey,
            baseUrl: aiConfig.baseUrl,
            model: aiConfig.model,
            allowServerFallback: true,
            track: workflowTrack,
            interviewerStyle,
            targetRole:
              workflowTrack === "defense"
                ? pptDeck.name
                : workflowTrack === "career"
                ? `${activeTargetJob?.company || "目标企业"} · ${
                    activeTargetJob?.title || resume.targetRole
                  }`
                : trackStageProfile.badge,
            questionPrompt: activeExaminerPrompt,
            userAnswer: cleanAnswer,
            resumeSummary: workflowTrack === "career" || workflowTrack === "defense"
              ? activeWork?.extractedText.slice(0, 900) || ""
              : `本科专业：${academicDirection}；项目：${resume.projects.map((project) => project.name).join("、")}`,
            dialogueHistory: nextHistory.slice(-6).map((t) => ({
              role: t.role,
              text: t.text,
            })),
          }),
        });
        const data = await res.json();
        if (res.ok && data.followUpQuestion) {
          applyFollowUpResult({
            reaction: data.reaction || "思路清晰，我顺着你刚才的方案继续深挖。",
            followUpQuestion: data.followUpQuestion,
            score: typeof data.score === "number" ? data.score : localTurnAudit.contentOverall,
            strengths: Array.isArray(data.strengths) ? data.strengths : localTurnAudit.strengths,
            gaps: Array.isArray(data.gaps) ? data.gaps : localTurnAudit.gaps,
            keywords: Array.isArray(data.keywords)
              ? data.keywords
              : ["架构权衡", "量化对比", "异常兜底"],
            upgradedAnswer: data.upgradedAnswer,
            audit: localTurnAudit,
          });
          return;
        }
      }

      // Deterministic local smart follow-up fallback (works smoothly even without API key)
      const fallback = buildLocalSmartFollowUp({
        answer: cleanAnswer,
        hasContext: localAnswerAnalysis.hasContext,
        hasAction: localAnswerAnalysis.hasAction,
        hasResult: localAnswerAnalysis.hasResult,
        workTitle: activeWork?.title || "当前作品",
        style: interviewerStyle,
        workflowTrack,
        currentQuestion,
        activePromptText: activeExaminerPrompt,
        roleTitle: workflowTrack === "career" ? activeTargetJob?.title || resume.targetRole : academicDirection,
      });
      applyFollowUpResult(fallback);
    } catch {
      const fallback = buildLocalSmartFollowUp({
        answer: cleanAnswer,
        hasContext: localAnswerAnalysis.hasContext,
        hasAction: localAnswerAnalysis.hasAction,
        hasResult: localAnswerAnalysis.hasResult,
        workTitle: activeWork?.title || "当前作品",
        style: interviewerStyle,
        workflowTrack,
        currentQuestion,
        activePromptText: activeExaminerPrompt,
        roleTitle: workflowTrack === "career" ? activeTargetJob?.title || resume.targetRole : academicDirection,
      });
      applyFollowUpResult(fallback);
    } finally {
      setIsEvaluatingFollowUp(false);
    }
  };

  const handleGenerateDeepQuestionPack = async () => {
    if (!hasAiAccess) {
      triggerToast("请先点击右上角 AI 引擎配置 API Key，即可生成云端定制题库");
      return;
    }
    setIsGeneratingDeepPack(true);
    try {
      const resumeSummary = `姓名：${resume.name}，${workflowTrack === "career" ? "求职意向：" + resume.targetRole : "本科专业：" + academicDirection}，技能：${resume.skills.join(
        "、"
      )}，项目：${resume.projects
        .map((p) => `${p.name}(${p.role}): ${p.highlights.join("；")}`)
        .join(" | ")}`;
      const pptSummary = `${pptDeck.name}：${pptDeck.slides
        .map((s, i) => `P${i + 1} ${s.title}(${s.bullets.slice(0, 2).join("；")})`)
        .join(" | ")}`;

      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          task: "studio_deep_questions",
          apiKey: aiConfig.apiKey,
          baseUrl: aiConfig.baseUrl,
          model: aiConfig.model,
          allowServerFallback: true,
          track: workflowTrack,
          interviewerStyle,
          company:
            workflowTrack === "career"
              ? activeTargetJob?.company || "目标企业"
              : trackStageProfile.badge,
          targetRole:
            workflowTrack === "career"
              ? activeTargetJob?.title || resume.targetRole
              : undefined,
          jdText: workflowTrack === "career" ? jdText : undefined,
          resumeSummary,
          pptSummary,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "生成深度题库失败");

      const rawQs = Array.isArray(data.questions) ? data.questions : [];
      if (rawQs.length === 0) throw new Error("大模型未返回有效题目，请重试");

      const nextMeta: Record<string, DeepQuestionMeta> = {};
      const mapped: StudioQuestion[] = rawQs.map(
        (
          item: {
            id?: string;
            category?: string;
            prompt?: string;
            interviewerIntent?: string;
            starHints?: string[];
            redFlags?: string;
          },
          i: number
        ) => {
          const qId = item.id || `ai-deep-q-${Date.now()}-${i}`;
          nextMeta[qId] = {
            interviewerIntent: item.interviewerIntent,
            redFlags: item.redFlags,
          };
          return {
            id: qId,
            sourceRef:
              stageMode === "defense"
                ? `AI 评委押题 · ${pptDeck.name}`
                : `AI 定制 · ${activeTargetJob?.company || "目标企业"}`,
            tag: item.category || `维度 ${i + 1}`,
            title: item.category || `AI 追问 #${i + 1}`,
            question: item.prompt || "请结合你的核心经历做进一步阐述。",
            coachKeywords: (Array.isArray(item.starHints)
              ? item.starHints
              : ["拆解背景目标", "突出个人核心方案", "给出量化验证"]
            )
              .slice(0, 3)
              .map((hint) => ({ keyword: hint, detail: "" })),
            targetDurationSec: 95,
          };
        }
      );

      setQuestionMetaMap(nextMeta);
      setCustomLiveQuestions(mapped);
      setCurrentQIdx(0);
      if (stagePhase === "live" && mapped[0]) {
        setDialogueTurns([
          {
            id: `ex-pack-${Date.now()}`,
            role: "examiner",
            text: mapped[0].question,
            tag: mapped[0].tag,
            intent: nextMeta[mapped[0].id]?.interviewerIntent,
            redFlags: nextMeta[mapped[0].id]?.redFlags,
            keywords: mapped[0].coachKeywords.map((k) => k.keyword),
            timestamp: nowTimeLabel(),
          },
        ]);
        if (ttsEnabled) void speakText(mapped[0].question);
      }
      triggerToast(`已生成 ${mapped.length} 道全维度 AI 深度考官题！`);
    } catch (err) {
      triggerToast(err instanceof Error ? err.message : "生成深度题库失败");
    } finally {
      setIsGeneratingDeepPack(false);
    }
  };

  const handleFinishAndReplay = () => {
    stopSpeech();
    handleStopPractice();

    const isAutoDemoSession = usedAutoDemoRef.current;
    const candidateTurns = dialogueTurns.filter((t) => t.role === "candidate");
    const combinedCandidateTranscript = isAutoDemoSession
      ? ""
      : [
          ...candidateTurns.map((t) => t.text),
          liveTranscript.trim(),
        ]
          .filter(Boolean)
          .join(" ")
          .trim();

    const charCount = combinedCandidateTranscript.replace(/\s+/g, "").length;
    const realSamples = isAutoDemoSession ? [] : [...samplesRef.current];
    const hasValidAnswer =
      !isAutoDemoSession && (candidateTurns.length > 0 || charCount >= 12);
    const eyeMeasured =
      !isAutoDemoSession && realVisionActiveRef.current && realSamples.length >= 2;
    const speechMeasured =
      !isAutoDemoSession &&
      realSpeechReceivedRef.current &&
      realSamples.length >= 2;

    const sessionSource: ReplaySessionRecord["sessionSource"] = isAutoDemoSession
      ? "auto_demo"
      : !hasValidAnswer
      ? "insufficient"
      : speechMeasured
      ? "real_voice"
      : "text_only";

    const avgEye = eyeMeasured
      ? Number(
          (
            realSamples.reduce((acc, s) => acc + s.eyeStability, 0) /
            realSamples.length
          ).toFixed(1)
        )
      : 0;

    const avgWpmVal = speechMeasured
      ? Math.round(
          realSamples.reduce((acc, s) => acc + Math.max(60, s.wpm), 0) /
            realSamples.length
        )
      : 0;

    // Per-turn independent evaluation (P0-3): never merge different turns against a single question
    const finalTurnAudits: ReplayTurnAudit[] = isAutoDemoSession
      ? []
      : [...turnAuditsRef.current];
    const unsubmittedDraft = isAutoDemoSession ? "" : liveTranscript.trim();
    if (unsubmittedDraft.length >= 12) {
      const latestExaminer = [...dialogueTurns]
        .reverse()
        .find((t) => t.role === "examiner");
      const draftPrompt =
        latestExaminer?.text || currentQuestion?.question || activeWork?.title || "";
      const draftQId =
        latestExaminer?.questionId || currentQuestion?.id || `q-${safeQIdx + 1}`;
      const draftEval = evaluateAnswerContent({
        questionPrompt: draftPrompt,
        answerText: unsubmittedDraft,
        referenceKeywords: currentQuestion?.coachKeywords.map((k) => k.keyword),
        track: workflowTrack,
      });
      finalTurnAudits.push({
        turnIndex: finalTurnAudits.length + 1,
        questionId: draftQId,
        questionTag: latestExaminer?.tag || currentQuestion?.tag,
        questionText: draftPrompt,
        answerText: unsubmittedDraft,
        score: draftEval.contentOverall,
        relevanceScore: draftEval.relevanceScore,
        argumentScore: draftEval.argumentScore,
        evidenceScore: draftEval.evidenceScore,
        evidenceTierLabel: draftEval.evidenceTierLabel,
        isOffTopic: draftEval.isOffTopic,
        isFabricated: draftEval.isFabricated,
        matchedQuote: draftEval.matchedQuote,
        quoteSupports: draftEval.quoteSupports,
        missingEvidence: draftEval.missingEvidence,
      });
    }

    const weakestTurn =
      finalTurnAudits.length > 0
        ? [...finalTurnAudits].sort((a, b) => a.score - b.score)[0]
        : null;

    const contentAudit =
      hasValidAnswer && finalTurnAudits.length > 0
        ? (() => {
            const n = finalTurnAudits.length;
            const avgRel = Math.round(
              finalTurnAudits.reduce((s, t) => s + t.relevanceScore, 0) / n
            );
            const avgArg = Math.round(
              finalTurnAudits.reduce((s, t) => s + t.argumentScore, 0) / n
            );
            const avgEv = Math.round(
              finalTurnAudits.reduce((s, t) => s + t.evidenceScore, 0) / n
            );
            const focus = weakestTurn ?? finalTurnAudits[0];
            const anyFabricated = finalTurnAudits.some((t) => t.isFabricated);
            const allOffTopic = finalTurnAudits.every((t) => t.isOffTopic);
            return {
              relevanceScore: avgRel,
              argumentScore: avgArg,
              evidenceScore: avgEv,
              contentOverall: Math.round(
                finalTurnAudits.reduce((s, t) => s + t.score, 0) / n
              ),
              isOffTopic: allOffTopic,
              isFabricated: anyFabricated,
              evidenceTier: (focus.evidenceTierLabel === "有材料支持"
                ? "material_supported"
                : focus.evidenceTierLabel === "用户自述"
                ? "self_reported"
                : "insufficient") as "material_supported" | "self_reported" | "insufficient",
              evidenceTierLabel: focus.evidenceTierLabel,
              matchedQuote: focus.matchedQuote ?? null,
              quoteSupports: focus.quoteSupports || "",
              strengths: [],
              gaps: focus.missingEvidence,
              missingEvidence: focus.missingEvidence,
              summaryNote:
                n > 1
                  ? `共 ${n} 轮逐题评分（均分：契合 ${avgRel} · 论证 ${avgArg} · 证据 ${avgEv}；薄弱轮次：第 ${focus.turnIndex} 轮 ${focus.score} 分）`
                  : focus.isFabricated
                  ? `检测到自述编造/未实测数据（证据分 0 · 契合 ${avgRel} · 论证 ${avgArg}）`
                  : focus.isOffTopic
                  ? `判定为偏题/无关回答（契合 ${avgRel} · 论证 ${avgArg} · 证据 ${avgEv}）`
                  : `内容三维评估（${focus.evidenceTierLabel}）：契合 ${avgRel} · 论证 ${avgArg} · 证据 ${avgEv}`,
            };
          })()
        : null;

    const logicScore = contentAudit ? contentAudit.argumentScore : 0;
    const fitScore = contentAudit ? contentAudit.relevanceScore : 0;
    const pressureScore = contentAudit ? contentAudit.evidenceScore : 0;
    const speechScore = speechMeasured
      ? avgWpmVal >= 155 && avgWpmVal <= 215
        ? 88
        : Math.max(60, 84 - Math.abs(avgWpmVal - 185) / 5)
      : 0;

    const scoredDimensions: string[] = [];
    const measuredScores: number[] = [];
    if (contentAudit) {
      scoredDimensions.push("题目契合", "论证结构", "可核验证据");
      measuredScores.push(
        contentAudit.relevanceScore,
        contentAudit.argumentScore,
        contentAudit.evidenceScore
      );
    }
    if (eyeMeasured) {
      scoredDimensions.push("眼神稳定");
      measuredScores.push(avgEye);
    }
    if (speechMeasured) {
      scoredDimensions.push("语速节奏");
      measuredScores.push(speechScore);
    }

    const overall =
      measuredScores.length > 0
        ? Number(
            (
              measuredScores.reduce((sum, v) => sum + v, 0) /
              measuredScores.length
            ).toFixed(1)
          )
        : 0;

    const midSec =
      realSamples.length > 0
        ? realSamples[Math.floor(realSamples.length / 2)]?.sec ?? elapsedSec
        : elapsedSec;

    const liveAnomalies: TimelineAnomaly[] =
      hasValidAnswer && contentAudit
        ? [
            {
              id: `live-anom-1-${Date.now()}`,
              sec: midSec,
              timeLabel: formatSec(midSec),
              severity:
                contentAudit.isOffTopic || fillerCount >= 3
                  ? "critical"
                  : "warning",
              category: contentAudit.summaryNote,
              shortTitle: contentAudit.isOffTopic
                ? "偏题/缺少有效证据诊断"
                : `《${
                    workflowTrack === "kaogong"
                      ? "公务员结构化题本"
                      : activeWork?.title || "当前演练"
                  }》作答内容核查`,
              transcript: `“${combinedCandidateTranscript}”`,
              edgeDiagnosis: {
                eyeContact: eyeMeasured
                  ? `${avgEye}%（端侧 ${realSamples.length} 个实测采样点）`
                  : "未测（未开启镜头视觉采样）",
                speechRate: speechMeasured
                  ? `${avgWpmVal} 字/分（理想区间 165-205 字/分）`
                  : "未测（纯文字作答或未采集语音）",
                postureNote:
                  contentAudit.gaps[0] || "内容结构清晰，可继续强化量化验证口径",
                fillerWords: speechMeasured
                  ? fillerCount > 0
                    ? `累计识别到 ${fillerCount} 次“嗯/那个/就是”等口头禅`
                    : "本场未检测到明显口头禅"
                  : "未测（纯文字模式）",
              },
              originalSnippet:
                contentAudit.matchedQuote ||
                combinedCandidateTranscript.slice(0, 120),
              highScoreRewrite:
                dialogueTurns.find((t) => t.upgradedAnswer)?.upgradedAnswer ||
                `结论先行：先直接回应题干核心问题，再交代方案权衡与个人动作，最后给出带对比基线的量化证据。`,
              improvementTag: contentAudit.isOffTopic
                ? "紧扣题干 + 补充真实证据"
                : "补充对比基线与量化口径",
            },
          ]
        : [];

    let slideTimings: SlideTimingRecord[] | undefined;
    if (stageMode === "defense") {
      const sourceSlides =
        activeWork?.id === "work-live-ppt"
          ? pptDeck.slides.map((s) => ({
              title: s.title,
              budgetSeconds: s.budgetSeconds,
            }))
          : activeWork?.slides ?? [];
      slideTimings = sourceSlides.map((s, idx) => ({
        page: idx + 1,
        title: s.title,
        actualSec: isAutoDemoSession ? 0 : slideSpentMap[idx] ?? 0,
        budgetSec: s.budgetSeconds,
      }));
    }

    const record: ReplaySessionRecord = {
      id: `session-${Date.now()}`,
      createdAt: new Date().toLocaleString("zh-CN", {
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      }),
      mode: stageMode,
      track: workflowTrack,
      jobId: workflowTrack === "career" ? activeTargetJob?.id : undefined,
      isLiveRecord: !isAutoDemoSession,
      sessionSource,
      recordQuality: isAutoDemoSession
        ? "sample"
        : hasValidAnswer
        ? "valid"
        : "insufficient",
      scoredDimensions,
      contentAudit: contentAudit
        ? {
            relevanceScore: contentAudit.relevanceScore,
            argumentScore: contentAudit.argumentScore,
            evidenceScore: contentAudit.evidenceScore,
            evidenceTier: contentAudit.evidenceTier,
            evidenceTierLabel: contentAudit.evidenceTierLabel,
            isFabricated: contentAudit.isFabricated,
            isOffTopic: contentAudit.isOffTopic,
            matchedQuote: contentAudit.matchedQuote,
            quoteSupports: contentAudit.quoteSupports,
            missingEvidence: contentAudit.missingEvidence,
            summaryNote: contentAudit.summaryNote,
          }
        : undefined,
      turnAudits: finalTurnAudits.length > 0 ? finalTurnAudits : undefined,
      questionId: weakestTurn?.questionId || currentQuestion?.id,
      pptSlidePage: stageMode === "defense" ? safeDefIdx + 1 : undefined,
      telemetryMeta: {
        eyeMeasured,
        eyeSamples: realSamples.length,
        speechMeasured,
        speechChars: speechMeasured ? liveTranscript.trim().length : 0,
        answerCount: isAutoDemoSession ? 0 : candidateTurns.length,
        durationSec: elapsedSec,
        insufficientReason: isAutoDemoSession
          ? "本场使用了一键自动演示脚本，已单独归档为「自动演示」，不计入个人实测成绩与成长曲线"
          : hasValidAnswer
          ? undefined
          : "本场作答不足，无法评分",
      },
      workId: activeWork?.id,
      workTitle:
        workflowTrack === "kaogong"
          ? "公务员结构化面试题本"
          : activeWork?.title,
      workCategory: activeWork?.category,
      summary: {
        overallScore: overall,
        rankPercentile: isAutoDemoSession
          ? "自动演示 · 不计入个人成绩"
          : hasValidAnswer
          ? `${sessionSource === "real_voice" ? "真实语音" : "纯文字"} · 评分范围：${scoredDimensions.join("/")}`
          : "数据不足 · 未生成评分",
        sessionTitle: `${
          workflowTrack === "kaogong"
            ? `公务员结构化题本（${currentQuestion?.id || "kg"}）`
            : workflowTrack === "career"
            ? `${careerRoleMatch.label} · ${activeTargetJob?.title || resume.targetRole}`
            : activeWork?.title || "演练"
        } · ${trackStageProfile.sessionTitleSuffix}`,
        durationLabel: formatSec(elapsedSec),
        avgEyeContact: avgEye,
        avgWpm: avgWpmVal,
        totalFillers: speechMeasured ? fillerCount : 0,
        edgeFramesUploaded: 0,
      },
      radarData: [
        { dimension: trackStageProfile.radarLabels[0], score: Math.round(logicScore), benchmark: 82 },
        { dimension: trackStageProfile.radarLabels[1], score: eyeMeasured ? Math.round(avgEye) : 0, benchmark: 80 },
        { dimension: trackStageProfile.radarLabels[2], score: speechMeasured ? Math.round(speechScore) : 0, benchmark: 84 },
        { dimension: trackStageProfile.radarLabels[3], score: Math.round(fitScore), benchmark: 79 },
        { dimension: trackStageProfile.radarLabels[4], score: Math.round(pressureScore), benchmark: 76 },
      ],
      timelineSamples: realSamples,
      anomalies: liveAnomalies,
      fullTranscript: combinedCandidateTranscript,
      slideTimings,
    };

    saveReplaySession(record);
    if (isAutoDemoSession) {
      triggerToast("自动演示已单独归档（不计入个人实测成绩与成长曲线）");
    } else if (hasValidAnswer) {
      triggerToast(
        `本场${sessionSource === "real_voice" ? "真实语音" : "纯文字"}演练已归档（${overall} 分 · ${scoredDimensions.join("/")}）`
      );
    } else {
      triggerToast("本场未检测到有效作答，已标记为「数据不足」且不计入实测评分");
    }
    router.push("/replay");
  };

  const isWorkshopPpt = activeWork?.id === "work-live-ppt";
  const originalPdfSrc =
    activeWork?.originalObjectUrl || activeWork?.pdfDataUrl;
  const safeDefIdx = Math.min(defenseSlideIdx, Math.max(0, totalDefenseSlides - 1));
  const currentDefSlide = isWorkshopPpt
    ? pptDeck.slides[safeDefIdx]
    : activeWork?.slides?.[safeDefIdx];
  const currentSlideBudget = currentDefSlide?.budgetSeconds ?? 50;
  const currentSlideSpent = slideSpentMap[safeDefIdx] ?? 0;
  const isSlideOvertime = currentSlideSpent > currentSlideBudget;

  const remainingTotalSec = presetDurationSec - elapsedSec;
  const isTotalOvertime = remainingTotalSec < 0;
  const progressPct = Math.min(
    100,
    Math.round((elapsedSec / Math.max(1, presetDurationSec)) * 100)
  );

  const activeVoiceMeta =
    [...NEURAL_VOICES, ...EN_NEURAL_VOICES].find((v) => v.id === selectedVoice) ??
    (workflowTrack === "abroad" ? EN_NEURAL_VOICES[0] : NEURAL_VOICES[0]);
  const activeStyleMeta =
    trackStageProfile.styleOptions.find((s) => s.id === interviewerStyle) ??
    trackStageProfile.styleOptions[1];
  const roleTitle = trackStageProfile.examinerRoleTitle;

  return (
    <div className="mx-auto max-w-[1640px] px-4 py-5 sm:px-6">
      <AnimatePresence mode="wait">
        {stagePhase === "setup" ? (
          <PreStageCockpit
            works={works}
            activeWork={activeWork}
            onSelectWork={setSelectedWorkId}
            stageMode={stageMode}
            pptDeck={pptDeck}
            resumeTargetRole={resume.targetRole}
            activeTargetCompany={activeTargetJob?.company}
            activeTargetTitle={activeTargetJob?.title}
            jdMatchScore={jdLocalMatch.matchScore}
            selectedPresetId={selectedPresetId}
            onSelectPreset={handleSelectPreset}
            interviewerStyle={interviewerStyle}
            onSelectStyle={setInterviewerStyle}
            styleOptions={trackStageProfile.styleOptions}
            trackProfile={trackStageProfile}
            rolePackLabel={
              workflowTrack === "career" ? careerRoleMatch.label : undefined
            }
            ttsEnabled={ttsEnabled}
            onToggleTts={() => setTtsEnabled((v) => !v)}
            selectedVoice={
              workflowTrack === "abroad" && !selectedVoice.startsWith("en-")
                ? "en-female"
                : selectedVoice
            }
            neuralVoices={
              workflowTrack === "abroad" ? EN_NEURAL_VOICES : NEURAL_VOICES
            }
            onSelectVoiceAndPreview={(voiceId, label) => {
              setSelectedVoice(voiceId);
              const previewMsg = voiceId.startsWith("en-")
                ? `Hello, I am ${label.split("·")[0].trim()}. Let's begin your graduate admission interview.`
                : `你好，我是${label.split("·")[0].trim()}，接下来我将围绕你的作品进行深度提问。`;
              void speakText(previewMsg, voiceId);
            }}
            isSpeaking={isSpeaking}
            questions={questions}
            hasCustomQuestions={Boolean(customLiveQuestions)}
            isGeneratingDeepPack={isGeneratingDeepPack}
            onGenerateDeepPack={() => void handleGenerateDeepQuestionPack()}
            uploadingFile={uploadingFile}
            onUploadFiles={(files) => void handleUploadDirectInGreenRoom(files)}
            onEnterLiveStage={handleEnterLiveStage}
          />
        ) : (
          /* ================================================================
             PHASE 2: FULL-SPECTRUM BROADCAST DUAL-SCREEN COCKPIT (一屏双栏演练舱)
             ================================================================ */
          <motion.div
            key="live"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.25 }}
            className="space-y-4"
          >
            {/* TTS Fallback Notice when Online Neural TTS fails */}
            {ttsFallbackNote && (
              <div className="rounded-xl bg-amber-500/12 border border-amber-400/30 px-3.5 py-2 text-xs text-amber-200 flex items-center justify-between gap-2">
                <span>{ttsFallbackNote}</span>
                <button
                  type="button"
                  onClick={() => setTtsFallbackNote(null)}
                  className="text-[11px] underline cursor-pointer shrink-0"
                >
                  知道了
                </button>
              </div>
            )}

            {/* Broadcast Top Director Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#131118]/92 border border-white/[0.09] px-4 py-2.5">
              {/* Left: Back + Work + Global Countdown */}
              <div className="flex flex-wrap items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => {
                    stopSpeech();
                    handleStopPractice();
                    setStagePhase("setup");
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 px-3 py-1.5 text-xs font-medium text-white transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>返回导播台</span>
                </button>

                <span className="text-sm font-semibold text-white truncate max-w-[200px] sm:max-w-[280px]">
                  {workflowTrack === "kaogong"
                    ? "公务员结构化面试题本"
                    : activeWork?.title}
                </span>

                {/* Total Stage Countdown Indicator */}
                <div className="hidden md:flex items-center gap-2 rounded-full bg-black/40 border border-white/[0.08] px-3 py-1">
                  <Timer
                    className={`w-3.5 h-3.5 ${
                      isTotalOvertime ? "text-[#f0b4a8]" : "text-[#e8d5ce]"
                    }`}
                  />
                  <span
                    className={`font-mono text-xs tabular-nums font-semibold ${
                      isTotalOvertime ? "text-[#f0b4a8]" : "text-white"
                    }`}
                  >
                    {isTotalOvertime
                      ? `+${formatSec(Math.abs(remainingTotalSec))}`
                      : formatSec(remainingTotalSec)}
                  </span>
                  <div className="h-1.5 w-16 rounded-full bg-white/10 overflow-hidden">
                    <div
                      style={{ width: `${progressPct}%` }}
                      className={`h-full transition-all ${
                        isTotalOvertime ? "bg-[#d4969e]" : "bg-[#e8d5ce]"
                      }`}
                    />
                  </div>
                </div>
              </div>

              {/* Center: Track-Adaptive Main Stage View Switcher + Practice/Exam Toggle */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center rounded-full bg-white/[0.04] border border-white/[0.08] p-1 text-xs">
                  {trackStageProfile.viewTabs.map(({ id, label }) => {
                    const Icon =
                      id === "ppt"
                        ? Presentation
                        : id === "resume"
                        ? FileText
                        : Video;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setMainStageView(id)}
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-medium transition-all cursor-pointer ${
                          mainStageView === id
                            ? "bg-white text-black font-semibold"
                            : "text-fg-secondary hover:text-white"
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        <span>{label}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="inline-flex items-center rounded-full bg-white/[0.04] border border-white/[0.08] p-0.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setPracticeMode("practice")}
                    className={`rounded-full px-2.5 py-1 transition-all cursor-pointer ${
                      practiceMode === "practice"
                        ? "bg-[#e8d5ce] text-black font-semibold"
                        : "text-fg-secondary hover:text-white"
                    }`}
                  >
                    练习模式
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPracticeMode("exam");
                      setCoachHintsVisible(false);
                    }}
                    className={`rounded-full px-2.5 py-1 transition-all cursor-pointer ${
                      practiceMode === "exam"
                        ? "bg-rose-400 text-black font-semibold"
                        : "text-fg-secondary hover:text-white"
                    }`}
                  >
                    模拟考试
                  </button>
                </div>
              </div>

              {/* Right: Voice + Finish & Replay */}
              <div className="flex items-center gap-2">
                <select
                  value={selectedVoice}
                  onChange={(e) =>
                    setSelectedVoice(e.target.value as NeuralVoiceId)
                  }
                  aria-label="切换考官声线"
                  className="hidden sm:block rounded-full bg-white/[0.06] border border-white/12 px-3 py-1.5 text-xs text-[#e8d5ce] outline-none cursor-pointer"
                >
                  {(workflowTrack === "abroad"
                    ? EN_NEURAL_VOICES
                    : NEURAL_VOICES
                  ).map((v) => (
                    <option key={v.id} value={v.id} className="bg-[#0d1322] text-white">
                      {v.label}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() => setTtsEnabled((v) => !v)}
                  title={ttsEnabled ? "静音考官" : "开启考官语音"}
                  className="grid h-8 w-8 place-items-center rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-[#e8d5ce] cursor-pointer"
                >
                  {ttsEnabled ? (
                    <Volume2 className="w-4 h-4" />
                  ) : (
                    <VolumeX className="w-4 h-4 text-fg-muted" />
                  )}
                </button>

                <Button
                  size="sm"
                  variant="default"
                  onClick={handleFinishAndReplay}
                >
                  <Flag className="w-3.5 h-3.5" />
                  <span>结束并复盘</span>
                </Button>
              </div>
            </div>

            {/* 12-Col Dual-Screen Broadcast Grid */}
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
              {/* LEFT 7 COLS: Multi-Mode Main Stage */}
              <div className="xl:col-span-7 space-y-3.5">
                {mainStageView === "dual" && (
                  <>
                    {/* Live AI Examiner Presence Link */}
                    <ExaminerPresenceCard
                      voiceLabel={activeVoiceMeta.label}
                      voiceGender={activeVoiceMeta.gender}
                      roleTitle={roleTitle}
                      styleLabel={activeStyleMeta.desc}
                      isSpeaking={isSpeaking}
                      isThinking={isEvaluatingFollowUp}
                      isListening={isPracticing}
                      userAudioLevel={audioLevel}
                      onReplayVoice={() => {
                        const latest = [...dialogueTurns]
                          .reverse()
                          .find((t) => t.role === "examiner");
                        if (latest) void speakText(latest.text);
                      }}
                    />

                    {/* Main Candidate Camera HUD */}
                    <VideoHudStage
                      stageMode="interview"
                      compact
                      initialCameraOn={carryCameraToLive}
                      eyeContact={eyeContact}
                      gazeOffsetDeg={gazeOffsetDeg}
                      audioLevel={audioLevel}
                      elapsedSec={elapsedSec}
                      isSimulatingStall={stallCountdown !== null}
                      isPracticing={isPracticing}
                      isAutoDemo={isAutoDemo}
                      liveTranscript={liveTranscript}
                      onStartVoicePractice={handleStartVoicePractice}
                      onStartAutoDemo={handleStartAutoDemo}
                      onStopPractice={handleStopPractice}
                      onRealVisionUpdate={handleRealVisionUpdate}
                    />

                    {stageMode === "script" && activeWork && (
                      <Card className="rounded-2xl bg-[#131118]/90 border border-white/[0.08] p-4 space-y-2">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-[#e8d5ce]">
                            提词稿 · 《{activeWork.title}》
                          </span>
                          <button
                            type="button"
                            onClick={() => setTeleprompterVisible((v) => !v)}
                            className="inline-flex items-center gap-1 text-fg-secondary hover:text-white cursor-pointer"
                          >
                            {teleprompterVisible ? (
                              <EyeOff className="w-3.5 h-3.5" />
                            ) : (
                              <Eye className="w-3.5 h-3.5" />
                            )}
                            <span>
                              {teleprompterVisible ? "切换脱稿盲背" : "展开提词"}
                            </span>
                          </button>
                        </div>
                        {teleprompterVisible && (
                          <p className="text-xs leading-6 text-white/85 whitespace-pre-line max-h-28 overflow-y-auto pr-1">
                            {activeWork.extractedText}
                          </p>
                        )}
                      </Card>
                    )}
                  </>
                )}

                {mainStageView === "ppt" && (
                  <Card className="rounded-3xl bg-[#131118]/92 border border-white/[0.09] p-4 space-y-3.5">
                    {/* Slide Pacing & Navigation Strip */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        {!originalPdfSrc && (
                          <span className="rounded-full bg-white/[0.08] px-2.5 py-1 font-mono text-[11px] font-semibold text-white">
                            SLIDE {String(safeDefIdx + 1).padStart(2, "0")} /{" "}
                            {String(totalDefenseSlides).padStart(2, "0")}
                          </span>
                        )}
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[11px] font-semibold ${
                            isSlideOvertime
                              ? "bg-[#d4969e]/22 text-[#ffd9de]"
                              : "bg-white/[0.06] text-[#e8d5ce]"
                          }`}
                        >
                          <Timer className="w-3.5 h-3.5" />
                          <span>
                            {originalPdfSrc
                              ? `已演讲 ${formatSec(elapsedSec)}`
                              : `本页 ${currentSlideSpent}s / 预算 ${currentSlideBudget}s${
                                  isSlideOvertime ? "（超时）" : ""
                                }`}
                          </span>
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setShowPipCamera((v) => !v)}
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] border cursor-pointer transition-colors ${
                            showPipCamera
                              ? "bg-[#e8d5ce]/15 border-[#e8d5ce]/35 text-[#e8d5ce]"
                              : "bg-white/[0.04] border-white/10 text-fg-secondary"
                          }`}
                        >
                          <PictureInPicture2 className="w-3.5 h-3.5" />
                          <span>{showPipCamera ? "画中画开" : "画中画关"}</span>
                        </button>

                        {!originalPdfSrc && (
                          <>
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={safeDefIdx === 0}
                              onClick={() =>
                                setDefenseSlideIdx((i) => Math.max(0, i - 1))
                              }
                            >
                              <ChevronLeft className="w-4 h-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={safeDefIdx === totalDefenseSlides - 1}
                              onClick={() =>
                                setDefenseSlideIdx((i) =>
                                  Math.min(totalDefenseSlides - 1, i + 1)
                                )
                              }
                            >
                              <ChevronRight className="w-4 h-4" />
                            </Button>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Cinema 16:9 PPT / PDF Screen + Floating PiP Camera */}
                    <div className="relative">
                      {isWorkshopPpt && pptDeck.slides[safeDefIdx] ? (
                        <PptSlideCanvas
                          slide={pptDeck.slides[safeDefIdx]}
                          themeId={pptDeck.theme}
                          pageIndex={safeDefIdx}
                          totalPages={pptDeck.slides.length}
                        />
                      ) : originalPdfSrc ? (
                        <div className="aspect-[16/10] w-full overflow-hidden rounded-2xl border border-white/12 bg-black">
                          <iframe
                            src={`${originalPdfSrc}#toolbar=1&view=FitH`}
                            title={activeWork?.title || "原版 PDF 课件"}
                            className="h-full w-full"
                          />
                        </div>
                      ) : currentDefSlide &&
                        "imageUrl" in currentDefSlide &&
                        currentDefSlide.imageUrl ? (
                        <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-white/12 bg-black">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={currentDefSlide.imageUrl}
                            alt={currentDefSlide.title}
                            className="h-full w-full object-contain"
                          />
                        </div>
                      ) : (
                        <PptSlideCanvas
                          slide={{
                            id: `stage-slide-${safeDefIdx}`,
                            layout:
                              safeDefIdx === 0
                                ? "cover"
                                : safeDefIdx === 1
                                ? "toc-roadmap"
                                : "split-arch",
                            eyebrow: `${activeWork?.title || "答辩演练"} · P${
                              safeDefIdx + 1
                            }`,
                            title:
                              currentDefSlide?.title ||
                              activeWork?.title ||
                              "答辩演示页",
                            subtitle: `键盘 ← / → 快速翻页控时`,
                            bullets:
                              (currentDefSlide?.bullets?.length ?? 0) > 0
                                ? currentDefSlide!.bullets.slice(0, 4)
                                : ["结合本页核心内容流畅阐述，右侧随时可接收评委追问"],
                            metrics: [
                              { value: `P${safeDefIdx + 1}`, label: "当前页" },
                              {
                                value: `${currentSlideBudget}s`,
                                label: "预算时长",
                              },
                            ],
                            budgetSeconds: currentSlideBudget,
                          }}
                          themeId={pptDeck.theme}
                          pageIndex={safeDefIdx}
                          totalPages={totalDefenseSlides}
                        />
                      )}

                      {/* Floating Bottom-Right Picture-in-Picture Camera */}
                      {showPipCamera && (
                        <div className="hidden sm:block absolute right-3 bottom-3 z-20 w-44">
                          <VideoHudStage
                            stageMode="interview"
                            pipMode
                            eyeContact={eyeContact}
                            gazeOffsetDeg={gazeOffsetDeg}
                            audioLevel={audioLevel}
                            elapsedSec={elapsedSec}
                            isSimulatingStall={stallCountdown !== null}
                            isPracticing={isPracticing}
                            isAutoDemo={isAutoDemo}
                            liveTranscript={liveTranscript}
                            onStartVoicePractice={handleStartVoicePractice}
                            onStartAutoDemo={handleStartAutoDemo}
                            onStopPractice={handleStopPractice}
                          />
                        </div>
                      )}
                    </div>

                    {/* Per-Slide Speaker Notes Teleprompter */}
                    <div className="rounded-2xl bg-black/35 border border-white/[0.07] px-4 py-3 space-y-1.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-semibold text-[#e8d5ce]">
                          本页演讲提词带（支持键盘 ← / → 翻页）
                        </span>
                        <button
                          type="button"
                          onClick={() => setTeleprompterVisible((v) => !v)}
                          className="inline-flex items-center gap-1 text-fg-secondary hover:text-white cursor-pointer"
                        >
                          {teleprompterVisible ? (
                            <EyeOff className="w-3 h-3" />
                          ) : (
                            <Eye className="w-3 h-3" />
                          )}
                          <span>
                            {teleprompterVisible ? "脱稿盲背" : "显示提词"}
                          </span>
                        </button>
                      </div>
                      {teleprompterVisible ? (
                        <p className="text-xs leading-relaxed text-white/85 line-clamp-2">
                          {currentDefSlide?.bullets?.length
                            ? currentDefSlide.bullets.join("；")
                            : "围绕当前页面核心结论与量化依据清晰表达，注意在预算时间内切入下一页。"}
                        </p>
                      ) : (
                        <p className="text-xs text-fg-muted italic">
                          已切换脱稿盲背模式，请目视镜头自信阐述本页重点。
                        </p>
                      )}
                    </div>
                  </Card>
                )}

                {mainStageView === "resume" && (
                  <Card className="relative rounded-3xl bg-[#131118]/92 border border-white/[0.09] p-4 space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-white">
                        {workflowTrack === "kaogong"
                          ? `结构化面试审题板 · 第 ${currentQIdx + 1} / ${questions.length} 题`
                          : workflowTrack === "abroad"
                          ? `English Academic CV · ${resume.name}`
                          : workflowTrack === "baoyan" || workflowTrack === "kaoyan"
                          ? `复试学术简历同屏对照 · ${resume.name}`
                          : `高清简历同屏对照 · ${resume.name}（${resume.targetRole}）`}
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowPipCamera((v) => !v)}
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] border cursor-pointer ${
                          showPipCamera
                            ? "bg-[#e8d5ce]/15 border-[#e8d5ce]/35 text-[#e8d5ce]"
                            : "bg-white/[0.04] border-white/10 text-fg-secondary"
                        }`}
                      >
                        <PictureInPicture2 className="w-3.5 h-3.5" />
                        <span>{showPipCamera ? "画中画开" : "画中画关"}</span>
                      </button>
                    </div>

                    {workflowTrack === "kaogong" ? (
                      <div className="relative min-h-[420px] rounded-2xl border border-white/10 bg-[#0c0a10] p-6 space-y-5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-full bg-[#e8d5ce]/15 border border-[#e8d5ce]/35 px-3 py-1 text-xs font-semibold text-[#f3e4de]">
                              {currentQuestion?.tag || "结构化模拟题"}
                            </span>
                            <span className="font-mono text-[11px] text-fg-muted">
                              题号 {currentQuestion?.id} · 原创模拟题
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs text-fg-muted">
                              套卷进度 {currentQIdx + 1} / {questions.length}（审题 → 作答 → 换题）
                            </span>
                            {questions.length > 1 && (
                              <Button
                                size="sm"
                                variant="outline"
                                className="rounded-full text-[11px] h-7 px-3"
                                disabled={currentQIdx >= questions.length - 1}
                                onClick={() =>
                                  handleSelectQuestionIndex(currentQIdx + 1)
                                }
                              >
                                下一题 ({Math.min(questions.length, currentQIdx + 2)}/{questions.length})
                              </Button>
                            )}
                          </div>
                        </div>

                        <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-5">
                          <div className="text-[11px] uppercase tracking-wider text-fg-muted mb-2">
                            当前模拟题干（与开场播报、复盘归档保持同一题目 ID）
                          </div>
                          <p className="text-base sm:text-lg font-semibold leading-relaxed text-white">
                            {currentQuestion?.question}
                          </p>
                        </div>

                        {currentQuestion?.coachKeywords &&
                          currentQuestion.coachKeywords.length > 0 && (
                            <div className="space-y-2.5">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-semibold text-[#e8d5ce]">
                                  参考破题思路（非官方评分标准）
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setCoachHintsVisible((v) => !v)
                                  }
                                  className="text-[11px] text-[#e8d5ce] hover:text-white underline cursor-pointer"
                                >
                                  {coachHintsVisible ? "收起参考提示" : "按需展开参考提示"}
                                </button>
                              </div>
                              {practiceMode === "exam" && !coachHintsVisible ? (
                                <div className="rounded-xl bg-rose-500/10 border border-rose-400/25 px-4 py-3 text-xs text-rose-200">
                                  模拟考试中，请先独立作答。
                                </div>
                              ) : coachHintsVisible ? (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                  {currentQuestion.coachKeywords.map((kw, i) => (
                                    <div
                                      key={i}
                                      className="rounded-xl bg-white/[0.03] border border-white/[0.08] p-3"
                                    >
                                      <div className="text-xs font-semibold text-white">
                                        {kw.keyword}
                                      </div>
                                      {kw.detail && (
                                        <div className="mt-1 text-[11px] text-fg-secondary leading-relaxed">
                                          {kw.detail}
                                        </div>
                                      )}
                                    </div>
                                  ))}
                                </div>
                              ) : (
                                <div className="rounded-xl bg-white/[0.025] border border-white/[0.08] px-4 py-3 text-xs text-fg-muted">
                                  需要帮助时可展开参考提示。
                                </div>
                              )}
                            </div>
                          )}

                        {showPipCamera && (
                          <div className="hidden sm:block absolute right-4 bottom-4 w-44 z-20">
                            <VideoHudStage
                              stageMode="interview"
                              pipMode
                              eyeContact={eyeContact}
                              gazeOffsetDeg={gazeOffsetDeg}
                              audioLevel={audioLevel}
                              elapsedSec={elapsedSec}
                              isSimulatingStall={stallCountdown !== null}
                              isPracticing={isPracticing}
                              isAutoDemo={isAutoDemo}
                              liveTranscript={liveTranscript}
                              onStartVoicePractice={handleStartVoicePractice}
                              onStartAutoDemo={handleStartAutoDemo}
                              onStopPractice={handleStopPractice}
                            />
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="relative max-h-[540px] overflow-y-auto rounded-2xl border border-white/10 bg-zinc-900/70 p-3">
                        <div className="mx-auto max-w-[740px] rounded-lg overflow-hidden shadow-2xl">
                          <RenderedResumeSheet
                            profile={workflowTrack === "career" ? resume : { ...resume, targetRole: "" }}
                            templateId={activeTemplateId}
                            resumeMode={
                              workflowTrack === "abroad"
                                ? "abroad-cv"
                                : workflowTrack === "baoyan" ||
                                  workflowTrack === "kaoyan"
                                ? "academic"
                                : "career"
                            }
                            compact
                          />
                        </div>

                        {showPipCamera && (
                          <div className="hidden sm:block sticky bottom-2 float-right w-44 z-20 -mt-28">
                            <VideoHudStage
                              stageMode="interview"
                              pipMode
                              eyeContact={eyeContact}
                              gazeOffsetDeg={gazeOffsetDeg}
                              audioLevel={audioLevel}
                              elapsedSec={elapsedSec}
                              isSimulatingStall={stallCountdown !== null}
                              isPracticing={isPracticing}
                              isAutoDemo={isAutoDemo}
                              liveTranscript={liveTranscript}
                              onStartVoicePractice={handleStartVoicePractice}
                              onStartAutoDemo={handleStartAutoDemo}
                              onStopPractice={handleStopPractice}
                            />
                          </div>
                        )}
                      </div>
                    )}
                  </Card>
                )}

                {/* Unified Compact Bottom Broadcast Control Strip */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#131118]/90 border border-white/[0.08] px-4 py-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <VoicePill
                      isRecording={isPracticing}
                      audioLevel={audioLevel}
                      elapsedLabel={formatSec(elapsedSec)}
                      onToggle={
                        isPracticing
                          ? handleStopPractice
                          : handleStartVoicePractice
                      }
                      idleLabel="开启麦克风作答"
                      activeLabel="暂停收音"
                    />
                    {!isPracticing && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={handleStartAutoDemo}
                      >
                        自动演示
                      </Button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setCoachHintsVisible(false);
                        setStallCountdown(4);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.04] hover:bg-white/[0.1] border border-white/10 px-3 py-1.5 text-xs text-fg-secondary hover:text-white transition-colors cursor-pointer"
                    >
                      <Zap className="w-3.5 h-3.5 text-[#e8d5ce]" />
                      <span>模拟卡顿救场</span>
                    </button>
                  </div>

                  <span className="text-[11px] text-fg-muted font-mono">
                    {isPracticing
                      ? `REC LIVE · ${formatSec(elapsedSec)}`
                      : "准备就绪 · 随时开口或右侧提交"}
                  </span>
                </div>
              </div>

              {/* RIGHT 5 COLS: Real-Time Multi-Turn AI Dialogue & Telemetry Command Bar */}
              <div className="xl:col-span-5">
                <LiveDialogueDock
                  questions={questions}
                  currentQIdx={safeQIdx}
                  onSelectQuestionIndex={handleSelectQuestionIndex}
                  dialogueTurns={dialogueTurns}
                  liveTranscript={liveTranscript}
                  onChangeTranscript={setLiveTranscript}
                  onSubmitTurnForFollowUp={() => void handleSubmitTurnForFollowUp()}
                  isEvaluatingFollowUp={isEvaluatingFollowUp}
                  onSpeakText={(txt) => void speakText(txt)}
                  onGenerateDeepPack={() => void handleGenerateDeepQuestionPack()}
                  isGeneratingDeepPack={isGeneratingDeepPack}
                  eyeContact={eyeContact}
                  wpm={wpm}
                  fillerCount={fillerCount}
                  starScore={localAnswerAnalysis.starScore}
                  hasContext={localAnswerAnalysis.hasContext}
                  hasAction={localAnswerAnalysis.hasAction}
                  hasResult={localAnswerAnalysis.hasResult}
                  stallCountdown={stallCountdown}
                  coachHintsVisible={coachHintsVisible}
                  onToggleCoachHints={() => setCoachHintsVisible((v) => !v)}
                />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
