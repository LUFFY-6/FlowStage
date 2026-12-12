"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Loader2,
  ArrowUpRight,
  Target,
  BookOpen,
  MessageSquareWarning,
  Wrench,
  Edit3,
  Trash2,
} from "lucide-react";
import { useFlowStage } from "@/lib/flowstage-store";
import type { ResumeMode } from "@/lib/resume-mode-config";

interface AcademicAlignResult {
  overallVerdict: string;
  matchedHighlights: {
    source: string;
    whyItFits: string;
    howToEmphasize: string;
  }[];
  professorQuestions: string[];
  materialActions: {
    section: string;
    issue: string;
    suggestion: string;
  }[];
  mode: "online" | "local";
}

const DOMAIN_KEYWORDS = [
  "Python",
  "PyTorch",
  "TensorFlow",
  "C++",
  "CUDA",
  "Linux",
  "Git",
  "Docker",
  "SQL",
  "Java",
  "Go",
  "Rust",
  "TypeScript",
  "React",
  "Next.js",
  "Transformer",
  "LLM",
  "RAG",
  "Agent",
  "NLP",
  "CV",
  "GNN",
  "UNet",
  "YOLO",
  "BERT",
  "Diffusion",
  "机器学习",
  "深度学习",
  "计算机视觉",
  "自然语言处理",
  "多模态",
  "大模型",
  "强化学习",
  "联邦学习",
  "图神经网络",
  "知识图谱",
  "医学图像",
  "分布式系统",
  "操作系统",
  "数据库",
  "网络安全",
  "软件工程",
  "嵌入式",
  "边缘计算",
  "算法设计",
  "数据结构",
  "数学建模",
  "论文",
  "专利",
  "开源",
  "六级",
  "CET-6",
  "IELTS",
  "TOEFL",
  "GRE",
];

function buildResumeDigest(resume: ReturnType<typeof useFlowStage>["resume"]) {
  const parts: string[] = [];
  parts.push(
    `姓名：${resume.name || "未填"} | 学校：${resume.education.school || "未填"} | 专业：${resume.education.major || "未填"} | 学历：${resume.education.degree || "未填"} | 成绩/排名：${resume.education.gpa || "未填"} | 荣誉：${resume.education.honors || "未填"}`
  );
  if (resume.skills?.length) {
    parts.push(`专业技能：${resume.skills.join("、")}`);
  }
  if (resume.projects?.length) {
    parts.push(
      `科研/项目经历：\n${resume.projects
        .map(
          (p, i) =>
            `${i + 1}. ${p.name}（${p.role}，${p.period}${p.techStack?.length ? `，技术栈：${p.techStack.join("/")}` : ""}）：${[p.summary, ...(p.highlights || [])].filter(Boolean).join("；")}`
        )
        .join("\n")}`
    );
  }
  if (resume.workExperiences?.length) {
    parts.push(
      `实习/实践经历：\n${resume.workExperiences
        .map(
          (item, i) =>
            `${i + 1}. ${item.company} - ${item.role}（${item.period}）：${(item.highlights || []).join("；")}`
        )
        .join("\n")}`
    );
  }
  if (resume.selfEvaluation?.trim()) {
    parts.push(`个人总结：${resume.selfEvaluation.trim()}`);
  }
  return parts.join("\n");
}

function buildLocalFallbackAlignment(
  targetSchool: string,
  targetDirection: string,
  matchedKeywords: string[],
  missingKeywords: string[],
  resume: ReturnType<typeof useFlowStage>["resume"]
): AcademicAlignResult {
  const hasProjects = (resume.projects?.length ?? 0) > 0;
  const hasGpa = Boolean(resume.education.gpa?.trim());
  const topProject = resume.projects?.[0];

  return {
    mode: "local",
    overallVerdict: `已结合本地规则核对「${targetSchool || "目标院校"} · ${targetDirection || "目标方向"}」：当前简历命中 ${matchedKeywords.length} 项方向关键词${missingKeywords.length > 0 ? `，另有 ${missingKeywords.length} 项要求词在简历中尚未体现` : ""}。建议优先强化最相关项目的个人贡献与实验验证过程。`,
    matchedHighlights: [
      {
        source: topProject
          ? `项目经历：${topProject.name}`
          : `教育背景：${resume.education.school || "本科院校"} · ${resume.education.major || "专业"}`,
        whyItFits:
          matchedKeywords.length > 0
            ? `与目标方向中的 ${matchedKeywords.slice(0, 4).join("、")} 存在直接交集。`
            : "可作为展示基础专业功底与工程实现能力的核心素材。",
        howToEmphasize: topProject
          ? "在简历首段与复试 2 分钟自我介绍中，按「问题定义 → 核心方法 → 个人负责模块 → 实测结果」展开。"
          : "先在「精修与实时成稿」补充 1~2 段最贴近该方向的课程设计或科研训练，明确个人贡献。",
      },
    ],
    professorQuestions: [
      topProject
        ? `你在「${topProject.name}」里具体负责哪一块？如果换成 ${targetDirection || "课题组当前方向"} 的数据规模或场景，你会怎么改？`
        : `你为什么选择申请 ${targetSchool || "本院系"} 的 ${targetDirection || "这个方向"}？之前做过哪些相关课程或代码实践？`,
      "你简历里列出的技术栈中，哪一项是你真正从零写过并做过对比实验的？遇到过什么具体 Bug 或性能瓶颈？",
      hasGpa
        ? `结合你目前的成绩（${resume.education.gpa}）与已有经历，如果进组后第一周要复现一篇顶会论文代码，你打算怎么拆解任务？`
        : "你目前的成绩排名口径和外语水平如何？对读研期间的科研节奏有什么规划？",
    ],
    materialActions: [
      ...(!hasProjects
        ? [
            {
              section: "科研与项目",
              issue: "当前简历暂未填写科研或课程项目经历",
              suggestion: "至少补充 1~2 段真实做过的课程设计、大创或实验室项目，写清研究问题与本人贡献。",
            },
          ]
        : []),
      ...(!hasGpa
        ? [
            {
              section: "教育背景",
              issue: "尚未填写 GPA 或专业排名口径",
              suggestion: "按成绩单补全 GPA 满分制与专业排名（如 3.78/4.0 · 前 12%），避免初审信息缺失。",
            },
          ]
        : []),
      ...(missingKeywords.length > 0
        ? [
            {
              section: "技能与方向对齐",
              issue: `目标要求提及但简历未突出：${missingKeywords.slice(0, 5).join("、")}`,
              suggestion: "仅将本人确实学过或用过的条目补入技能栏与对应项目描述，严禁虚构未掌握内容。",
            },
          ]
        : []),
      {
        section: "套磁信与复试开场",
        issue: "需要把简历内容转化为面向该导师的 3 句话切入点",
        suggestion: "先点明看过导师/院系的具体方向，再对应自己最相关的一段真实项目，最后说明进组可承担的基础工作。",
      },
    ],
  };
}

export function AcademicAlignmentPanel({
  resumeMode,
  onGoEditor,
}: {
  resumeMode: ResumeMode;
  onGoEditor: () => void;
}) {
  const { resume, workflowTrack, aiConfig, triggerToast } = useFlowStage();
  const isAbroad = resumeMode === "abroad-cv";
  const isKaoyan = workflowTrack === "kaoyan";

  const [targetSchool, setTargetSchool] = useState("");
  const [targetDirection, setTargetDirection] = useState("");
  const [requirementText, setRequirementText] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AcademicAlignResult | null>(null);

  const checklist = useMemo(() => {
    const hasSchoolMajor = Boolean(
      resume.education.school?.trim() && resume.education.major?.trim()
    );
    const hasGpa = Boolean(resume.education.gpa?.trim());
    const projectCount = resume.projects?.length ?? 0;
    const skillCount = resume.skills?.length ?? 0;

    return [
      {
        label: "教育背景",
        ok: hasSchoolMajor,
        detail: hasSchoolMajor
          ? `${resume.education.school} · ${resume.education.major}`
          : "未补全本科院校或专业名称",
      },
      {
        label: "成绩与排名",
        ok: hasGpa,
        detail: hasGpa ? resume.education.gpa! : "建议补全 GPA 满分制及专业排名",
      },
      {
        label: isAbroad ? "Research / Projects" : "科研与项目经历",
        ok: projectCount > 0,
        detail:
          projectCount > 0
            ? `已填写 ${projectCount} 段（核对方法、个人贡献与实测结果）`
            : "暂空，建议补充课程设计/科研项目",
      },
      {
        label: isAbroad ? "Skills & English" : "技能与荣誉证明",
        ok: skillCount >= 3,
        detail:
          skillCount >= 3
            ? `已列 ${skillCount} 项技能${resume.education.honors?.trim() ? " · 已含获奖/英语" : ""}`
            : "建议补充核心编程语言、实验框架及六级/竞赛证明",
      },
    ];
  }, [resume, isAbroad]);

  const keywordMatch = useMemo(() => {
    const combinedTarget = `${targetSchool} ${targetDirection} ${requirementText}`.trim();
    if (!combinedTarget) {
      return { matched: [] as string[], missing: [] as string[] };
    }
    const targetLower = combinedTarget.toLowerCase();
    const resumeLower = buildResumeDigest(resume).toLowerCase();

    const extracted = DOMAIN_KEYWORDS.filter((kw) =>
      targetLower.includes(kw.toLowerCase())
    );
    const matched = extracted.filter((kw) =>
      resumeLower.includes(kw.toLowerCase())
    );
    const missing = extracted.filter(
      (kw) => !resumeLower.includes(kw.toLowerCase())
    );
    return { matched, missing };
  }, [targetSchool, targetDirection, requirementText, resume]);

  const handleFillSample = () => {
    if (isAbroad) {
      setTargetSchool("ETH Zurich · Department of Computer Science");
      setTargetDirection("Machine Learning & Visual Computing (MSc CS)");
      setRequirementText(
        "Applicants should demonstrate strong foundations in Python, PyTorch, C++, algorithms, and machine learning research. Prior experience in Transformer architectures, computer vision, or reproducible open-source projects is highly valued, alongside IELTS/TOEFL scores and clear statement of research contribution."
      );
    } else if (isKaoyan) {
      setTargetSchool("西南大学 · 计算机与信息科学学院、软件学院");
      setTargetDirection("081200 计算机科学与技术（人工智能与软件系统方向）");
      setRequirementText(
        "复试重点考察数据结构、操作系统、计算机网络基础，以及 Python / C++ / Java 编程与工程实现能力。课题组长期开展深度学习、计算机视觉、大模型与分布式系统研究，欢迎有扎实代码基础、做过课程项目或算法复现、具备良好英语阅读能力（六级优先）的考生。"
      );
    } else {
      setTargetSchool("目标 985/211 计算机学院 · 预推免 / 夏令营");
      setTargetDirection("多模态大模型 / 计算机视觉与系统优化");
      setRequirementText(
        "课题组主要研究多模态大模型、Transformer 轻量化推理与医学图像分割，要求学生熟悉 Python、PyTorch、Linux 与 Git，具备较强的实验复现、数据处理与英文论文阅读能力（六级 500+ 优先），有科研项目、数学建模或开源代码经历者请在简历中注明本人具体贡献。"
      );
    }
    setResult(null);
  };

  const handleAnalyze = async () => {
    if (!targetSchool.trim() && !targetDirection.trim() && !requirementText.trim()) {
      triggerToast("请先填写目标院校/方向，或点击「填入示例」快速体验");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          task: "academic_direction_align",
          track: isAbroad ? "abroad" : isKaoyan ? "kaoyan" : "baoyan",
          company: targetSchool.trim(),
          targetRole: targetDirection.trim(),
          jdText: requirementText.trim(),
          resumeSummary: buildResumeDigest(resume),
          apiKey: aiConfig.apiKey || undefined,
          baseUrl: aiConfig.baseUrl || undefined,
          model: aiConfig.model || undefined,
          allowServerFallback: true,
        }),
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = await res.json();
      setResult({
        overallVerdict: data.overallVerdict || "",
        matchedHighlights: Array.isArray(data.matchedHighlights)
          ? data.matchedHighlights
          : [],
        professorQuestions: Array.isArray(data.professorQuestions)
          ? data.professorQuestions
          : [],
        materialActions: Array.isArray(data.materialActions)
          ? data.materialActions
          : [],
        mode: "online",
      });
      triggerToast("已完成导师视角方向对齐诊断");
    } catch {
      setResult(
        buildLocalFallbackAlignment(
          targetSchool,
          targetDirection,
          keywordMatch.matched,
          keywordMatch.missing,
          resume
        )
      );
      triggerToast("已通过本地规则完成方向对齐核对");
    } finally {
      setLoading(false);
    }
  };

  const guideHref = isAbroad
    ? "/abroad"
    : isKaoyan
    ? "/kaoyan"
    : "/baoyan";
  const guideLabel = isAbroad
    ? "留学申请指南"
    : isKaoyan
    ? "查官方考研复试线"
    : "去做 AI 保研定位";
  const studioHref = `/studio?track=${
    isAbroad ? "abroad" : isKaoyan ? "kaoyan" : "baoyan"
  }`;

  return (
    <div className="space-y-4">
      {/* Main Glass Card: Target School & Professor Direction Input */}
      <div className="rounded-[22px] bg-gradient-to-br from-white/[0.08] via-[#131b2e]/42 to-[#070b15]/52 border border-white/[0.14] backdrop-blur-2xl backdrop-saturate-150 shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Target className="w-4 h-4 text-[#e8d5ce]" />
              <h2 className="text-base font-semibold text-white">
                {isAbroad ? "海外项目 / 导师要求对齐" : "院校 / 导师方向对齐"}
              </h2>
            </div>
            <p className="mt-1 text-xs text-fg-secondary leading-relaxed">
              粘贴目标院系招生要求或导师主页方向，系统对照右侧简历已有经历，找出最契合切入点、缺口与复试追问点（不编造经历）。
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleFillSample}
              className="rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/12 px-3 py-1 text-[11px] font-medium text-[#e8d5ce] transition-colors cursor-pointer"
            >
              填入示例
            </button>
            {(targetSchool || targetDirection || requirementText) && (
              <button
                type="button"
                onClick={() => {
                  setTargetSchool("");
                  setTargetDirection("");
                  setRequirementText("");
                  setResult(null);
                }}
                title="清空输入"
                className="rounded-full bg-white/[0.04] hover:bg-white/[0.1] border border-white/10 p-1.5 text-fg-muted hover:text-white transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label className="text-[11px] font-medium text-fg-secondary">
              {isAbroad ? "目标院校与项目" : "目标院校与院系"}
            </label>
            <input
              type="text"
              value={targetSchool}
              onChange={(e) => setTargetSchool(e.target.value)}
              placeholder={
                isAbroad
                  ? "如：ETH Zurich · MSc CS"
                  : isKaoyan
                  ? "如：西南大学 · 计算机与信息科学学院"
                  : "如：华东理工大学 / 浙江大学计算机学院"
              }
              className="w-full rounded-xl bg-black/30 border border-white/12 px-3 py-2 text-xs text-white placeholder:text-fg-muted focus:outline-none focus:border-[#e8d5ce]/45"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-[11px] font-medium text-fg-secondary">
              {isAbroad ? "目标导师 / 研究领域" : "导师姓名或研究方向"}
            </label>
            <input
              type="text"
              value={targetDirection}
              onChange={(e) => setTargetDirection(e.target.value)}
              placeholder="如：多模态大模型 / 医学图像 / 分布式系统"
              className="w-full rounded-xl bg-black/30 border border-white/12 px-3 py-2 text-xs text-white placeholder:text-fg-muted focus:outline-none focus:border-[#e8d5ce]/45"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="text-[11px] font-medium text-fg-secondary">
            {isAbroad
              ? "项目官网要求 / 导师 Lab 主页简介（选填，粘贴越具体越准）"
              : "院系复试/夏令营要求或导师主页简介（选填，粘贴越具体越准）"}
          </label>
          <textarea
            rows={4}
            value={requirementText}
            onChange={(e) => setRequirementText(e.target.value)}
            placeholder={
              isAbroad
                ? "粘贴 Program Requirements、导师近期研究方向或申请材料清单..."
                : "粘贴导师主页的「研究方向 / 招生要求」，或院系夏令营/复试公告中的考核重点..."
            }
            className="w-full rounded-xl bg-black/30 border border-white/12 px-3 py-2.5 text-xs text-white placeholder:text-fg-muted leading-relaxed focus:outline-none focus:border-[#e8d5ce]/45 resize-y"
          />
        </div>

        {/* Live Keyword Diff Strip */}
        {(keywordMatch.matched.length > 0 || keywordMatch.missing.length > 0) && (
          <div className="rounded-xl bg-black/25 border border-white/[0.08] p-3 space-y-2">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-medium text-white/90">
                实时方向关键词对照（基于当前简历）
              </span>
              <span className="font-mono text-[#e8d5ce]">
                已覆盖 {keywordMatch.matched.length} /{" "}
                {keywordMatch.matched.length + keywordMatch.missing.length}
              </span>
            </div>
            {keywordMatch.matched.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] text-emerald-300/90">已体现：</span>
                {keywordMatch.matched.map((kw) => (
                  <span
                    key={`m-${kw}`}
                    className="rounded-full bg-emerald-500/15 border border-emerald-400/30 px-2 py-0.5 text-[10px] text-emerald-200"
                  >
                    {kw}
                  </span>
                ))}
              </div>
            )}
            {keywordMatch.missing.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] text-amber-200/90">
                  待核对补充（仅填本人真实掌握项）：
                </span>
                {keywordMatch.missing.map((kw) => (
                  <span
                    key={`u-${kw}`}
                    className="rounded-full bg-amber-500/12 border border-amber-400/25 px-2 py-0.5 text-[10px] text-amber-100"
                  >
                    {kw}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <button
            type="button"
            onClick={() => void handleAnalyze()}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-full bg-white text-black hover:bg-[#e8d5ce] disabled:opacity-60 px-4 py-2 text-xs font-semibold transition-colors cursor-pointer"
          >
            {loading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5" />
            )}
            <span>
              {loading ? "正在按导师视角对齐分析..." : "AI 导师视角对齐诊断"}
            </span>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={guideHref}
              className="inline-flex items-center gap-1 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/12 px-3 py-1.5 text-[11px] text-white/90 transition-colors"
            >
              <span>{guideLabel}</span>
              <ArrowUpRight className="w-3 h-3 text-[#e8d5ce]" />
            </Link>
            <Link
              href={studioHref}
              className="inline-flex items-center gap-1 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/12 px-3 py-1.5 text-[11px] text-[#e8d5ce] transition-colors"
            >
              <span>带简历去复试模拟</span>
              <ArrowUpRight className="w-3 h-3" />
            </Link>
          </div>
        </div>
      </div>

      {/* Live Material Completeness Checklist */}
      <div className="rounded-[22px] bg-gradient-to-br from-white/[0.07] via-[#131b2e]/36 to-[#070b15]/48 border border-white/[0.12] backdrop-blur-2xl p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-[#e8d5ce]" />
            <h3 className="text-xs font-semibold text-white">
              当前简历申请材料自检
            </h3>
          </div>
          <button
            type="button"
            onClick={onGoEditor}
            className="inline-flex items-center gap-1 text-[11px] text-[#e8d5ce] hover:text-white cursor-pointer"
          >
            <Edit3 className="w-3 h-3" />
            <span>去补全简历</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {checklist.map((item) => (
            <div
              key={item.label}
              className="rounded-xl bg-black/25 border border-white/[0.08] px-3 py-2.5 flex items-start gap-2.5"
            >
              {item.ok ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
              )}
              <div className="min-w-0">
                <div className="text-xs font-medium text-white">
                  {item.label}
                </div>
                <div className="text-[11px] text-fg-secondary leading-relaxed mt-0.5 break-words">
                  {item.detail}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* AI Diagnosis Output */}
      {result && (
        <div className="rounded-[22px] bg-gradient-to-br from-white/[0.08] via-[#131b2e]/44 to-[#070b15]/56 border border-white/[0.14] backdrop-blur-2xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs font-semibold text-white">
              导师视角对齐诊断报告
            </div>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[10px] font-medium border ${
                result.mode === "online"
                  ? "bg-emerald-500/15 border-emerald-400/30 text-emerald-200"
                  : "bg-amber-500/15 border-amber-400/30 text-amber-200"
              }`}
            >
              {result.mode === "online"
                ? "AI 实时诊断（基于已有简历）"
                : "本地规则核对"}
            </span>
          </div>

          <p className="rounded-xl bg-white/[0.04] border border-white/[0.08] px-3.5 py-2.5 text-xs text-white/92 leading-relaxed">
            {result.overallVerdict}
          </p>

          {result.matchedHighlights.length > 0 && (
            <div className="space-y-2">
              <div className="text-[11px] font-semibold text-[#e8d5ce]">
                ① 简历中最契合的已有切入点
              </div>
              <div className="space-y-2">
                {result.matchedHighlights.map((h, i) => (
                  <div
                    key={`hl-${i}`}
                    className="rounded-xl bg-black/25 border border-white/[0.08] p-3 space-y-1 text-xs"
                  >
                    <div className="font-medium text-white">{h.source}</div>
                    <div className="text-fg-secondary text-[11px]">
                      契合点：{h.whyItFits}
                    </div>
                    <div className="text-emerald-200/95 text-[11px]">
                      突出方式：{h.howToEmphasize}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {result.professorQuestions.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-200">
                <MessageSquareWarning className="w-3.5 h-3.5" />
                <span>② 导师 / 复试考官高频追问预警</span>
              </div>
              <div className="space-y-1.5">
                {result.professorQuestions.map((q, i) => (
                  <div
                    key={`pq-${i}`}
                    className="rounded-xl bg-black/25 border border-white/[0.08] px-3 py-2 text-xs text-white/90 leading-relaxed"
                  >
                    <span className="font-mono text-[#e8d5ce] mr-1.5">
                      Q{i + 1}.
                    </span>
                    {q}
                  </div>
                ))}
              </div>
            </div>
          )}

          {result.materialActions.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold text-white">
                <Wrench className="w-3.5 h-3.5 text-[#e8d5ce]" />
                <span>③ 针对该方向的材料调整清单</span>
              </div>
              <div className="space-y-1.5">
                {result.materialActions.map((act, i) => (
                  <div
                    key={`ma-${i}`}
                    className="rounded-xl bg-black/25 border border-white/[0.08] px-3 py-2 text-[11px] space-y-0.5"
                  >
                    <div className="font-medium text-white">
                      {act.section} ·{" "}
                      <span className="text-amber-200/90 font-normal">
                        {act.issue}
                      </span>
                    </div>
                    <div className="text-fg-secondary leading-relaxed">
                      建议：{act.suggestion}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
