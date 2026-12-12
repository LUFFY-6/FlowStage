"use client";

import React, { useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  FileCheck2,
  FileText,
  FileUp,
  ImagePlus,
  Layers,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
  Wand2,
  X,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  parseDocumentForPpt,
  type ExtractedDocImage,
  type ParsedSourceDocument,
} from "@/lib/ppt-document-parser";
import { coerceSlideText } from "@/data/mocks/ppt-mock";
import { cn } from "@/lib/utils";

export interface DeconstructedRequirement {
  id: string;
  requirement: string;
  weightOrHint?: string;
  sourceRef?: string;
  enabled: boolean;
}

export interface DeconstructedSection {
  id: string;
  heading: string;
  summary: string;
  pageOrSectionRef?: string;
  importance: "must" | "recommended" | "optional";
  /** User choice: detail = 详讲, keep = 保留, skip = 略过 */
  emphasis: "detail" | "keep" | "skip";
}

export interface DeconstructedMetric {
  id: string;
  label: string;
  value: string;
  context?: string;
  chartCandidate: boolean;
  /** User toggled to chartify this real metric */
  pinToChart: boolean;
}

export interface DocInterviewQuestion {
  id: string;
  question: string;
  whyItMatters: string;
  quickOptions: string[];
  placeholder: string;
}

export interface DocumentDeconstructionResult {
  docType: string;
  suggestedTitle: string;
  executiveSummary: string;
  recommendedScenarioId: string;
  recommendedAudience: string;
  recommendedDurationMinutes: number;
  recommendedPages: number;
  recommendedStyle: string;
  recommendedTheme: string;
  detectedRequirements: DeconstructedRequirement[];
  extractedSections: DeconstructedSection[];
  extractedMetrics: DeconstructedMetric[];
  contentGaps: string[];
  interviewQuestions: DocInterviewQuestion[];
}

export function buildLocalFallbackDeconstruction(
  primaryDoc: ParsedSourceDocument,
  rubricDoc: ParsedSourceDocument | null
): DocumentDeconstructionResult {
  const cleanTitle = primaryDoc.fileName.replace(/\.[^.]+$/, "").slice(0, 24);
  const sections: DeconstructedSection[] = primaryDoc.pages
    .slice(0, 6)
    .map((p, idx) => {
      const firstLine =
        p.text
          .split(/\n/)
          .map((l) => l.trim())
          .find((l) => l.length >= 3) || `第 ${p.pageNumber} 节核心内容`;
      return {
        id: `sec-${idx + 1}`,
        heading: firstLine.replace(/^#+\s*/, "").slice(0, 24),
        summary: p.text.replace(/\s+/g, " ").slice(0, 48),
        pageOrSectionRef: `${primaryDoc.fileName} P${p.pageNumber}`,
        importance: idx < 3 ? "must" : "recommended",
        emphasis: idx < 3 ? "detail" : "keep",
      };
    });

  // Extract concrete numeric metrics via regex (zero fabrication)
  const metricMatches = Array.from(
    primaryDoc.text.matchAll(
      /([\u4e00-\u9fa5A-Za-z0-9]{2,10})[\s：:为达约]*(\d+(?:\.\d+)?\s*(?:%|ms|秒|倍|×|万|人|项|页|分|KB|MB|QPS))/g
    )
  ).slice(0, 6);
  const extractedMetrics: DeconstructedMetric[] = metricMatches.map((m, i) => ({
    id: `met-${i + 1}`,
    label: m[1],
    value: m[2],
    context: `摘自《${primaryDoc.fileName}》原文`,
    chartCandidate: i < 4,
    pinToChart: i < 3,
  }));

  const reqSource = rubricDoc || primaryDoc;
  const reqLines = reqSource.text
    .split(/\n+/)
    .map((l) => l.trim())
    .filter((l) => /(评分|权重|要求|必须|考察|维度|创新|实用|时长|页数|答辩)/.test(l))
    .slice(0, 5);

  const detectedRequirements: DeconstructedRequirement[] =
    reqLines.length > 0
      ? reqLines.map((line, i) => ({
          id: `req-${i + 1}`,
          requirement: line.slice(0, 48),
          sourceRef: reqSource.fileName,
          enabled: true,
        }))
      : [
          {
            id: "req-1",
            requirement: "清晰交代问题背景、核心方案设计与关键技术亮点",
            sourceRef: primaryDoc.fileName,
            enabled: true,
          },
          {
            id: "req-2",
            requirement: "呈现可核验的量化数据、实验对比或落地成效",
            sourceRef: primaryDoc.fileName,
            enabled: true,
          },
          {
            id: "req-3",
            requirement: "总结工程/社会价值、边界局限与后续演进规划",
            sourceRef: primaryDoc.fileName,
            enabled: true,
          },
        ];

  return {
    docType: rubricDoc ? "评审标准 + 项目报告" : `${primaryDoc.format} 项目/学术文档`,
    suggestedTitle: cleanTitle || "文档深度拆解答辩 PPT",
    executiveSummary: `已解析《${primaryDoc.fileName}》（共 ${primaryDoc.pageOrSectionCount} 节 / ${primaryDoc.charCount} 字${
      rubricDoc ? `，并结合评审要求《${rubricDoc.fileName}》` : ""
    }），提炼出 ${sections.length} 个核心章节与 ${extractedMetrics.length} 组原文量化指标。`,
    recommendedScenarioId: /论文|毕设|开题|研究/.test(primaryDoc.fileName)
      ? "thesis"
      : /商业|计划书|BP|市场/.test(primaryDoc.fileName)
      ? "startup"
      : "competition",
    recommendedAudience: "硬核技术评委专家",
    recommendedDurationMinutes: 8,
    recommendedPages: Math.max(12, Math.min(20, sections.length * 2 + 4)),
    recommendedStyle: "bento-tech",
    recommendedTheme: "aurora-obsidian",
    detectedRequirements,
    extractedSections: sections,
    extractedMetrics,
    contentGaps: [
      extractedMetrics.length < 2
        ? "文档中可提取的量化对比指标较少，建议在下方补充核心实测数据或标注[待补实测]"
        : "建议把核心数据集中做成折线/雷达/柱状对比图表，避免纯文字罗列",
      primaryDoc.embeddedImages.length === 0
        ? "文档未抽取出内嵌截图，可额外上传 1~2 张系统界面/实验图或由内置图库自动配图"
        : `已从文档中自动抽取出 ${primaryDoc.embeddedImages.length} 张原图，将在生成大纲时优先排版嵌入`,
    ],
    interviewQuestions: [
      {
        id: "dq1",
        question: `围绕《${cleanTitle}》，你最希望台下听众听完后记住哪 1 个核心结论？`,
        whyItMatters: "决定封面主标题、开场抓手与全篇高潮页的落点",
        quickOptions: [
          "核心技术架构与算法指标的显著突破",
          "面向真实痛点的完整产品闭环与易用性",
          "严谨的对比实验与可复现数据结论",
        ],
        placeholder: "例如：重点突出我们把 RAG Recall@5 从 61.7% 提升到 91.7%…",
      },
      {
        id: "dq2",
        question: "这份 PPT 偏重哪种信息密度与视觉风格？",
        whyItMatters: "控制每页文字精简度与图文/图表页面的比例",
        quickOptions: [
          "极简路演风（大字结论 + 多配图/样机，适合上台脱稿讲）",
          "硬核答辩风（架构图 + 对比矩阵 + 严密数据图表）",
          "阅读型详实风（保留较多原文细节，兼顾评委离线审阅）",
        ],
        placeholder: "也可指定特别想要的配色或风格偏好…",
      },
      {
        id: "dq3",
        question: "文档里有没有哪些内容需要刻意删减，或者额外补充文档里没写的新亮点？",
        whyItMatters: "避免把论文/报告里冗长的背景照搬进 PPT",
        quickOptions: [
          "大幅精简背景铺垫，把 60% 篇幅留给核心方案与实测",
          "严格按评审要求文件逐项覆盖，确保拿满各维度分值",
          "补充一页「风险兜底与未来商业/推广落地」应对评委追问",
        ],
        placeholder: "例如：略过第 1 章常规背景介绍，多加 2 页真实界面演示…",
      },
      {
        id: "dq4",
        question: "文档里提取的真实数据与原图，希望怎么排版展示？",
        whyItMatters: "决定数据图表类型（折线/雷达/柱状）与原图优先落位",
        quickOptions: [
          "优先把原图放进「产品样机框 / 多图画廊」，关键数据画成图表",
          "所有对比数据优先用「双栏对比矩阵 + 折线/雷达图」呈现",
          "每页配齐 45~60 秒自然口语答辩逐字稿，方便直接拿去练",
        ],
        placeholder: "如有特定某组数据想做重点对比，请写在这里…",
      },
    ],
  };
}

interface PptDocDeconstructPanelProps {
  hasAiAccess: boolean;
  aiConfig: { apiKey: string; baseUrl: string; model: string };
  resumeSummary: string;
  primaryDoc: ParsedSourceDocument | null;
  rubricDoc: ParsedSourceDocument | null;
  deconstruction: DocumentDeconstructionResult | null;
  docAnswers: Record<string, string>;
  extraCustomRequest: string;
  pageCount: number;
  audience: string;
  onSetPrimaryDoc: (doc: ParsedSourceDocument | null) => void;
  onSetRubricDoc: (doc: ParsedSourceDocument | null) => void;
  onSetDeconstruction: (res: DocumentDeconstructionResult | null) => void;
  onUpdateDocAnswers: (updater: (prev: Record<string, string>) => Record<string, string>) => void;
  onSetExtraCustomRequest: (val: string) => void;
  onSetPageCount: (n: number) => void;
  onSetAudience: (val: string) => void;
  onExtractedImages: (imgs: ExtractedDocImage[]) => void;
  onProceedToOutline: () => void;
  onToast: (msg: string) => void;
}

export function PptDocDeconstructPanel({
  hasAiAccess,
  aiConfig,
  resumeSummary,
  primaryDoc,
  rubricDoc,
  deconstruction,
  docAnswers,
  extraCustomRequest,
  pageCount,
  audience,
  onSetPrimaryDoc,
  onSetRubricDoc,
  onSetDeconstruction,
  onUpdateDocAnswers,
  onSetExtraCustomRequest,
  onSetPageCount,
  onSetAudience,
  onExtractedImages,
  onProceedToOutline,
  onToast,
}: PptDocDeconstructPanelProps) {
  const primaryInputRef = useRef<HTMLInputElement | null>(null);
  const rubricInputRef = useRef<HTMLInputElement | null>(null);
  const [parsingRole, setParsingRole] = useState<"content" | "rubric" | null>(null);
  const [deconstructing, setDeconstructing] = useState(false);
  const [newReqInput, setNewReqInput] = useState("");

  const handleUploadDoc = async (
    e: React.ChangeEvent<HTMLInputElement>,
    role: "content" | "rubric"
  ) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setParsingRole(role);
    try {
      const parsed = await parseDocumentForPpt(file, role);
      if (role === "content") {
        onSetPrimaryDoc(parsed);
        onSetDeconstruction(null);
        if (parsed.embeddedImages.length > 0) {
          onExtractedImages(parsed.embeddedImages);
        }
        onToast(
          `已解析主文档《${parsed.fileName}》（${parsed.pageOrSectionCount} 节 · ${parsed.charCount} 字${
            parsed.embeddedImages.length > 0
              ? ` · 自动抽取出 ${parsed.embeddedImages.length} 张内嵌原图`
              : ""
          }）`
        );
      } else {
        onSetRubricDoc(parsed);
        onSetDeconstruction(null);
        onToast(
          `已载入评审/要求文档《${parsed.fileName}》（${parsed.charCount} 字），拆解时将自动逐条提取硬性要求`
        );
      }
    } catch (err) {
      onToast(err instanceof Error ? err.message : "文件解析失败，请重试");
    } finally {
      setParsingRole(null);
    }
  };

  const handleRunDeconstruct = async () => {
    if (!primaryDoc) {
      onToast("请先上传至少 1 份主内容文档（PDF / Word / PPT / MD / TXT）");
      return;
    }
    setDeconstructing(true);
    try {
      if (hasAiAccess) {
        const res = await fetch("/api/ai", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            task: "ppt_deconstruct_document",
            apiKey: aiConfig.apiKey,
            baseUrl: aiConfig.baseUrl,
            model: aiConfig.model,
            allowServerFallback: true,
            primaryDocName: primaryDoc.fileName,
            primaryDocText: primaryDoc.text,
            rubricDocName: rubricDoc?.fileName || "",
            rubricDocText: rubricDoc?.text || "",
            embeddedImagesCount: primaryDoc.embeddedImages.length,
            resumeSummary,
          }),
        });
        const data = await res.json();
        if (res.ok && data?.suggestedTitle && Array.isArray(data?.extractedSections)) {
          const fallback = buildLocalFallbackDeconstruction(primaryDoc, rubricDoc);
          const normalized: DocumentDeconstructionResult = {
            docType: coerceSlideText(data.docType, fallback.docType),
            suggestedTitle: coerceSlideText(data.suggestedTitle, fallback.suggestedTitle),
            executiveSummary: coerceSlideText(data.executiveSummary, fallback.executiveSummary),
            recommendedScenarioId: coerceSlideText(
              data.recommendedScenarioId,
              fallback.recommendedScenarioId
            ),
            recommendedAudience: coerceSlideText(
              data.recommendedAudience,
              fallback.recommendedAudience
            ),
            recommendedDurationMinutes:
              Number(data.recommendedDurationMinutes) || fallback.recommendedDurationMinutes,
            recommendedPages: Math.max(
              10,
              Math.min(24, Number(data.recommendedPages) || fallback.recommendedPages)
            ),
            recommendedStyle: coerceSlideText(data.recommendedStyle, fallback.recommendedStyle),
            recommendedTheme: coerceSlideText(data.recommendedTheme, fallback.recommendedTheme),
            detectedRequirements: (
              (data.detectedRequirements?.length > 0
                ? data.detectedRequirements
                : fallback.detectedRequirements) as Omit<DeconstructedRequirement, "enabled">[]
            ).map((r, i) => ({
              id: coerceSlideText(r.id, `req-${i + 1}`),
              requirement: coerceSlideText(r.requirement ?? r, `要求 ${i + 1}`),
              weightOrHint: r.weightOrHint ? coerceSlideText(r.weightOrHint, "") : undefined,
              sourceRef: coerceSlideText(
                r.sourceRef,
                rubricDoc?.fileName || primaryDoc.fileName
              ),
              enabled: true,
            })),
            extractedSections: (
              (data.extractedSections?.length > 0
                ? data.extractedSections
                : fallback.extractedSections) as Omit<DeconstructedSection, "emphasis">[]
            ).map((s, i) => ({
              id: coerceSlideText(s.id, `sec-${i + 1}`),
              heading: coerceSlideText(s.heading ?? s, `第 ${i + 1} 节`),
              summary: coerceSlideText(s.summary, ""),
              pageOrSectionRef: s.pageOrSectionRef
                ? coerceSlideText(s.pageOrSectionRef, "")
                : undefined,
              importance:
                s.importance === "must" || s.importance === "optional"
                  ? s.importance
                  : "recommended",
              emphasis: s.importance === "must" ? "detail" : "keep",
            })),
            extractedMetrics: (
              (data.extractedMetrics?.length > 0
                ? data.extractedMetrics
                : fallback.extractedMetrics) as Omit<DeconstructedMetric, "pinToChart">[]
            ).map((m, i) => ({
              id: coerceSlideText(m.id, `met-${i + 1}`),
              label: coerceSlideText(m.label, `指标 ${i + 1}`),
              value: coerceSlideText(m.value, "—"),
              context: m.context ? coerceSlideText(m.context, "") : undefined,
              chartCandidate: Boolean(m.chartCandidate),
              pinToChart: Boolean(m.chartCandidate),
            })),
            contentGaps:
              Array.isArray(data.contentGaps) && data.contentGaps.length > 0
                ? (data.contentGaps as unknown[])
                    .map((g) => coerceSlideText(g, "").trim())
                    .filter(Boolean)
                : fallback.contentGaps,
            interviewQuestions:
              Array.isArray(data.interviewQuestions) && data.interviewQuestions.length > 0
                ? (data.interviewQuestions as Partial<DocInterviewQuestion>[]).map((q, i) => ({
                    id: coerceSlideText(q.id, `dq-${i + 1}`),
                    question: coerceSlideText(q.question, `补充偏好问题 ${i + 1}`),
                    whyItMatters: coerceSlideText(q.whyItMatters, "用于精准控制演示重点与风格"),
                    quickOptions: Array.isArray(q.quickOptions)
                      ? (q.quickOptions as unknown[])
                          .map((opt) => coerceSlideText(opt, "").trim())
                          .filter(Boolean)
                      : [],
                    placeholder: coerceSlideText(q.placeholder, "可输入您的具体要求…"),
                  }))
                : fallback.interviewQuestions,
          };
          onSetDeconstruction(normalized);
          onToast(
            `AI 已深度拆解《${primaryDoc.fileName}》，识别出 ${normalized.detectedRequirements.length} 条要求、${normalized.extractedSections.length} 个章节，并生成 ${normalized.interviewQuestions.length} 道定向追问！`
          );
          return;
        }
      }

      const localRes = buildLocalFallbackDeconstruction(primaryDoc, rubricDoc);
      onSetDeconstruction(localRes);
      onToast("已完成文档结构拆解与数据抽取，请确认右侧专属提问后生成大纲");
    } catch {
      const localRes = buildLocalFallbackDeconstruction(primaryDoc, rubricDoc);
      onSetDeconstruction(localRes);
    } finally {
      setDeconstructing(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Dual-Role Document Uploader Row */}
      <Card className="p-5 sm:p-6 space-y-4 border border-white/12 bg-[#11131d]/90">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <FileUp className="w-4 h-4 text-[#e8d5ce]" />
              <span>上传文件 → AI 先深度拆解内容与要求，再向你确认偏好</span>
            </h2>
            <p className="text-xs text-fg-muted mt-0.5">
              支持 PDF、Word（`.docx`）、PPT（`.pptx`）、Markdown、TXT；传 `.docx`/`.pptx` 时自动抽取出原文内嵌的真实架构图与实验截图作为候选配图。
            </p>
          </div>
          <Button
            size="lg"
            disabled={!primaryDoc || deconstructing}
            onClick={() => void handleRunDeconstruct()}
            className="shrink-0 font-semibold"
          >
            {deconstructing ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            <span>
              {deconstructing
                ? "AI 正在通读并拆解文档…"
                : deconstruction
                ? "重新深度拆解文档"
                : "开始 AI 深度拆解文档"}
            </span>
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Slot 1: Primary Content Document */}
          <div
            className={cn(
              "rounded-2xl border p-4 space-y-3 transition-all",
              primaryDoc
                ? "border-emerald-400/40 bg-emerald-500/[0.07]"
                : "border-dashed border-[#e8d5ce]/45 bg-[#e8d5ce]/[0.04]"
            )}
          >
            <input
              ref={primaryInputRef}
              type="file"
              accept=".pdf,.docx,.pptx,.md,.txt"
              onChange={(e) => void handleUploadDoc(e, "content")}
              className="hidden"
            />
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-xs font-bold text-white flex items-center gap-1.5">
                  <FileText className="w-4 h-4 text-[#e8d5ce]" />
                  <span>① 主内容文档（必传）</span>
                </div>
                <p className="text-[11px] text-fg-muted mt-0.5">
                  论文、竞赛技术报告、项目计划书、需求文档或旧版 PPT 课件
                </p>
              </div>
              <Button
                size="sm"
                variant="outline"
                disabled={parsingRole === "content"}
                onClick={() => primaryInputRef.current?.click()}
              >
                {parsingRole === "content" ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <FileUp className="w-3.5 h-3.5" />
                )}
                <span>{primaryDoc ? "更换文档" : "选择文件"}</span>
              </Button>
            </div>
            {primaryDoc && (
              <div className="rounded-xl bg-black/35 border border-white/10 p-3 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-emerald-200 truncate flex items-center gap-1.5">
                    <FileCheck2 className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{primaryDoc.fileName}</span>
                  </div>
                  <div className="text-[10.5px] font-mono text-fg-muted mt-0.5">
                    {primaryDoc.format} · {primaryDoc.pageOrSectionCount} 页/节 ·{" "}
                    {primaryDoc.charCount.toLocaleString()} 字
                    {primaryDoc.embeddedImages.length > 0 &&
                      ` · 已抽 ${primaryDoc.embeddedImages.length} 张内嵌原图`}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onSetPrimaryDoc(null);
                    onSetDeconstruction(null);
                  }}
                  className="p-1 text-fg-muted hover:text-rose-300 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>

          {/* Slot 2: Optional Rubric / Requirements Document */}
          <div
            className={cn(
              "rounded-2xl border p-4 space-y-3 transition-all",
              rubricDoc
                ? "border-sky-400/40 bg-sky-500/[0.08]"
                : "border-dashed border-white/20 bg-white/[0.02]"
            )}
          >
            <input
              ref={rubricInputRef}
              type="file"
              accept=".pdf,.docx,.pptx,.md,.txt"
              onChange={(e) => void handleUploadDoc(e, "rubric")}
              className="hidden"
            />
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-xs font-bold text-white flex items-center gap-1.5">
                  <ClipboardCheck className="w-4 h-4 text-sky-300" />
                  <span>② 评审标准 / 答辩要求文件（选填 · 强力推荐）</span>
                </div>
                <p className="text-[11px] text-fg-muted mt-0.5">
                  比赛评分细则、老师作业要求或汇报大纲规范；AI 会逐条核对覆盖率
                </p>
              </div>
              <Button
                size="sm"
                variant="outline"
                disabled={parsingRole === "rubric"}
                onClick={() => rubricInputRef.current?.click()}
              >
                {parsingRole === "rubric" ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <FileUp className="w-3.5 h-3.5" />
                )}
                <span>{rubricDoc ? "更换要求" : "附加要求文件"}</span>
              </Button>
            </div>
            {rubricDoc && (
              <div className="rounded-xl bg-black/35 border border-white/10 p-3 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-sky-200 truncate flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{rubricDoc.fileName}</span>
                  </div>
                  <div className="text-[10.5px] font-mono text-fg-muted mt-0.5">
                    {rubricDoc.format} · {rubricDoc.charCount.toLocaleString()} 字
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onSetRubricDoc(null);
                    onSetDeconstruction(null);
                  }}
                  className="p-1 text-fg-muted hover:text-rose-300 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Automatically Extracted Embedded Images from .docx / .pptx */}
        {primaryDoc && primaryDoc.embeddedImages.length > 0 && (
          <div className="rounded-2xl border border-sky-400/25 bg-sky-500/[0.05] p-3.5 space-y-2">
            <div className="text-xs font-semibold text-sky-200 flex items-center gap-1.5">
              <ImagePlus className="w-3.5 h-3.5" />
              <span>
                已从《{primaryDoc.fileName}》自动抽取出 {primaryDoc.embeddedImages.length} 张内嵌原图（将优先用于 PPT 配图与样机页）
              </span>
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {primaryDoc.embeddedImages.map((img) => (
                <div
                  key={img.id}
                  className="rounded-lg overflow-hidden border border-white/12 bg-black/40"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={img.dataUrl}
                    alt={img.caption}
                    className="w-full aspect-[16/9] object-cover"
                  />
                  <div className="px-1.5 py-1 text-[10px] text-white/80 truncate">
                    {img.caption}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </Card>

      {/* Document X-Ray Deconstruction Dashboard + Tailored Interactive Interview */}
      {deconstruction && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left 7 Cols: 4-Block Document X-Ray Dashboard */}
          <div className="lg:col-span-7 space-y-4">
            {/* Block 1: Doc Identity + Quick Target Controls */}
            <Card className="p-5 space-y-3 border border-emerald-400/25 bg-[#111521]/92">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Badge variant="emerald">文档 X 光拆解完成</Badge>
                  <Badge variant="default" className="text-[#e8d5ce] border-[#e8d5ce]/30">
                    {deconstruction.docType}
                  </Badge>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <span className="text-fg-muted">目标页数：</span>
                  <input
                    type="number"
                    min={10}
                    max={24}
                    value={pageCount}
                    onChange={(e) =>
                      onSetPageCount(Math.max(10, Math.min(24, Number(e.target.value) || 16)))
                    }
                    className="w-16 rounded-lg bg-black/40 border border-white/15 px-2 py-0.5 font-mono text-white text-center outline-none"
                  />
                  <span className="text-fg-muted">页</span>
                </div>
              </div>
              <div className="text-base font-bold text-white">
                建议标题：{deconstruction.suggestedTitle}
              </div>
              <p className="text-xs text-white/80 leading-relaxed">
                {deconstruction.executiveSummary}
              </p>
              <div className="flex flex-wrap items-center gap-2 text-[11px] pt-1">
                <span className="text-fg-muted">面向听众：</span>
                <input
                  value={audience}
                  onChange={(e) => onSetAudience(e.target.value)}
                  className="rounded-lg bg-white/[0.06] border border-white/12 px-2.5 py-1 text-xs text-white outline-none focus:border-[#e8d5ce]/50"
                />
              </div>
            </Card>

            {/* Block 2: Detected Hard Requirements / Rubric Checklist */}
            <Card className="p-5 space-y-3 border border-white/12 bg-[#11131d]/90">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-sky-300 flex items-center gap-1.5">
                  <ClipboardCheck className="w-4 h-4" />
                  <span>
                    识别出的硬性要求 / 评分维度（已勾选{" "}
                    {deconstruction.detectedRequirements.filter((r) => r.enabled).length} 条，生成后逐页核对覆盖率）
                  </span>
                </h3>
              </div>
              <div className="space-y-1.5">
                {deconstruction.detectedRequirements.map((req) => (
                  <div
                    key={req.id}
                    className={cn(
                      "flex items-start justify-between gap-2 rounded-xl border px-3 py-2 text-xs transition-colors",
                      req.enabled
                        ? "border-sky-400/30 bg-sky-500/[0.08] text-white"
                        : "border-white/10 bg-white/[0.02] text-fg-muted line-through"
                    )}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        onSetDeconstruction({
                          ...deconstruction,
                          detectedRequirements: deconstruction.detectedRequirements.map((r) =>
                            r.id === req.id ? { ...r, enabled: !r.enabled } : r
                          ),
                        })
                      }
                      className="flex-1 text-left flex items-start gap-2 cursor-pointer"
                    >
                      <span className="mt-0.5 text-sky-300 font-bold">
                        {req.enabled ? "☑" : "☐"}
                      </span>
                      <span>
                        {req.requirement}
                        {req.weightOrHint && (
                          <span className="ml-1.5 font-mono text-[10.5px] text-[#e8d5ce]">
                            [{req.weightOrHint}]
                          </span>
                        )}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onSetDeconstruction({
                          ...deconstruction,
                          detectedRequirements: deconstruction.detectedRequirements.filter(
                            (r) => r.id !== req.id
                          ),
                        })
                      }
                      className="text-fg-muted hover:text-rose-300 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  value={newReqInput}
                  onChange={(e) => setNewReqInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && newReqInput.trim()) {
                      onSetDeconstruction({
                        ...deconstruction,
                        detectedRequirements: [
                          ...deconstruction.detectedRequirements,
                          {
                            id: `req-custom-${Date.now()}`,
                            requirement: newReqInput.trim(),
                            sourceRef: "用户手动补充要求",
                            enabled: true,
                          },
                        ],
                      });
                      setNewReqInput("");
                    }
                  }}
                  placeholder="手动补充一条硬性要求（如：必须包含社会价值与商业模式测算）…"
                  className="flex-1 rounded-xl bg-black/35 border border-white/12 px-3 py-1.5 text-xs text-white outline-none focus:border-sky-400/50"
                />
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    if (!newReqInput.trim()) return;
                    onSetDeconstruction({
                      ...deconstruction,
                      detectedRequirements: [
                        ...deconstruction.detectedRequirements,
                        {
                          id: `req-custom-${Date.now()}`,
                          requirement: newReqInput.trim(),
                          sourceRef: "用户手动补充要求",
                          enabled: true,
                        },
                      ],
                    });
                    setNewReqInput("");
                  }}
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>加要求</span>
                </Button>
              </div>
            </Card>

            {/* Block 3: Extracted Document Chapters (Detail / Keep / Skip Selector) */}
            <Card className="p-5 space-y-3 border border-white/12 bg-[#11131d]/90">
              <h3 className="text-xs font-bold text-[#e8d5ce] flex items-center gap-1.5">
                <BookOpen className="w-4 h-4" />
                <span>文档章节详略分配（点选决定哪些章节重点展开、哪些一笔带过）</span>
              </h3>
              <div className="space-y-2 max-h-[260px] overflow-y-auto fs-scroll pr-1">
                {deconstruction.extractedSections.map((sec) => (
                  <div
                    key={sec.id}
                    className="rounded-xl border border-white/10 bg-white/[0.03] p-2.5 flex flex-wrap items-center justify-between gap-2"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold text-white truncate">
                        {sec.heading}
                        {sec.pageOrSectionRef && (
                          <span className="ml-1.5 text-[10px] font-mono text-fg-muted">
                            ({sec.pageOrSectionRef})
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-fg-muted line-clamp-1 mt-0.5">
                        {sec.summary}
                      </div>
                    </div>
                    <div className="inline-flex rounded-lg bg-black/40 border border-white/10 p-0.5 text-[10.5px] shrink-0">
                      {(
                        [
                          { id: "detail", label: "重点详讲" },
                          { id: "keep", label: "标准保留" },
                          { id: "skip", label: "略过" },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            onSetDeconstruction({
                              ...deconstruction,
                              extractedSections: deconstruction.extractedSections.map((s) =>
                                s.id === sec.id ? { ...s, emphasis: opt.id } : s
                              ),
                            })
                          }
                          className={cn(
                            "rounded-md px-2 py-0.5 cursor-pointer transition-colors",
                            sec.emphasis === opt.id
                              ? opt.id === "detail"
                                ? "bg-[#e8d5ce] text-black font-semibold"
                                : opt.id === "keep"
                                ? "bg-white/20 text-white font-semibold"
                                : "bg-rose-500/30 text-rose-200"
                              : "text-fg-muted hover:text-white"
                          )}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            {/* Block 4: Extracted Real Metrics + Blind-Spot Warnings */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Card className="p-4 space-y-2.5 border border-white/12 bg-[#11131d]/90">
                <div className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
                  <BarChart3 className="w-4 h-4" />
                  <span>提取的原文真实数据（点击高亮优先画成图表）</span>
                </div>
                {deconstruction.extractedMetrics.length === 0 ? (
                  <p className="text-[11px] text-fg-muted">
                    暂未在文档中检测到明显数值指标，可在右侧提问中补充核心量化成果。
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {deconstruction.extractedMetrics.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() =>
                          onSetDeconstruction({
                            ...deconstruction,
                            extractedMetrics: deconstruction.extractedMetrics.map((x) =>
                              x.id === m.id ? { ...x, pinToChart: !x.pinToChart } : x
                            ),
                          })
                        }
                        className={cn(
                          "rounded-xl border px-2.5 py-1.5 text-left text-[11px] cursor-pointer transition-all",
                          m.pinToChart
                            ? "border-emerald-400/50 bg-emerald-500/15 text-emerald-100"
                            : "border-white/10 bg-white/[0.03] text-white/75"
                        )}
                      >
                        <div className="font-mono font-bold text-xs">
                          {m.pinToChart ? "📊 " : ""}
                          {m.value}
                        </div>
                        <div className="text-[10px] opacity-80">{m.label}</div>
                      </button>
                    ))}
                  </div>
                )}
              </Card>

              <Card className="p-4 space-y-2 border border-amber-400/25 bg-amber-500/[0.06]">
                <div className="text-xs font-bold text-amber-200 flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4" />
                  <span>AI 发现的文档转 PPT 盲区提醒</span>
                </div>
                <div className="space-y-1.5 text-[11px] text-amber-100/85 leading-relaxed">
                  {deconstruction.contentGaps.map((g, i) => (
                    <div key={i}>• {g}</div>
                  ))}
                </div>
              </Card>
            </div>
          </div>

          {/* Right 5 Cols: Tailored Document Interview Questions */}
          <Card className="lg:col-span-5 p-5 sm:p-6 flex flex-col justify-between gap-4 border border-[#e8d5ce]/30 bg-[#121420]/94">
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                  <Wand2 className="w-4 h-4 text-[#e8d5ce]" />
                  <span>我读完文档了，生成前先确认你的 {deconstruction.interviewQuestions.length} 个要求</span>
                </h3>
                <p className="text-[11px] text-fg-muted mt-0.5">
                  这些问题全部结合你刚上传的文件定制，直接点选标签或补一句话，保证成片完全贴合你的想法。
                </p>
              </div>

              <div className="space-y-3 max-h-[540px] overflow-y-auto fs-scroll pr-1">
                {deconstruction.interviewQuestions.map((q, idx) => (
                  <div
                    key={q.id}
                    className="rounded-xl border border-white/12 bg-white/[0.03] p-3.5 space-y-2"
                  >
                    <div className="text-xs font-semibold text-white leading-snug">
                      Q{idx + 1}. {q.question}
                    </div>
                    <div className="text-[10.5px] text-amber-200/80">
                      作用：{q.whyItMatters}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {q.quickOptions.map((opt) => {
                        const cur = docAnswers[q.id] || "";
                        const active = cur.includes(opt);
                        return (
                          <button
                            key={opt}
                            type="button"
                            onClick={() =>
                              onUpdateDocAnswers((prev) => {
                                const c = prev[q.id] || "";
                                return {
                                  ...prev,
                                  [q.id]: active
                                    ? c.replace(opt, "").replace(/[；;\s]+$/g, "").trim()
                                    : c
                                    ? `${c}；${opt}`
                                    : opt,
                                };
                              })
                            }
                            className={cn(
                              "rounded-lg px-2 py-1 text-[11px] border transition-colors cursor-pointer text-left",
                              active
                                ? "bg-[#e8d5ce] text-black border-[#e8d5ce] font-semibold"
                                : "bg-white/[0.04] text-white/80 border-white/12 hover:border-white/30"
                            )}
                          >
                            {active ? "✓ " : "+ "}
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                    <input
                      value={docAnswers[q.id] || ""}
                      onChange={(e) =>
                        onUpdateDocAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
                      }
                      placeholder={q.placeholder}
                      className="w-full rounded-lg bg-black/40 border border-white/12 px-2.5 py-1.5 text-[11.5px] text-white outline-none focus:border-[#e8d5ce]/50"
                    />
                  </div>
                ))}

                <div className="rounded-xl border border-white/12 bg-black/25 p-3 space-y-1.5">
                  <label className="text-xs font-semibold text-[#e8d5ce] block">
                    还有其他额外要求吗？（选填）
                  </label>
                  <textarea
                    value={extraCustomRequest}
                    onChange={(e) => onSetExtraCustomRequest(e.target.value)}
                    rows={2}
                    placeholder="例如：第 3 节的架构图一定要放进去、语气要沉稳学术、不要出现未验证数字…"
                    className="w-full rounded-lg bg-black/40 border border-white/10 px-2.5 py-1.5 text-xs text-white outline-none focus:border-[#e8d5ce]/50 resize-none"
                  />
                </div>
              </div>
            </div>

            <Button
              size="lg"
              onClick={onProceedToOutline}
              className="w-full font-semibold rounded-xl"
            >
              <Layers className="w-4 h-4" />
              <span>已确认要求 · 生成 {pageCount} 页溯源大纲与要求核对表</span>
              <ArrowRight className="w-4 h-4" />
            </Button>
          </Card>
        </div>
      )}
    </div>
  );
}
