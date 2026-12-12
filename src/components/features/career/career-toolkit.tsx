"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Kanban,
  Mail,
  BookOpenCheck,
  Plus,
  ArrowRight,
  Trash2,
  Copy,
  Check,
  Sparkles,
  RotateCw,
  CheckCircle2,
  Building2,
  PartyPopper,
  Radio,
  Cpu,
  Loader2,
  Radar,
  RefreshCw,
  Target,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { fireOfferConfetti } from "@/components/ui/confetti-burst";
import { JobRadarHub } from "@/components/features/career/job-radar-hub";
import TiltedCard from "@/components/ui/react-bits/TiltedCard";
import { useFlowStage } from "@/lib/flowstage-store";
import { createCareerCaseFromResumeAndJd } from "@/lib/practice-case/demo-cases";
import { saveUserPracticeCase } from "@/lib/practice-case/storage";
import {
  matchPresetFlashcards,
  type FlashcardItem,
} from "@/data/career-flashcards-bank";

type ToolkitTab = "radar" | "kanban" | "letter" | "flashcards";
type StageKey = "applied" | "test" | "interview" | "offer";
type LetterType = "taoci" | "cover" | "thanks";

interface JobApplication {
  id: string;
  company: string;
  role: string;
  city: string;
  salary: string;
  stage: StageKey;
  updatedAt: string;
  note: string;
}

const STAGE_META: { id: StageKey; label: string; accent: string }[] = [
  { id: "applied", label: "已投递 / 网申", accent: "bg-white/60" },
  { id: "test", label: "笔试 / 测评", accent: "bg-[#dfc2a8]" },
  { id: "interview", label: "面试进行中", accent: "bg-[#e8d5ce]" },
  { id: "offer", label: "已获 Offer", accent: "bg-white" },
];

const STAGE_ORDER: StageKey[] = ["applied", "test", "interview", "offer"];

const INITIAL_JOBS: JobApplication[] = [];

const JOBS_STORAGE_KEY = "flowstage-career-jobs-v2";
const MASTERED_STORAGE_KEY = "flowstage-flashcards-mastered-v2";
const AI_FLASHCARDS_STORAGE_KEY = "flowstage-ai-flashcards-cache-v1";

function cleanInlineText(raw?: string): string {
  return (raw || "").replace(/\s+/g, " ").trim();
}

function sanitizeProjectTitle(raw?: string, fallbackRole?: string): string {
  const cleaned = cleanInlineText(raw);
  if (!cleaned || /可点击修改|导入的核心项目经历/.test(cleaned)) {
    return `${fallbackRole || "核心技术"}实战项目`;
  }
  return cleaned;
}

function extractFocusFromJobAndResume(
  roleTitle: string,
  jdText: string,
  skills: string[]
): string {
  const techHits = jdText.match(
    /(Java|Spring\s?Boot|Spring\s?Cloud|MySQL|Redis|Kafka|Go|Python|React|Vue|TypeScript|Next\.js|Node\.js|PyTorch|LLM|RAG|Agent|大模型|微服务|高并发|分布式|数据结构|算法|产品设计|数据分析|测试开发)/gi
  );
  if (techHits && techHits.length > 0) {
    const uniq = Array.from(new Set(techHits.map((t) => t.trim()))).slice(0, 4);
    return uniq.join("、");
  }
  const cleanSkills = skills
    .map((s) => cleanInlineText(s).slice(0, 18))
    .filter(Boolean)
    .slice(0, 2);
  if (cleanSkills.length > 0) {
    return `${roleTitle}核心研发与${cleanSkills[0]}`;
  }
  return `${roleTitle}核心业务与工程实践`;
}

export function CareerToolkit() {
  const router = useRouter();
  const {
    accountScope,
    resume,
    activeTargetJob,
    jdText,
    aiConfig,
    hasAiAccess,
    serverAiModel,
    setAiConfigOpen,
    triggerToast,
  } = useFlowStage();

  const handleLaunchCareerEvidenceInterview = () => {
    const pCase = createCareerCaseFromResumeAndJd({
      owner: accountScope,
      resume,
      jdText,
      targetJobTitle: activeTargetJob?.title,
      company: activeTargetJob?.company,
    });
    saveUserPracticeCase(accountScope, pCase);
    triggerToast("已载入当前简历经历与岗位要求（JD），进入求职证据面试");
    router.push("/defense-lab?scenario=interview");
  };

  const [aiLetterOverride, setAiLetterOverride] = useState<string | null>(null);
  const [generatingLetter, setGeneratingLetter] = useState(false);
  const [activeTab, setActiveTab] = useState<ToolkitTab>("radar");

  // Kanban State
  const [jobs, setJobs] = useState<JobApplication[]>(INITIAL_JOBS);
  const [showAddJob, setShowAddJob] = useState(false);
  const [newCompany, setNewCompany] = useState("");
  const [newRole, setNewRole] = useState("");
  const [newCity, setNewCity] = useState("杭州");
  const [newSalary, setNewSalary] = useState("350/天");
  const [newNote, setNewNote] = useState("");

  const effectiveRole =
    activeTargetJob?.title?.trim() || resume.targetRole?.trim() || "目标研发岗位";
  const effectiveCompany =
    activeTargetJob?.company?.trim() || "目标企业";
  const activeJobKey = `${effectiveCompany}::${effectiveRole}`;

  const computedFocus = useMemo(
    () => extractFocusFromJobAndResume(effectiveRole, jdText, resume.skills),
    [effectiveRole, jdText, resume.skills]
  );

  // Letter Generator State (auto-grounded in activeTargetJob & real resume)
  const [letterType, setLetterType] = useState<LetterType>(
    activeTargetJob ? "cover" : "cover"
  );
  const [targetName, setTargetName] = useState<string>("");
  const [targetOrg, setTargetOrg] = useState<string>("");
  const [targetFocus, setTargetFocus] = useState<string>("");
  const [copiedLetter, setCopiedLetter] = useState(false);

  const syncLetterFieldsFromContext = (mode: LetterType) => {
    setAiLetterOverride(null);
    if (mode === "taoci") {
      setTargetName("尊敬的意向导师（可修改姓氏）");
      setTargetOrg(
        resume.education.major
          ? `意向院校 · ${cleanInlineText(resume.education.major)}相关课题组`
          : "意向院校计算机 / 人工智能课题组"
      );
      setTargetFocus(computedFocus);
      return;
    }
    setTargetOrg(
      activeTargetJob
        ? activeTargetJob.company
        : "目标企业 / 业务研发团队（可在岗位雷达锁定）"
    );
    setTargetName(
      mode === "thanks"
        ? `${effectiveRole} 面试官`
        : `${effectiveRole} 招聘负责人 / 面试官`
    );
    setTargetFocus(computedFocus);
  };

  // Automatically sync letter fields whenever target job or letter type changes
  useEffect(() => {
    syncLetterFieldsFromContext(letterType);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeJobKey, letterType, computedFocus]);

  // Flashcards State (preset auto-matched to job + optional AI-generated deck per job)
  const presetDeck = useMemo(
    () =>
      matchPresetFlashcards({
        roleTitle: effectiveRole,
        company: effectiveCompany,
        jdText,
        resumeTargetRole: resume.targetRole,
      }),
    [effectiveRole, effectiveCompany, jdText, resume.targetRole]
  );

  const [aiFlashcardsByJob, setAiFlashcardsByJob] = useState<
    Record<string, FlashcardItem[]>
  >({});
  const [useAiFlashcards, setUseAiFlashcards] = useState(true);
  const [generatingFlashcards, setGeneratingFlashcards] = useState(false);
  const [cardFilter, setCardFilter] = useState<string>("全部");
  const [flippedIds, setFlippedIds] = useState<string[]>([]);
  const [masteredIds, setMasteredIds] = useState<string[]>([]);

  const loadedToolkitScopeRef = useRef<string | null>(null);

  useEffect(() => {
    loadedToolkitScopeRef.current = null;
    const legacyOwner = window.localStorage.getItem("flowstage-legacy-owner-id-v1");
    const canLegacy =
      accountScope !== "demo" &&
      accountScope !== "guest" &&
      (!legacyOwner || legacyOwner === accountScope);
    const readKey = (suffix: string, legacyKey: string) => {
      const scoped = window.localStorage.getItem(`fs-u:${accountScope}:${suffix}`);
      if (scoped) return scoped;
      if (canLegacy) {
        const legacy = window.localStorage.getItem(legacyKey);
        if (legacy) {
          window.localStorage.setItem(`fs-u:${accountScope}:${suffix}`, legacy);
          return legacy;
        }
      }
      return null;
    };

    try {
      const savedJobs = readKey("careerJobs", JOBS_STORAGE_KEY);
      if (savedJobs) {
        const parsed = JSON.parse(savedJobs) as JobApplication[];
        setJobs(Array.isArray(parsed) && parsed.length > 0 ? parsed : INITIAL_JOBS);
      } else {
        setJobs(INITIAL_JOBS);
      }
      const savedMastered = readKey("careerMastered", MASTERED_STORAGE_KEY);
      if (savedMastered) {
        const parsed = JSON.parse(savedMastered) as string[];
        setMasteredIds(Array.isArray(parsed) ? parsed : []);
      } else {
        setMasteredIds([]);
      }
      const savedAiCards = readKey("careerAiCards", AI_FLASHCARDS_STORAGE_KEY);
      if (savedAiCards) {
        const parsed = JSON.parse(savedAiCards) as Record<
          string,
          FlashcardItem[]
        >;
        setAiFlashcardsByJob(parsed && typeof parsed === "object" ? parsed : {});
      } else {
        setAiFlashcardsByJob({});
      }
    } catch {
      // ignore
    }
    loadedToolkitScopeRef.current = accountScope;
  }, [accountScope]);

  useEffect(() => {
    if (loadedToolkitScopeRef.current !== accountScope) return;
    try {
      window.localStorage.setItem(
        `fs-u:${accountScope}:careerJobs`,
        JSON.stringify(jobs)
      );
      window.localStorage.setItem(
        `fs-u:${accountScope}:careerMastered`,
        JSON.stringify(masteredIds)
      );
      window.localStorage.setItem(
        `fs-u:${accountScope}:careerAiCards`,
        JSON.stringify(aiFlashcardsByJob)
      );
    } catch {
      // ignore
    }
  }, [jobs, masteredIds, aiFlashcardsByJob, accountScope]);

  // Reset filter when job changes
  useEffect(() => {
    setCardFilter("全部");
    setFlippedIds([]);
  }, [activeJobKey]);

  const currentJobAiCards = aiFlashcardsByJob[activeJobKey];
  const showingAiCards =
    useAiFlashcards && Array.isArray(currentJobAiCards) && currentJobAiCards.length > 0;
  const activeFlashcards = showingAiCards ? currentJobAiCards : presetDeck.cards;

  const availableTracks = useMemo(() => {
    const uniq = Array.from(new Set(activeFlashcards.map((c) => c.track)));
    return ["全部", ...uniq];
  }, [activeFlashcards]);

  const visibleCards = activeFlashcards.filter(
    (c) => cardFilter === "全部" || c.track === cardFilter
  );

  const masteredInCurrentDeck = activeFlashcards.filter((c) =>
    masteredIds.includes(c.id)
  ).length;

  const handleGenerateAiFlashcards = async () => {
    if (!hasAiAccess) {
      setAiConfigOpen(true);
      triggerToast("请先配置 API Key，即可由大模型结合当前岗位 JD 定制 6 张专属八股翻牌");
      return;
    }
    setGeneratingFlashcards(true);
    try {
      const cleanProjects = resume.projects
        .map(
          (p) =>
            `${sanitizeProjectTitle(p.name, effectiveRole)}（${cleanInlineText(
              p.role
            )}）：${p.highlights.map(cleanInlineText).join("；")}`
        )
        .join(" | ");
      const resumeSummary = `姓名：${cleanInlineText(resume.name)}，意向：${effectiveRole}，技能：${resume.skills
        .map(cleanInlineText)
        .join("、")}，项目：${cleanProjects}`;

      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          task: "career_flashcards_generate",
          apiKey: aiConfig.apiKey,
          baseUrl: aiConfig.baseUrl,
          model: aiConfig.model,
          allowServerFallback: true,
          company: effectiveCompany,
          targetRole: effectiveRole,
          jdText,
          resumeSummary,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "生成专属八股翻牌失败");

      const rawCards = Array.isArray(data.cards) ? data.cards : [];
      if (rawCards.length === 0) throw new Error("大模型未返回有效卡片，请重试");

      const mapped: FlashcardItem[] = rawCards.slice(0, 6).map(
        (
          item: {
            id?: string;
            track?: string;
            question?: string;
            keyPoints?: string[];
            trapTip?: string;
          },
          i: number
        ) => ({
          id: `ai-fc-${Date.now()}-${i}`,
          track: item.track?.trim() || "核心高频",
          question: item.question?.trim() || `请结合「${effectiveRole}」谈谈核心架构设计要点？`,
          keyPoints:
            Array.isArray(item.keyPoints) && item.keyPoints.length > 0
              ? item.keyPoints.slice(0, 3).map((k) => String(k).trim())
              : ["明确底层原理与场景约束", "说明方案权衡与性能指标", "补充线上异常兜底策略"],
          trapTip:
            item.trapTip?.trim() || "建议结合简历中的真实项目量化数据佐证，避免空背概念。",
          isAiGenerated: true,
        })
      );

      setAiFlashcardsByJob((prev) => ({ ...prev, [activeJobKey]: mapped }));
      setUseAiFlashcards(true);
      setCardFilter("全部");
      setFlippedIds([]);
      triggerToast(`大模型已围绕「${effectiveCompany} · ${effectiveRole}」生成 ${mapped.length} 张专属翻牌！`);
    } catch (err) {
      triggerToast(
        err instanceof Error ? err.message : "生成失败，已保持本岗预设高频题库"
      );
    } finally {
      setGeneratingFlashcards(false);
    }
  };

  const handleAddJob = () => {
    if (!newCompany.trim() || !newRole.trim()) {
      triggerToast("请填写目标企业与投递岗位");
      return;
    }
    const item: JobApplication = {
      id: `job-${Date.now()}`,
      company: newCompany.trim(),
      role: newRole.trim(),
      city: newCity.trim() || "全国",
      salary: newSalary.trim() || "面议",
      stage: "applied",
      updatedAt: "刚刚",
      note: newNote.trim() || "已投递简历，等待笔面试通知",
    };
    setJobs((prev) => [item, ...prev]);
    setNewCompany("");
    setNewRole("");
    setNewNote("");
    setShowAddJob(false);
    triggerToast(`已添加投递记录：${item.company}`);
  };

  const handleAdvanceStage = (id: string) => {
    let hitOffer = false;
    let companyName = "";
    setJobs((prev) =>
      prev.map((j) => {
        if (j.id !== id) return j;
        const idx = STAGE_ORDER.indexOf(j.stage);
        const nextStage = STAGE_ORDER[Math.min(STAGE_ORDER.length - 1, idx + 1)];
        if (nextStage === "offer" && j.stage !== "offer") {
          hitOffer = true;
          companyName = j.company;
        }
        return { ...j, stage: nextStage, updatedAt: "刚刚更新" };
      })
    );
    if (hitOffer) {
      fireOfferConfetti();
      triggerToast(`恭喜斩获「${companyName}」Offer！已点亮通关礼花`);
    }
  };

  const handleDeleteJob = (id: string) => {
    setJobs((prev) => prev.filter((j) => j.id !== id));
    triggerToast("已移除该条投递记录");
  };

  // Auto-composed letter strictly grounded in activeTargetJob + real cleaned resume
  const generatedLetter = useMemo(() => {
    const cleanName = cleanInlineText(resume.name) || "应聘者";
    const cleanSchool = cleanInlineText(resume.education.school) || "高校";
    const cleanDegree = cleanInlineText(resume.education.degree) || "本科";
    const cleanMajor = cleanInlineText(resume.education.major);
    const cleanGpa = cleanInlineText(resume.education.gpa);
    const cleanHonors = cleanInlineText(resume.education.honors);
    const cleanSkills = resume.skills
      .map(cleanInlineText)
      .filter(Boolean)
      .slice(0, 3)
      .join("；");

    const topProj = resume.projects[0];
    const topProjTitle = sanitizeProjectTitle(topProj?.name, effectiveRole);
    const topProjHighlight = cleanInlineText(topProj?.highlights?.[0]);
    const projLine = topProj
      ? `在「${topProjTitle}」中，我担任${cleanInlineText(topProj.role) || "核心成员"}，${
          topProjHighlight && !topProjHighlight.includes(cleanSchool)
            ? topProjHighlight
            : `围绕${targetFocus || effectiveRole}完成了核心模块开发与性能优化落地`
        }`
      : `在校园与个人实战项目中，围绕「${targetFocus || effectiveRole}」积累了扎实的工程落地与问题排查经验`;

    const eduLine = [cleanSchool, cleanMajor, cleanDegree]
      .filter(Boolean)
      .join(" ");

    if (letterType === "taoci") {
      return `主题：【2026 保研/夏令营申请】${cleanSchool} - ${cleanName}${
        cleanGpa ? ` - ${cleanGpa}` : ""
      } - 意向${targetFocus}

尊敬的${targetName}：

您好！我是${eduLine}学生${cleanName}${
        cleanGpa ? `（${cleanGpa}）` : ""
      }。近期深入了解了您在${targetOrg}关于「${targetFocus}」方向的研究成果，深受启发，希望能有机会申请加入您的课题组继续深造。

在校期间，我在保持扎实学业基础的同时注重科研与工程实践结合：
1. 核心实践经历：${projLine}。
2. 获奖与技术储备：${cleanHonors ? `曾获${cleanHonors}；` : ""}${
        cleanSkills ? `熟练掌握${cleanSkills}。` : "具备扎实的编程实现与工程协作能力。"
      }

附件已附上我的个人简历与成绩证明，诚挚期盼能获得您的指点与线上面试交流机会。祝您工作顺利、科研硕果累累！

此致
敬礼！

${cleanName}
联系电话：${cleanInlineText(resume.phone) || "见简历"}
联系邮箱：${cleanInlineText(resume.email) || "见简历"}`;
    }

    if (letterType === "cover") {
      const salaryTag = activeTargetJob?.salary
        ? `（${activeTargetJob.salary}）`
        : "";
      return `主题：【求职申请】${effectiveRole} - ${cleanName}（${cleanSchool}）

尊敬的${targetOrg} ${targetName}：

您好！看到贵团队正在招聘「${effectiveRole}」${salaryTag}，我对${targetOrg}在「${targetFocus}」方向的业务实践与技术沉淀非常向往，特此投递简历自荐。

对照该岗位的核心要求，我的背景与匹配亮点如下：
• 贴合岗位的项目落地：${projLine}。
• 核心技能储备：${cleanSkills || `扎实掌握 ${effectiveRole} 所需核心研发与工具链路`}。
• 综合素质与执行力：就读于${eduLine}${
        cleanHonors ? `，曾获${cleanHonors}` : ""
      }，具备良好的代码规范、快速学习能力以及稳定的到岗交付能力。

附件已附上我的个人简历，我已做好随时参加笔面试与尽快到岗的准备，期待有机会进一步向您汇报我的项目细节与思考。感谢您在百忙之中审阅！

此致
敬礼！

${cleanName}
电话：${cleanInlineText(resume.phone) || "见简历"} | 邮箱：${
        cleanInlineText(resume.email) || "见简历"
      }${cleanInlineText(resume.github) ? ` | 主页：${cleanInlineText(resume.github)}` : ""}`;
    }

    return `主题：感谢今日面试交流 - ${cleanName}（${effectiveRole}）

尊敬的${targetOrg} ${targetName}：

您好！非常感谢您今天抽出宝贵时间与我进行「${effectiveRole}」面试交流。

通过今天围绕「${targetFocus}」与真实业务场景的深入探讨，我对${targetOrg}的工程文化与团队挑战有了更立体的认识，也更加坚定了加入团队的意愿。面试后我复盘了您重点关注的技术细节，结合我在「${topProjTitle}」中的实践整理了进一步优化思路，随时欢迎后续交流。

再次感谢您的耐心指导，期待后续好消息！祝工作顺利！

${cleanName}
联系电话：${cleanInlineText(resume.phone) || "见简历"}`;
  }, [
    letterType,
    resume,
    activeTargetJob,
    effectiveRole,
    targetName,
    targetOrg,
    targetFocus,
  ]);

  const displayLetter = aiLetterOverride || generatedLetter;

  const handleAiGenerateLetter = async () => {
    if (!hasAiAccess) {
      setAiConfigOpen(true);
      triggerToast("请先配置您的 API Key，即可调用大模型结合岗位 JD 与简历深度撰写");
      return;
    }
    setGeneratingLetter(true);
    try {
      const cleanProjects = resume.projects
        .map(
          (p) =>
            `${sanitizeProjectTitle(p.name, effectiveRole)}（${cleanInlineText(
              p.role
            )}）：${p.highlights.map(cleanInlineText).join("；")}`
        )
        .join(" | ");
      const resumeSummary = `姓名：${cleanInlineText(
        resume.name
      )}，学校：${cleanInlineText(resume.education.school)} ${cleanInlineText(
        resume.education.degree
      )} ${cleanInlineText(resume.education.major)}，成绩：${cleanInlineText(
        resume.education.gpa
      )}，荣誉：${cleanInlineText(
        resume.education.honors
      )}，意向岗位：${effectiveRole}，核心项目：${cleanProjects}，技能：${resume.skills
        .map(cleanInlineText)
        .join("、")}`;

      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          task: "letter_generate",
          apiKey: aiConfig.apiKey,
          baseUrl: aiConfig.baseUrl,
          model: aiConfig.model,
          allowServerFallback: true,
          letterType,
          company: effectiveCompany,
          targetRole: effectiveRole,
          jdText,
          targetName,
          targetOrg,
          targetFocus,
          resumeSummary,
        }),
      });
      const data = await res.json();
      if (res.ok && data.letter) {
        setAiLetterOverride(data.letter);
        triggerToast(
          `大模型（${
            aiConfig.apiKey.trim()
              ? aiConfig.model
              : serverAiModel || "评委专线"
          }）已结合当前岗位与简历深度定制完成！`
        );
      } else {
        triggerToast(data.error || "大模型生成失败，已保留本地智能模板");
      }
    } catch {
      triggerToast("网络异常，已保留本地智能模板");
    } finally {
      setGeneratingLetter(false);
    }
  };

  const handleCopyLetter = async () => {
    try {
      await navigator.clipboard.writeText(displayLetter);
      setCopiedLetter(true);
      triggerToast("已复制完整文书，可直接粘贴到邮箱或网申系统");
      window.setTimeout(() => setCopiedLetter(false), 2000);
    } catch {
      triggerToast("复制失败，请手动全选复制");
    }
  };

  return (
    <div className="mx-auto max-w-[1820px] px-4 py-6 sm:px-6 space-y-6">
      {/* Header + 4 Spring-Physics Mode Pills */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-sans text-3xl sm:text-[34px] font-bold tracking-tight text-white">
            求职中心
          </h1>
          <p className="mt-1.5 text-xs sm:text-sm text-fg-secondary">
            收藏并对比岗位，选定目标后准备简历和面试。
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-full bg-white/95 p-1.5 shadow-[0_6px_22px_rgba(0,0,0,0.25)]">
          {(
            [
              { id: "radar", label: "多平台岗位雷达", icon: Radar },
              { id: "kanban", label: "投递进度看板", icon: Kanban },
              { id: "letter", label: "AI 套磁信 / 求职信", icon: Mail },
              { id: "flashcards", label: "面试八股 3D 翻牌", icon: BookOpenCheck },
            ] as { id: ToolkitTab; label: string; icon: React.ElementType }[]
          ).map((tab) => {
            const active = activeTab === tab.id;
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`relative inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? "text-white font-semibold"
                    : "text-[#2e2e2e]/70 hover:text-black"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="career-toolkit-spring-pill"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-[#141218] shadow-sm"
                  />
                )}
                <Icon className="relative z-10 w-3.5 h-3.5" />
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Direct Career Evidence-Driven Interview Banner */}
      <div className="rounded-2xl border border-[#e6cf98]/30 bg-[#101625]/90 p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="space-y-0.5">
          <div className="text-xs font-semibold text-[#e6cf98]">
            求职核心闭环 · 简历经历 + 岗位要求（JD）→ 面试官按证据追问 → 原文复盘 → 同题重练
          </div>
          <p className="text-xs text-[#c8c9c4]">
            当前目标岗位：{activeTargetJob ? `${activeTargetJob.company} · ${activeTargetJob.title}` : resume.targetRole || "未锁定岗位（将按主简历意向生成）"}
          </p>
        </div>
        <Button
          size="sm"
          className="min-h-[44px] rounded-full shrink-0"
          onClick={handleLaunchCareerEvidenceInterview}
        >
          <Sparkles className="w-4 h-4" />
          <span>带当前简历与 JD 进入证据面试</span>
          <ArrowRight className="w-4 h-4" />
        </Button>
      </div>

      <AnimatePresence mode="wait">
        {/* ================================================================
            TAB 0: MULTI-PLATFORM JOB RADAR + BOOKMARKLET COLLECTOR + AI MATCH
            ================================================================ */}
        {activeTab === "radar" && (
          <motion.div
            key="radar"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
          >
            <JobRadarHub
              onJobImported={() => setActiveTab("radar")}
              onAddToKanban={(item) => {
                setJobs((prev) => [
                  {
                    id: `job-radar-${Date.now()}`,
                    company: item.company,
                    role: item.role,
                    city: "实时岗位",
                    salary: item.salary,
                    stage: "applied",
                    updatedAt: "刚刚导入",
                    note: item.note,
                  },
                  ...prev,
                ]);
                triggerToast(`已将「${item.company} · ${item.role}」加入投递看板`);
              }}
            />
          </motion.div>
        )}

        {/* ================================================================
            TAB 1: JOB APPLICATION KANBAN TRACKER
            ================================================================ */}
        {activeTab === "kanban" && (
          <motion.div
            key="kanban"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="space-y-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 text-xs text-fg-secondary">
                <Badge variant="default">总投递 {jobs.length} 家</Badge>
                <Badge variant="sky">
                  面试推进率{" "}
                  {jobs.length > 0
                    ? Math.round(
                        (jobs.filter(
                          (j) => j.stage === "interview" || j.stage === "offer"
                        ).length /
                          jobs.length) *
                          100
                      )
                    : 0}
                  %
                </Badge>
                <Badge variant="emerald">
                  已获 Offer {jobs.filter((j) => j.stage === "offer").length} 份
                </Badge>
              </div>

              <Button
                size="sm"
                variant="default"
                onClick={() => setShowAddJob((v) => !v)}
              >
                <Plus className="w-4 h-4" />
                <span>记录新投递</span>
              </Button>
            </div>

            {showAddJob && (
              <Card className="p-5 space-y-3 border border-white/15">
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <input
                    value={newCompany}
                    onChange={(e) => setNewCompany(e.target.value)}
                    placeholder="企业与部门（如：美团到家）"
                    className="rounded-xl bg-white/[0.06] px-3.5 py-2 text-xs text-fg outline-none shadow-[inset_0_0_0_1px_var(--border-hairline)]"
                  />
                  <input
                    value={newRole}
                    onChange={(e) => setNewRole(e.target.value)}
                    placeholder="投递岗位（如：后端实习生）"
                    className="rounded-xl bg-white/[0.06] px-3.5 py-2 text-xs text-fg outline-none shadow-[inset_0_0_0_1px_var(--border-hairline)]"
                  />
                  <input
                    value={newCity}
                    onChange={(e) => setNewCity(e.target.value)}
                    placeholder="城市"
                    className="rounded-xl bg-white/[0.06] px-3.5 py-2 text-xs text-fg outline-none shadow-[inset_0_0_0_1px_var(--border-hairline)]"
                  />
                  <input
                    value={newSalary}
                    onChange={(e) => setNewSalary(e.target.value)}
                    placeholder="薪资（如：400/天）"
                    className="rounded-xl bg-white/[0.06] px-3.5 py-2 text-xs text-fg outline-none shadow-[inset_0_0_0_1px_var(--border-hairline)]"
                  />
                </div>
                <div className="flex flex-wrap gap-2">
                  <input
                    value={newNote}
                    onChange={(e) => setNewNote(e.target.value)}
                    placeholder="备注（如：内推码、笔试时间或面试重点）"
                    className="flex-1 rounded-xl bg-white/[0.06] px-3.5 py-2 text-xs text-fg outline-none shadow-[inset_0_0_0_1px_var(--border-hairline)]"
                  />
                  <Button size="sm" variant="default" onClick={handleAddJob}>
                    确认添加
                  </Button>
                </div>
              </Card>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-start">
              {STAGE_META.map((col) => {
                const colJobs = jobs.filter((j) => j.stage === col.id);
                return (
                  <div key={col.id} className="double-bezel">
                    <Card className="p-4 space-y-3 min-h-[340px]">
                      <div className="flex items-center justify-between pb-2 border-b border-white/[0.08]">
                        <div className="flex items-center gap-2 text-xs font-semibold text-fg">
                          <span className={`h-2 w-2 rounded-full ${col.accent}`} />
                          <span>{col.label}</span>
                        </div>
                        <span className="font-mono text-xs text-fg-muted">
                          {colJobs.length}
                        </span>
                      </div>

                      <div className="space-y-2.5">
                        {colJobs.map((job) => (
                          <div
                            key={job.id}
                            className="group rounded-2xl bg-white/[0.04] p-3.5 space-y-2 shadow-[inset_0_0_0_1px_var(--border-hairline)] hover:bg-white/[0.07] transition-all"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
                                <Building2 className="w-3.5 h-3.5 text-[#e8d5ce] shrink-0" />
                                <span className="line-clamp-1">{job.company}</span>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleDeleteJob(job.id)}
                                className="opacity-0 group-hover:opacity-100 text-fg-muted hover:text-[#d4969e] cursor-pointer"
                                title="删除"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            <div className="text-[11.5px] text-[#e8d5ce]">
                              {job.role} · {job.city} · {job.salary}
                            </div>
                            <p className="text-[11px] text-fg-muted leading-relaxed">
                              {job.note}
                            </p>
                            <div className="flex items-center justify-between pt-1">
                              <span className="font-mono text-[10px] text-fg-muted">
                                {job.updatedAt}
                              </span>
                              {job.stage !== "offer" ? (
                                <button
                                  type="button"
                                  onClick={() => handleAdvanceStage(job.id)}
                                  className="inline-flex items-center gap-1 rounded-full bg-white/[0.08] px-2.5 py-0.5 text-[10.5px] text-white hover:bg-white hover:text-black transition-colors cursor-pointer"
                                >
                                  <span>推进</span>
                                  <ArrowRight className="w-3 h-3" />
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => {
                                    fireOfferConfetti();
                                    triggerToast(`再次庆祝「${job.company}」Offer 上岸！`);
                                  }}
                                  className="inline-flex items-center gap-1 rounded-full bg-[#e8d5ce]/20 hover:bg-[#e8d5ce] hover:text-black px-2.5 py-0.5 text-[10.5px] text-[#e8d5ce] font-semibold transition-colors cursor-pointer"
                                >
                                  <PartyPopper className="w-3 h-3" />
                                  <span>庆祝 Offer</span>
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </Card>
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}

        {/* ================================================================
            TAB 2: AI COVER LETTER / TAOCI EMAIL / THANK-YOU GENERATOR
            ================================================================ */}
        {activeTab === "letter" && (
          <motion.div
            key="letter"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
          >
            <div className="lg:col-span-5 double-bezel">
              <Card className="p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm font-semibold text-fg">
                    <Sparkles className="w-4 h-4 text-[#e8d5ce]" />
                    <span>自动关联当前岗位与简历（{resume.name}）</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      syncLetterFieldsFromContext(letterType);
                      triggerToast("已按当前目标岗位与个人简历重新同步");
                    }}
                    className="inline-flex items-center gap-1 rounded-full bg-white/[0.06] hover:bg-white/[0.12] px-2.5 py-1 text-[11px] text-[#e8d5ce] cursor-pointer transition-colors"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>同步当前岗位</span>
                  </button>
                </div>

                {/* Active Job Sync Strip */}
                <div className="rounded-2xl bg-[#e8d5ce]/[0.07] border border-[#e8d5ce]/22 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <Target className="w-3.5 h-3.5 text-[#e8d5ce] shrink-0" />
                    <span className="text-white/90 truncate">
                      {activeTargetJob
                        ? `当前目标：${activeTargetJob.company} · ${activeTargetJob.title}`
                        : `当前意向：${effectiveRole}（可在岗位雷达锁定真实岗位）`}
                    </span>
                  </div>
                  {!activeTargetJob && (
                    <button
                      type="button"
                      onClick={() => setActiveTab("radar")}
                      className="shrink-0 text-[11px] text-[#e8d5ce] hover:text-white underline cursor-pointer"
                    >
                      去选岗位
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: "cover", label: "求职自荐信" },
                      { id: "thanks", label: "面试感谢信" },
                      { id: "taoci", label: "保研套磁信" },
                    ] as { id: LetterType; label: string }[]
                  ).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setLetterType(t.id)}
                      className={`rounded-2xl py-2.5 text-xs font-medium transition-all cursor-pointer ${
                        letterType === t.id
                          ? "bg-white text-black font-semibold"
                          : "bg-white/[0.05] text-fg-secondary hover:text-fg"
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                <div className="space-y-3">
                  <label className="block space-y-1">
                    <span className="text-xs text-fg-muted">
                      收件人称呼（招聘负责人 / 面试官 / 导师）
                    </span>
                    <input
                      value={targetName}
                      onChange={(e) => {
                        setAiLetterOverride(null);
                        setTargetName(e.target.value);
                      }}
                      className="w-full rounded-xl bg-white/[0.05] px-3.5 py-2.5 text-xs text-fg outline-none shadow-[inset_0_0_0_1px_var(--border-hairline)]"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs text-fg-muted">
                      目标企业部门 / 院校课题组
                    </span>
                    <input
                      value={targetOrg}
                      onChange={(e) => {
                        setAiLetterOverride(null);
                        setTargetOrg(e.target.value);
                      }}
                      className="w-full rounded-xl bg-white/[0.05] px-3.5 py-2.5 text-xs text-fg outline-none shadow-[inset_0_0_0_1px_var(--border-hairline)]"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs text-fg-muted">
                      核心匹配技术 / 业务研究重点（自动提取自岗位 JD）
                    </span>
                    <input
                      value={targetFocus}
                      onChange={(e) => {
                        setAiLetterOverride(null);
                        setTargetFocus(e.target.value);
                      }}
                      className="w-full rounded-xl bg-white/[0.05] px-3.5 py-2.5 text-xs text-fg outline-none shadow-[inset_0_0_0_1px_var(--border-hairline)]"
                    />
                  </label>
                </div>
              </Card>
            </div>

            <div className="lg:col-span-7 double-bezel">
              <Card className="p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Badge variant={aiLetterOverride ? "emerald" : "sky"}>
                      {aiLetterOverride
                        ? "大模型结合 JD 深度定制版"
                        : "实时同步岗位与简历生成"}
                    </Badge>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={generatingLetter}
                      onClick={handleAiGenerateLetter}
                    >
                      {generatingLetter ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Cpu className="w-3.5 h-3.5 text-[#e8d5ce]" />
                      )}
                      <span>
                        {generatingLetter
                          ? "大模型撰写中..."
                          : hasAiAccess
                          ? "大模型结合岗位深度重写"
                          : "接入大模型润色"}
                      </span>
                    </Button>
                  </div>
                  <Button size="sm" variant="default" onClick={handleCopyLetter}>
                    {copiedLetter ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>{copiedLetter ? "已复制全文" : "一键复制发邮件"}</span>
                  </Button>
                </div>
                <pre className="whitespace-pre-wrap font-sans text-xs sm:text-[13.5px] leading-7 text-fg/95 rounded-2xl bg-white/[0.04] p-5 border border-white/10">
                  {displayLetter}
                </pre>
              </Card>
            </div>
          </motion.div>
        )}

        {/* ================================================================
            TAB 3: JOB-AWARE INTERACTIVE 3D INTERVIEW FLASHCARDS
            ================================================================ */}
        {activeTab === "flashcards" && (
          <motion.div
            key="flashcards"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="space-y-5"
          >
            {/* Linked Target Job + Dual-Track Generator Strip */}
            <div className="rounded-2xl bg-[#16131c]/90 border border-[#e8d5ce]/22 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5 text-xs">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#e8d5ce]/15 border border-[#e8d5ce]/30 px-3 py-1 font-semibold text-[#e8d5ce]">
                  <Target className="w-3.5 h-3.5" />
                  <span>
                    {activeTargetJob
                      ? `当前联动岗位：${activeTargetJob.company} · ${activeTargetJob.title}`
                      : `当前联动方向：${effectiveRole}`}
                  </span>
                </span>
                <span className="text-fg-secondary">
                  {showingAiCards
                    ? `当前展示：大模型根据该岗位 JD 实时定制的 ${activeFlashcards.length} 张专属翻牌`
                    : `已自动匹配「${presetDeck.domainLabel}」预设高频题库（切换目标岗位自动重配）`}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {currentJobAiCards && currentJobAiCards.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setUseAiFlashcards((v) => !v);
                      setCardFilter("全部");
                    }}
                    className="rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/12 px-3 py-1.5 text-[11px] text-fg-secondary hover:text-white cursor-pointer transition-colors"
                  >
                    {showingAiCards ? "切回本岗预设库" : "切回大模型定制版"}
                  </button>
                )}

                <Button
                  size="sm"
                  variant="default"
                  disabled={generatingFlashcards}
                  onClick={() => void handleGenerateAiFlashcards()}
                >
                  {generatingFlashcards ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {generatingFlashcards
                      ? "大模型正在定制本岗八股..."
                      : showingAiCards
                      ? "大模型重新生成 6 张专属翻牌"
                      : "大模型按当前岗位 JD 生成专属翻牌"}
                  </span>
                </Button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {availableTracks.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCardFilter(cat)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-medium cursor-pointer transition-all ${
                      cardFilter === cat
                        ? "bg-white text-black font-semibold"
                        : "bg-white/[0.05] text-fg-secondary hover:text-fg"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-3">
                <span className="font-mono text-xs text-[#e8d5ce]">
                  本组已掌握 {masteredInCurrentDeck} / {activeFlashcards.length} 道高频核心题
                </span>
                <Link href="/studio">
                  <Button size="sm" variant="outline">
                    <Radio className="w-3.5 h-3.5 text-[#e8d5ce]" />
                    <span>去演练舞台语音抽查</span>
                  </Button>
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {visibleCards.map((fc) => {
                const flipped = flippedIds.includes(fc.id);
                const mastered = masteredIds.includes(fc.id);
                const toggleFlip = () =>
                  setFlippedIds((prev) =>
                    prev.includes(fc.id)
                      ? prev.filter((i) => i !== fc.id)
                      : [...prev, fc.id]
                  );

                return (
                  <TiltedCard
                    key={fc.id}
                    containerHeight="276px"
                    containerWidth="100%"
                    imageHeight="276px"
                    imageWidth="100%"
                    rotateAmplitude={10}
                    scaleOnHover={1.03}
                    glare={0.35}
                    glareColor="#e8d5ce"
                    radius={22}
                    showTooltip={false}
                    flipped={flipped}
                    flipOnClick
                    onFlip={toggleFlip}
                    backContent={
                      <div className="h-full w-full rounded-[22px] bg-[#1a161d] border border-[#e8d5ce]/30 p-5 flex flex-col justify-between gap-3 text-left">
                        <div className="flex items-center justify-between gap-2">
                          <Badge variant="emerald">高分答题要点</Badge>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setMasteredIds((prev) =>
                                prev.includes(fc.id)
                                  ? prev.filter((i) => i !== fc.id)
                                  : [...prev, fc.id]
                              );
                            }}
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] cursor-pointer ${
                              mastered
                                ? "bg-white text-black font-semibold"
                                : "bg-white/[0.08] text-fg-muted hover:text-white"
                            }`}
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            <span>{mastered ? "已掌握" : "标记掌握"}</span>
                          </button>
                        </div>

                        <ul className="space-y-1.5 text-xs leading-relaxed text-fg/95 overflow-y-auto">
                          {fc.keyPoints.map((pt, idx) => (
                            <li key={idx} className="flex items-start gap-1.5">
                              <span className="font-mono text-[#e8d5ce] shrink-0">
                                0{idx + 1}.
                              </span>
                              <span>{pt}</span>
                            </li>
                          ))}
                        </ul>

                        <div className="rounded-xl bg-[#d4969e]/15 px-3 py-2 text-[11px] text-[#f7d8dc]">
                          避坑提示：{fc.trapTip}
                        </div>
                      </div>
                    }
                  >
                    <div className="h-full w-full rounded-[22px] bg-[#171419] border border-white/15 p-5 flex flex-col justify-between gap-4 text-left">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <Badge variant="sky">{fc.track}</Badge>
                          {fc.isAiGenerated && (
                            <span className="rounded-full bg-[#e8d5ce]/15 px-2 py-0.5 text-[10px] text-[#e8d5ce]">
                              AI 定制
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setMasteredIds((prev) =>
                              prev.includes(fc.id)
                                ? prev.filter((i) => i !== fc.id)
                                : [...prev, fc.id]
                            );
                          }}
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] cursor-pointer ${
                            mastered
                              ? "bg-white text-black font-semibold"
                              : "bg-white/[0.08] text-fg-muted hover:text-white"
                          }`}
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          <span>{mastered ? "已掌握" : "标记掌握"}</span>
                        </button>
                      </div>

                      <div className="my-auto py-2 space-y-3">
                        <h3 className="text-sm sm:text-base font-semibold leading-relaxed text-white">
                          {fc.question}
                        </h3>
                      </div>

                      <div className="flex items-center justify-between text-[11px] text-[#e8d5ce]">
                        <span className="inline-flex items-center gap-1">
                          <RotateCw className="w-3 h-3" />
                          <span>3D 悬停倾斜 · 点击翻转查看高分答案</span>
                        </span>
                      </div>
                    </div>
                  </TiltedCard>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
