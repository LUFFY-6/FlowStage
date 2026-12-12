"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  FileCheck2,
  FileText,
  HelpCircle,
  ImagePlus,
  Layers,
  Link2,
  Loader2,
  Play,
  RotateCcw,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { SlidePreviewCard } from "./slide-preview-card";
import { useFlowStage } from "@/lib/flowstage-store";
import { parseUploadedWorkFile } from "@/lib/work-file-parser";
import { computeContentHash } from "@/lib/practice-case/demo-cases";
import {
  auditSlidesAgainstDocuments,
  buildAnchorsFromDocuments,
  createUserPracticeCase,
} from "@/lib/practice-case/claim-auditor";
import {
  SCENARIO_UI_COPY,
  type Claim,
  type ClaimSupportStatus,
  type PracticeCase,
  type PracticeDocument,
  type PracticeSlide,
} from "@/lib/practice-case/types";
import { cn } from "@/lib/utils";

interface MaterialAuditViewProps {
  practiceCase: PracticeCase;
  selectedClaimId: string | null;
  onSelectClaim: (claimId: string) => void;
  onUpdateCase: (next: PracticeCase) => void;
  onStartStageWithClaim: (claim: Claim) => void;
  onResetDemo?: () => void;
  ownerId: string;
  autoFocusUpload?: boolean;
}

export function StatusPill({ status }: { status: ClaimSupportStatus }) {
  switch (status) {
    case "supported":
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-400/35 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          <span>原文支持</span>
        </span>
      );
    case "partial":
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 border border-amber-400/40 px-2.5 py-0.5 text-[11px] font-medium text-amber-200">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
          <span>材料不足</span>
        </span>
      );
    case "conflict":
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 border border-rose-400/45 px-2.5 py-0.5 text-[11px] font-medium text-rose-200">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>口径冲突</span>
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-slate-500/20 border border-slate-400/35 px-2.5 py-0.5 text-[11px] font-medium text-slate-300">
          <HelpCircle className="w-3.5 h-3.5 shrink-0" />
          <span>材料未覆盖</span>
        </span>
      );
  }
}

export function MaterialAuditView({
  practiceCase,
  selectedClaimId,
  onSelectClaim,
  onUpdateCase,
  onStartStageWithClaim,
  onResetDemo,
  ownerId,
}: MaterialAuditViewProps) {
  const { aiConfig } = useFlowStage();
  const uiCopy = SCENARIO_UI_COPY[practiceCase.scenario];
  const slideInputRef = useRef<HTMLInputElement | null>(null);
  const reportInputRef = useRef<HTMLInputElement | null>(null);
  const chartImageInputRef = useRef<HTMLInputElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const claimCardRefs = useRef<Record<string, HTMLElement | null>>({});

  const [mobilePane, setMobilePane] = useState<"claims" | "source">("claims");
  const [tabletDrawerOpen, setTabletDrawerOpen] = useState(false);
  const [claimFilter, setClaimFilter] = useState<"all" | "needs_evidence" | "supported">("all");
  const [vlmChartLoading, setVlmChartLoading] = useState(false);
  const [vlmConflicts, setVlmConflicts] = useState<
    { severity: string; description: string }[]
  >([]);
  const [parsingStatus, setParsingStatus] = useState<{
    active: boolean;
    step: string;
    pagesFound: number;
  }>({ active: false, step: "", pagesFound: 0 });
  const [scannedNotice, setScannedNotice] = useState<{
    fileName: string;
    totalPages: number;
  } | null>(null);
  const [manualScannedText, setManualScannedText] = useState("");
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);
  const [editingAnchorClaimId, setEditingAnchorClaimId] = useState<string | null>(null);

  const activeClaim = useMemo(
    () =>
      practiceCase.claims.find((c) => c.claimId === selectedClaimId) ??
      practiceCase.claims[0] ??
      null,
    [practiceCase.claims, selectedClaimId]
  );

  const activeSlide = useMemo(
    () =>
      practiceCase.slides.find((s) => s.page === (activeClaim?.slidePage ?? 1)) ??
      practiceCase.slides[0] ??
      null,
    [practiceCase.slides, activeClaim]
  );

  const linkedAnchors = useMemo(() => {
    if (!activeClaim) return practiceCase.anchors;
    const matched = practiceCase.anchors.filter((a) =>
      activeClaim.evidenceIds.includes(a.anchorId)
    );
    return matched.length > 0 ? matched : practiceCase.anchors;
  }, [practiceCase.anchors, activeClaim]);

  const filteredClaims = useMemo(
    () =>
      practiceCase.claims.filter((c) =>
        claimFilter === "all"
          ? true
          : claimFilter === "supported"
          ? c.supportStatus === "supported"
          : c.supportStatus !== "supported"
      ),
    [practiceCase.claims, claimFilter]
  );

  const handleJumpToSlideClaim = (slidePage: number) => {
    const target = practiceCase.claims.find((c) => c.slidePage === slidePage);
    if (!target) return;
    if (
      (claimFilter === "supported" && target.supportStatus !== "supported") ||
      (claimFilter === "needs_evidence" && target.supportStatus === "supported")
    ) {
      setClaimFilter("all");
    }
    onSelectClaim(target.claimId);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        claimCardRefs.current[target.claimId]?.scrollIntoView({
          behavior: "smooth",
          block: "nearest",
        });
      });
    });
  };

  const handleCancelParse = () => {
    abortRef.current?.abort();
    setParsingStatus({ active: false, step: "", pagesFound: 0 });
    setUploadNotice("已取消当前解析，已保存材料不会重复导入。");
  };

  // Upload user slides (.pptx / .pdf / .md) -> creates or updates a real user PracticeCase (never polluted by demo docs)
  const handleUploadSlideFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setUploadNotice(null);
    setScannedNotice(null);
    setParsingStatus({
      active: true,
      step: `正在解析课件《${file.name}》…`,
      pagesFound: 0,
    });

    try {
      const work = await parseUploadedWorkFile(file, "ppt");
      const slides: PracticeSlide[] =
        work.slides && work.slides.length > 0
          ? work.slides.map((s, idx) => ({
              page: idx + 1,
              title: s.title || `第 ${idx + 1} 页`,
              bullets: s.bullets.length > 0 ? s.bullets : [s.title || "（无正文要点）"],
              accentColor: idx % 2 === 0 ? "#60a5fa" : "#e6cf98",
            }))
          : [
              {
                page: 1,
                title: file.name.replace(/\.[^.]+$/, ""),
                bullets: work.extractedText
                  .split(/\n+/)
                  .map((l) => l.trim())
                  .filter((l) => l.length >= 6)
                  .slice(0, 6),
                accentColor: "#60a5fa",
              },
            ];

      setParsingStatus({
        active: true,
        step: `已识别 ${slides.length} 页课件，正在提取高风险主张…`,
        pagesFound: slides.length,
      });

      // Keep only user-uploaded documents if already a user project; NEVER carry over demo_sample docs into user project
      const userDocs = practiceCase.isDemoSample
        ? []
        : practiceCase.documents.filter((d) => d.sourceType === "user_doc");

      const nextCase = createUserPracticeCase({
        owner: ownerId,
        title: file.name.replace(/\.[^.]+$/, ""),
        scenario: practiceCase.scenario,
        slides,
        documents: userDocs,
      });

      onUpdateCase(nextCase);
      if (nextCase.claims[0]) onSelectClaim(nextCase.claims[0].claimId);
      setUploadNotice(
        `已解析课件《${file.name}》（共 ${slides.length} 页），生成 ${nextCase.claims.length} 条主张。请继续上传对应项目报告/实验 PDF 以核对依据。`
      );
    } catch (err) {
      setUploadNotice(
        err instanceof Error ? `课件解析失败：${err.message}` : "课件解析失败"
      );
    } finally {
      setParsingStatus({ active: false, step: "", pagesFound: 0 });
    }
  };

  // Upload supporting report (.pdf via /api/rag-extract-pdf, or .md/.txt) with content-hash dedup & scanned-PDF handling
  const handleUploadReportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setUploadNotice(null);
    setScannedNotice(null);
    const controller = new AbortController();
    abortRef.current = controller;

    setParsingStatus({
      active: true,
      step: `正在逐页提取报告《${file.name}》…`,
      pagesFound: 0,
    });

    try {
      let pages: { pageNumber: number; heading?: string; text: string; confirmed?: boolean }[] = [];
      const ext = file.name.split(".").pop()?.toLowerCase() || "txt";

      if (ext === "pdf") {
        const fd = new FormData();
        fd.append("file", file);
        const res = await fetch("/api/rag-extract-pdf", {
          method: "POST",
          body: fd,
          signal: controller.signal,
        });
        const data = (await res.json()) as {
          ok?: boolean;
          isScanned?: boolean;
          totalPages?: number;
          pages?: { pageNumber: number; text: string }[];
          error?: string;
        };

        if (!res.ok || !data.ok) {
          if (data.isScanned) {
            setScannedNotice({
              fileName: file.name,
              totalPages: data.totalPages || 1,
            });
            setUploadNotice(
              `《${file.name}》识别为扫描件或纯图 PDF（共 ${data.totalPages || 1} 页），请在下方面板手工补录关键段落或上传文本版。`
            );
            return;
          }
          throw new Error(data.error || "PDF 解析失败");
        }

        pages = (data.pages ?? []).map((p) => ({
          pageNumber: p.pageNumber,
          heading: `第 ${p.pageNumber} 页`,
          text: p.text,
          confirmed: true,
        }));
      } else {
        const rawText = await file.text();
        const blocks = rawText
          .split(/\n{2,}/)
          .map((b) => b.trim())
          .filter((b) => b.length >= 6);
        pages =
          blocks.length > 0
            ? blocks.map((text, idx) => ({
                pageNumber: idx + 1,
                heading: `第 ${idx + 1} 节`,
                text,
                confirmed: true,
              }))
            : [{ pageNumber: 1, heading: "第 1 页", text: rawText.trim(), confirmed: true }];
      }

      setParsingStatus({
        active: true,
        step: `已提取 ${pages.length} 页文本，正在按内容哈希去重并核验主张…`,
        pagesFound: pages.length,
      });

      const fullText = pages.map((p) => p.text).join("\n\n");
      const hash = computeContentHash(fullText);

      // Content-hash deduplication: reuse index if identical content already uploaded
      const existingDocs = practiceCase.isDemoSample
        ? []
        : practiceCase.documents.filter((d) => d.sourceType === "user_doc");
      if (existingDocs.some((d) => d.contentHash === hash)) {
        setUploadNotice(`《${file.name}》内容哈希与已有材料一致，已自动复用现有索引，未重复导入。`);
        return;
      }

      const newDoc: PracticeDocument = {
        docId: `user-doc-${Date.now().toString(36)}`,
        title: file.name,
        format: ext === "pdf" ? "PDF" : ext === "md" ? "MD" : "TXT",
        version: "v1.0",
        contentHash: hash,
        sourceType: "user_doc",
        uploadedAt: new Date().toLocaleTimeString("zh-CN", {
          hour: "2-digit",
          minute: "2-digit",
        }),
        pages,
      };

      const nextDocs = [...existingDocs, newDoc];
      const nextAnchors = buildAnchorsFromDocuments(nextDocs);
      const nextSlides = practiceCase.slides;
      const nextClaims = auditSlidesAgainstDocuments({
        slides: nextSlides,
        documents: nextDocs,
        anchors: nextAnchors,
        isUserProject: true,
        scenario: practiceCase.scenario,
      });

      onUpdateCase({
        ...practiceCase,
        isDemoSample: false,
        owner: ownerId,
        materialVersion: `mat-${hash.slice(0, 12)}`,
        documents: nextDocs,
        anchors: nextAnchors,
        claims: nextClaims,
        updatedAt: new Date().toISOString(),
      });
      if (nextClaims[0]) onSelectClaim(nextClaims[0].claimId);
      setUploadNotice(
        `已成功导入《${file.name}》（${pages.length} 页）并重新核验 ${nextClaims.length} 条主张（示例文档已严格隔离）。`
      );
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") return;
      setUploadNotice(
        err instanceof Error ? `报告导入失败：${err.message}` : "报告导入失败"
      );
    } finally {
      setParsingStatus({ active: false, step: "", pagesFound: 0 });
      abortRef.current = null;
    }
  };

  const handleSaveManualScannedText = () => {
    const clean = manualScannedText.trim();
    if (clean.length < 10 || !scannedNotice) return;
    const hash = computeContentHash(clean);
    const newDoc: PracticeDocument = {
      docId: `user-scan-${Date.now().toString(36)}`,
      title: `${scannedNotice.fileName}（人工确认文本）`,
      format: "TXT",
      version: "v1.0-confirmed",
      contentHash: hash,
      sourceType: "user_doc",
      uploadedAt: new Date().toLocaleTimeString("zh-CN", {
        hour: "2-digit",
        minute: "2-digit",
      }),
      isScanned: true,
      pages: [{ pageNumber: 1, heading: "第 1 页 · 人工补录确认", text: clean, confirmed: true }],
    };
    const existingDocs = practiceCase.isDemoSample
      ? []
      : practiceCase.documents.filter((d) => d.sourceType === "user_doc");
    const nextDocs = [...existingDocs, newDoc];
    const nextAnchors = buildAnchorsFromDocuments(nextDocs);
    const nextClaims = auditSlidesAgainstDocuments({
      slides: practiceCase.slides,
      documents: nextDocs,
      anchors: nextAnchors,
      isUserProject: true,
      scenario: practiceCase.scenario,
    });
    onUpdateCase({
      ...practiceCase,
      isDemoSample: false,
      owner: ownerId,
      materialVersion: `mat-${hash.slice(0, 12)}`,
      documents: nextDocs,
      anchors: nextAnchors,
      claims: nextClaims,
      updatedAt: new Date().toISOString(),
    });
    setScannedNotice(null);
    setManualScannedText("");
    setUploadNotice("已保存人工确认原文并重新完成主张核验。");
  };

  const handleToggleChartConfirm = (chartId: string) => {
    onUpdateCase({
      ...practiceCase,
      charts: practiceCase.charts.map((ch) =>
        ch.chartId === chartId ? { ...ch, confirmedByUser: !ch.confirmedByUser } : ch
      ),
      updatedAt: new Date().toISOString(),
    });
  };

  // Real VLM Multimodal Chart / Scan Image Extraction & Cross-Modal Claim Verification
  const handleUploadChartImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setUploadNotice("请上传 PNG / JPG / WebP 格式的实验图表或扫描件截图。");
      return;
    }
    if (file.size > 4.5 * 1024 * 1024) {
      setUploadNotice("图表图片请控制在 4.5 MB 以内以保证快速视觉识别。");
      return;
    }

    setVlmChartLoading(true);
    setUploadNotice(null);
    setVlmConflicts([]);

    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ""));
        reader.onerror = () => reject(new Error("读取图片失败"));
        reader.readAsDataURL(file);
      });

      const currentSlidePage = activeClaim?.slidePage ?? practiceCase.slides[0]?.page ?? 1;
      const slideClaimsText = practiceCase.claims
        .filter((c) => c.slidePage === currentSlidePage)
        .map((c) => `- [P${c.slidePage}] ${c.originalText}`)
        .join("\n");

      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          task: "vision_extract_chart",
          apiKey: aiConfig.apiKey || undefined,
          baseUrl: aiConfig.baseUrl || undefined,
          model: aiConfig.model || undefined,
          allowServerFallback: true,
          imageDataUrl: dataUrl,
          chartFileName: file.name,
          slidePage: currentSlidePage,
          slideClaimsText,
        }),
      });

      const data = (await res.json()) as {
        error?: string;
        chart?: {
          title: string;
          subject: string;
          axisAndUnit: string;
          sourceLabel: string;
          extractedFields: { label: string; value: string; isMissing: boolean }[];
          ocrSummary: string;
          conflictFindings: { severity: string; description: string }[];
        };
      };

      if (!res.ok || !data.chart) {
        // Clean local fallback: create an editable chart evidence card even without VLM key
        const fallbackChartId = `chart-local-${Date.now()}`;
        const localChart = {
          chartId: fallbackChartId,
          slidePage: currentSlidePage,
          title: file.name.replace(/\.[^.]+$/, ""),
          objectName: "实验图表/扫描件（离线待核对）",
          xAxis: "请核对横轴维度",
          yAxis: "请核对纵轴指标",
          unit: "见原图",
          dataSource: `${file.name} · 离线建卡（配置支持图片的 VLM 如 Qwen2.5-VL / GPT-4o 可自动 OCR 与防冲突核对）`,
          points: [
            { label: "改进前基线", value: 0 },
            { label: "新版实测值", value: 0 },
          ],
          confirmedByUser: false,
        };
        onUpdateCase({
          ...practiceCase,
          charts: [localChart, ...practiceCase.charts],
          updatedAt: new Date().toISOString(),
        });
        setUploadNotice(
          data.error
            ? `VLM 视觉识别未完成（${data.error}），已为你生成离线图表证据核对卡。`
            : "未配置多模态视觉模型 Key，已为你生成离线图表证据核对卡。"
        );
        return;
      }

      const extracted = data.chart;
      const axisParts = extracted.axisAndUnit.split(/[/／、]/);
      const parsedPoints = extracted.extractedFields.map((f) => {
        const numMatch = f.value.match(/-?\d+(?:\.\d+)?/);
        return {
          label: f.label,
          value: f.isMissing || !numMatch ? 0 : Number(numMatch[0]),
        };
      });

      const newChartId = `chart-vlm-${Date.now()}`;
      const newChart = {
        chartId: newChartId,
        slidePage: currentSlidePage,
        title: extracted.title,
        objectName: extracted.subject,
        xAxis: axisParts[0]?.trim() || "实验分组",
        yAxis: axisParts[1]?.trim() || "核心指标",
        unit:
          extracted.axisAndUnit.match(/(?:ms|%|QPS|TPS|秒|s|KB|MB|分)/i)?.[0] ||
          "原图单位",
        dataSource: extracted.sourceLabel,
        points: parsedPoints.length > 0 ? parsedPoints : [{ label: "图内摘要", value: 0 }],
        confirmedByUser: false,
      };

      // Also index VLM OCR summary into PracticeCase documents & anchors so RAG and Judge can cite it!
      const ocrText =
        extracted.ocrSummary ||
        `${extracted.title}（${extracted.subject}）：${extracted.extractedFields
          .map((f) => `${f.label}=${f.value}`)
          .join("，")}`;
      const vlmDoc: PracticeDocument = {
        docId: `doc-vlm-${Date.now()}`,
        title: `[VLM 图表提取] ${file.name}`,
        format: "TXT",
        version: "vlm-v1",
        sourceType: "user_doc",
        contentHash: computeContentHash(ocrText),
        pages: [{ pageNumber: currentSlidePage, text: ocrText }],
        uploadedAt: new Date().toISOString(),
      };
      const mergedDocs = [vlmDoc, ...practiceCase.documents];
      const nextAnchors = buildAnchorsFromDocuments(mergedDocs);
      const nextClaims = auditSlidesAgainstDocuments({
        slides: practiceCase.slides,
        documents: mergedDocs,
        anchors: nextAnchors,
        isUserProject: !practiceCase.isDemoSample,
        scenario: practiceCase.scenario,
      });

      setVlmConflicts(extracted.conflictFindings || []);
      onUpdateCase({
        ...practiceCase,
        documents: mergedDocs,
        anchors: nextAnchors,
        claims: nextClaims,
        charts: [newChart, ...practiceCase.charts],
        updatedAt: new Date().toISOString(),
      });

      setUploadNotice(
        `多模态 VLM 已提取《${file.name}》中的 ${extracted.extractedFields.length} 项图表字段并写入 RAG 证据锚点${
          extracted.conflictFindings.length > 0
            ? `，检测到 ${extracted.conflictFindings.length} 处图文口径提醒！`
            : "。"
        }`
      );
    } catch (err) {
      setUploadNotice(
        err instanceof Error ? `图表识别异常：${err.message}` : "图表识别失败，请重试。"
      );
    } finally {
      setVlmChartLoading(false);
    }
  };

  const handleToggleClaimAnchor = (claimId: string, anchorId: string) => {
    onUpdateCase({
      ...practiceCase,
      claims: practiceCase.claims.map((c) => {
        if (c.claimId !== claimId) return c;
        const exists = c.evidenceIds.includes(anchorId);
        const nextIds = exists
          ? c.evidenceIds.filter((id) => id !== anchorId)
          : [...c.evidenceIds, anchorId];
        return {
          ...c,
          evidenceIds: nextIds,
          manualOverride: true,
          supportStatus:
            nextIds.length === 0
              ? "uncovered"
              : c.missingFields.length > 0
              ? "partial"
              : "supported",
        };
      }),
      updatedAt: new Date().toISOString(),
    });
  };

  return (
    <div className="space-y-4">
      {/* Top Bar: Scenario Switcher + Upload Actions + Demo Badge */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.1] bg-[#101522]/85 p-3.5 sm:p-4 backdrop-blur-xl">
        <div className="flex flex-wrap items-center gap-2.5 min-w-0">
          {practiceCase.isDemoSample ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/18 border border-amber-400/40 px-3 py-1 text-xs font-semibold text-amber-200">
              <span>示例</span>
              <span className="text-amber-100/80 font-normal">不计入个人成绩</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-400/35 px-3 py-1 text-xs font-semibold text-emerald-200">
              <FileCheck2 className="w-3.5 h-3.5" />
              <span>本人项目材料（已隔离示例文档）</span>
            </span>
          )}
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-semibold text-white truncate">
              {practiceCase.title}
            </h2>
            <p className="text-[11px] text-[#a5a6a1] truncate">
              角色：{practiceCase.roleTitle} · 版本 {practiceCase.materialVersion}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={slideInputRef}
            type="file"
            accept=".pptx,.pdf,.md,.txt,.docx"
            className="hidden"
            onChange={handleUploadSlideFile}
          />
          <input
            ref={reportInputRef}
            type="file"
            accept=".pdf,.md,.txt"
            className="hidden"
            onChange={handleUploadReportFile}
          />

          <Button
            variant="outline"
            size="sm"
            className="min-h-[44px]"
            onClick={() => slideInputRef.current?.click()}
          >
            <Upload className="w-4 h-4" />
            <span>{uiCopy.primaryUploadLabel}</span>
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="min-h-[44px]"
            onClick={() => reportInputRef.current?.click()}
          >
            <FileText className="w-4 h-4" />
            <span>{uiCopy.secondaryUploadLabel}</span>
          </Button>
          {practiceCase.isDemoSample && onResetDemo && (
            <Button
              variant="ghost"
              size="sm"
              className="min-h-[44px]"
              onClick={onResetDemo}
            >
              <RotateCcw className="w-4 h-4" />
              <span>重置此样例副本</span>
            </Button>
          )}
        </div>
      </div>

      {/* Parsing Progress / Scanned PDF Confirmation / Upload Notice */}
      {parsingStatus.active && (
        <div
          role="status"
          aria-live="polite"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-sky-400/35 bg-sky-500/12 px-4 py-3 text-xs text-sky-100"
        >
          <div className="flex items-center gap-2.5">
            <Loader2 className="w-4 h-4 animate-spin text-sky-300" />
            <span>{parsingStatus.step}</span>
            {parsingStatus.pagesFound > 0 && (
              <span className="font-mono text-sky-200">
                已识别 {parsingStatus.pagesFound} 页
              </span>
            )}
          </div>
          <Button variant="ghost" size="sm" onClick={handleCancelParse}>
            <X className="w-3.5 h-3.5" />
            <span>取消解析</span>
          </Button>
        </div>
      )}

      {uploadNotice && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#e6cf98]/30 bg-[#e6cf98]/10 px-4 py-2.5 text-xs text-[#f4e8c8]">
          <span>{uploadNotice}</span>
          <button
            type="button"
            onClick={() => setUploadNotice(null)}
            className="p-1 text-[#e6cf98] hover:text-white cursor-pointer"
            aria-label="关闭提示"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {scannedNotice && (
        <div className="rounded-2xl border border-amber-400/40 bg-amber-500/10 p-4 space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-200">
            <AlertTriangle className="w-4 h-4" />
            <span>
              扫描件需确认：《{scannedNotice.fileName}》未提取到可检索文字（共{" "}
              {scannedNotice.totalPages} 页）
            </span>
          </div>
          <p className="text-xs text-amber-100/80">
            其他已解析页面仍可正常使用；请在此手工粘贴该页关键实验条件与数据原文并确认入库：
          </p>
          <textarea
            value={manualScannedText}
            onChange={(e) => setManualScannedText(e.target.value)}
            rows={3}
            placeholder="例如：第 3 页测试条件（4C8G 容器、200 并发、预热 60 秒）：新版平均耗时 70 ms，尚未测量改进前基线。"
            className="w-full rounded-xl border border-white/15 bg-[#0a0e18] px-3 py-2 text-xs text-white outline-none focus:border-[#e6cf98]"
          />
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              className="min-h-[44px]"
              onClick={handleSaveManualScannedText}
            >
              确认补录并重新体检
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="min-h-[44px]"
              onClick={() => setScannedNotice(null)}
            >
              暂不补录
            </Button>
          </div>
        </div>
      )}

      {/* Mobile Tab Switcher (390px: 主张 / 原文, preserves selected claim) */}
      <div className="flex items-center justify-between gap-2 lg:hidden">
        <div className="inline-flex w-full rounded-2xl bg-white/[0.05] border border-white/10 p-1">
          <button
            type="button"
            onClick={() => setMobilePane("claims")}
            className={cn(
              "flex-1 min-h-[44px] rounded-xl text-xs font-semibold transition-colors cursor-pointer",
              mobilePane === "claims"
                ? "bg-[#e6cf98] text-[#141516]"
                : "text-[#c8c9c4]"
            )}
          >
            主张体检表 ({practiceCase.claims.length})
          </button>
          <button
            type="button"
            onClick={() => setMobilePane("source")}
            className={cn(
              "flex-1 min-h-[44px] rounded-xl text-xs font-semibold transition-colors cursor-pointer",
              mobilePane === "source"
                ? "bg-[#e6cf98] text-[#141516]"
                : "text-[#c8c9c4]"
            )}
          >
            课件与报告原文 ({practiceCase.anchors.length})
          </button>
        </div>
      </div>

      {/* Tablet Source Drawer Toggle (768-1279px) */}
      <div className="hidden lg:flex xl:hidden justify-end">
        <Button
          variant="outline"
          size="sm"
          className="min-h-[44px]"
          onClick={() => setTabletDrawerOpen((o) => !o)}
        >
          <FileText className="w-4 h-4" />
          <span>{tabletDrawerOpen ? "收起原文侧栏" : "展开原文侧栏"}</span>
        </Button>
      </div>

      {/* Main Responsive 3-Column Workbench (1440px: Sticky Left | Independent-Scroll Center | Sticky Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left Column: Materials & Confirmable Chart Evidence */}
        <div
          className={cn(
            "lg:col-span-3 space-y-3 lg:sticky lg:top-20 lg:max-h-[calc(100vh-104px)] lg:overflow-y-auto fs-scroll lg:pr-0.5",
            mobilePane === "source" ? "block" : "hidden lg:block"
          )}
        >
          <div className="rounded-2xl border border-white/[0.1] bg-[#0f1421]/85 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-[#e6cf98] flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5" />
                <span>本场材料清单</span>
              </h3>
              <span className="text-[11px] text-[#a5a6a1]">
                {practiceCase.slides.length} 页课件 · {practiceCase.documents.length} 份报告
              </span>
            </div>

            <div className="space-y-2">
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-2.5">
                <div className="text-xs font-medium text-white">
                  {uiCopy.materialCardLabel}
                </div>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {practiceCase.slides.map((s) => {
                    const hasP0 = practiceCase.claims.some(
                      (c) => c.slidePage === s.page && c.priority === "P0"
                    );
                    const isCurrent = activeSlide?.page === s.page;
                    return (
                      <button
                        key={s.page}
                        type="button"
                        onClick={() => handleJumpToSlideClaim(s.page)}
                        className={cn(
                          "min-h-[34px] min-w-[34px] rounded-lg border px-2 text-[11px] font-mono transition-all cursor-pointer",
                          isCurrent
                            ? "border-[#e6cf98] bg-[#e6cf98]/20 text-[#f5e7be] font-bold"
                            : hasP0
                            ? "border-amber-400/45 bg-amber-500/12 text-amber-200"
                            : "border-white/10 bg-white/[0.03] text-[#c8c9c4] hover:border-white/25"
                        )}
                      >
                        P{s.page}
                      </button>
                    );
                  })}
                </div>
              </div>

              {practiceCase.documents.map((doc) => (
                <div
                  key={doc.docId}
                  className="rounded-xl border border-white/10 bg-white/[0.03] p-2.5 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-white truncate">{doc.title}</span>
                    <span className="shrink-0 rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px] text-[#e6cf98]">
                      {doc.format}
                    </span>
                  </div>
                  <div className="text-[11px] text-[#a5a6a1] flex items-center justify-between">
                    <span>
                      {doc.sourceType === "demo_sample" ? "示例材料" : "用户上传"} ·{" "}
                      {doc.pages.length} 页
                    </span>
                    <span className="font-mono text-[10px]">
                      {doc.contentHash.slice(0, 12)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Multimodal VLM Chart & Scan Evidence Extraction Card */}
          <div className="rounded-2xl border border-white/[0.1] bg-[#0f1421]/85 p-4 space-y-2.5">
            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-sky-300 flex items-center gap-1.5">
                <BarChart3 className="w-3.5 h-3.5 shrink-0" />
                <span>多模态图表 / 扫描件视觉提取</span>
              </h3>
              <input
                ref={chartImageInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleUploadChartImage}
                className="hidden"
              />
              <button
                type="button"
                disabled={vlmChartLoading}
                onClick={() => chartImageInputRef.current?.click()}
                className="w-full min-h-[38px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-sky-400/35 bg-sky-500/12 hover:bg-sky-500/20 px-3 py-1.5 text-xs font-medium text-sky-200 cursor-pointer transition-colors disabled:opacity-50"
              >
                {vlmChartLoading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                ) : (
                  <ImagePlus className="w-3.5 h-3.5 shrink-0" />
                )}
                <span>
                  {vlmChartLoading ? "VLM 视觉识别中…" : "上传实验图表 / 扫描件截图"}
                </span>
              </button>
            </div>

            {vlmConflicts.length > 0 && (
              <div className="rounded-xl border border-rose-400/40 bg-rose-500/12 p-2.5 space-y-1 text-[11px] text-rose-100">
                <div className="font-semibold flex items-center gap-1 text-rose-200">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>VLM 图文数值比对发现潜在冲突</span>
                </div>
                {vlmConflicts.map((cf, idx) => (
                  <div key={idx} className="leading-relaxed">
                    • {cf.description}
                  </div>
                ))}
              </div>
            )}

            {practiceCase.charts.length === 0 ? (
              <div className="rounded-xl border border-dashed border-white/12 bg-white/[0.02] p-3 text-[11px] text-[#a5a6a1] leading-relaxed">
                上传实验折线图、对比柱状图或扫描件截图，VLM 将自动抽取坐标轴与数值、检查与 PPT 文案是否冲突并写入 RAG 证据库。
              </div>
            ) : (
              practiceCase.charts.map((chart) => (
                <div
                  key={chart.chartId}
                  className="rounded-xl border border-white/10 bg-white/[0.03] p-3 space-y-2 text-[11px]"
                >
                  <div className="font-semibold text-white">
                    Slide {chart.slidePage} · {chart.title}
                  </div>
                  <div className="text-[#c8c9c4] space-y-0.5">
                    <div>对象：{chart.objectName}</div>
                    <div>
                      坐标轴：{chart.xAxis} / {chart.yAxis}（单位：{chart.unit}）
                    </div>
                    <div className="text-[#a5a6a1]">来源：{chart.dataSource}</div>
                  </div>
                  <div className="space-y-1 pt-1">
                    {chart.points.map((pt) => (
                      <div
                        key={pt.label}
                        className="flex items-center justify-between gap-2 text-[11px]"
                      >
                        <span className="text-[#c8c9c4]">{pt.label}</span>
                        <span
                          className={cn(
                            "font-mono",
                            pt.value === 0 ? "text-amber-300" : "text-emerald-300"
                          )}
                        >
                          {pt.value === 0 ? "未测（缺基线）" : `${pt.value} ${chart.unit}`}
                        </span>
                      </div>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleChartConfirm(chart.chartId)}
                    className={cn(
                      "w-full min-h-[40px] rounded-xl border text-xs font-semibold transition-all cursor-pointer",
                      chart.confirmedByUser
                        ? "border-emerald-400/45 bg-emerald-500/15 text-emerald-200"
                        : "border-[#e6cf98]/40 bg-[#e6cf98]/12 text-[#f4e5bc] hover:bg-[#e6cf98]/20"
                    )}
                  >
                    {chart.confirmedByUser
                      ? "已确认图表坐标与口径（可作为证据）"
                      : "确认图表字段无误并纳入证据"}
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Center Column: Priority-Sorted Claim Audit Table with Independent Scroll Container */}
        <div
          className={cn(
            "space-y-3",
            tabletDrawerOpen ? "lg:col-span-5 xl:col-span-5" : "lg:col-span-9 xl:col-span-5",
            mobilePane === "claims" ? "block" : "hidden lg:block"
          )}
        >
          <div className="rounded-2xl border border-white/[0.1] bg-[#0f1421]/85 p-4 flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
              <div>
                <h3 className="text-sm font-semibold text-white">
                  {uiCopy.auditTableTitle}
                </h3>
                <p className="text-[11px] text-[#a5a6a1] mt-0.5">
                  {uiCopy.auditTableSubtitle}
                </p>
              </div>
              {activeClaim && (
                <Button
                  size="sm"
                  className="min-h-[40px]"
                  onClick={() => onStartStageWithClaim(activeClaim)}
                >
                  <Play className="w-4 h-4" />
                  <span>带此主张上台演练</span>
                </Button>
              )}
            </div>

            {/* Compact Filter Bar + Scroll Count Hint */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-white/[0.08] shrink-0">
              <div className="inline-flex items-center gap-1 rounded-xl bg-black/30 border border-white/10 p-0.5 text-[11px]">
                {(
                  [
                    { id: "all", label: `全部 (${practiceCase.claims.length})` },
                    {
                      id: "needs_evidence",
                      label: `待补证 (${
                        practiceCase.claims.filter((c) => c.supportStatus !== "supported")
                          .length
                      })`,
                    },
                    {
                      id: "supported",
                      label: `已支持 (${
                        practiceCase.claims.filter((c) => c.supportStatus === "supported")
                          .length
                      })`,
                    },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setClaimFilter(tab.id)}
                    className={cn(
                      "rounded-lg px-2.5 py-1 font-medium transition-colors cursor-pointer",
                      claimFilter === tab.id
                        ? "bg-[#e6cf98] text-[#141516] font-semibold"
                        : "text-[#b8bbc2] hover:text-white"
                    )}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
              <span className="text-[11px] text-[#8f95a3]">
                面板内独立滚动 · 右侧实时联动
              </span>
            </div>

            <div className="space-y-2.5 lg:max-h-[clamp(380px,calc(100vh-280px),680px)] lg:overflow-y-auto fs-scroll lg:pr-1.5">
              {filteredClaims.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-white/15 bg-white/[0.02] p-6 text-center space-y-2.5">
                  <p className="text-xs text-[#c8c9c4]">
                    {claimFilter === "supported"
                      ? "当前还没有被报告原文完全支持的主张，上传项目报告/实验 PDF 后会自动完成核验。"
                      : "当前筛选条件下没有待补证主张。"}
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setClaimFilter("all")}
                    >
                      查看全部 ({practiceCase.claims.length})
                    </Button>
                    {claimFilter === "supported" && (
                      <Button
                        size="sm"
                        onClick={() => reportInputRef.current?.click()}
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>上传支撑报告</span>
                      </Button>
                    )}
                  </div>
                </div>
              ) : (
                filteredClaims.map((claim) => {
                  const isSelected = activeClaim?.claimId === claim.claimId;
                  const isEditingAnchors = editingAnchorClaimId === claim.claimId;
                  return (
                    <article
                      key={claim.claimId}
                      ref={(el) => {
                        claimCardRefs.current[claim.claimId] = el;
                      }}
                      onClick={() => onSelectClaim(claim.claimId)}
                      className={cn(
                        "rounded-2xl border p-3.5 transition-all cursor-pointer",
                        isSelected
                          ? "border-[#e6cf98]/60 bg-[#e6cf98]/[0.08] shadow-[0_8px_28px_rgba(0,0,0,0.35)]"
                          : "border-white/[0.09] bg-white/[0.025] hover:border-white/20 hover:bg-white/[0.045]"
                      )}
                    >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className={cn(
                            "rounded-md px-2 py-0.5 font-mono text-[10px] font-bold",
                            claim.priority === "P0"
                              ? "bg-amber-500/25 text-amber-200 border border-amber-400/40"
                              : claim.priority === "P1"
                              ? "bg-sky-500/20 text-sky-200 border border-sky-400/35"
                              : "bg-emerald-500/15 text-emerald-200 border border-emerald-400/30"
                          )}
                        >
                          {claim.priority} · 课件 P{claim.slidePage}
                        </span>
                        <StatusPill status={claim.supportStatus} />
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditingAnchorClaimId(
                            isEditingAnchors ? null : claim.claimId
                          );
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-white/12 bg-white/[0.04] px-2.5 py-1 text-[11px] text-[#d6d7d2] hover:text-white hover:border-[#e6cf98]/40 cursor-pointer"
                      >
                        <Link2 className="w-3 h-3" />
                        <span>手工调整证据</span>
                      </button>
                    </div>

                    <p className="mt-2 text-xs sm:text-[13px] font-medium text-white leading-relaxed">
                      「{claim.originalText}」
                    </p>

                    {claim.missingFields.length > 0 && (
                      <div className="mt-2 rounded-xl border border-amber-400/25 bg-amber-500/10 px-2.5 py-1.5 text-[11px] text-amber-100">
                        <span className="font-semibold text-amber-300">证据缺口：</span>
                        {claim.missingFields.join("；")}
                      </div>
                    )}

                    <div className="mt-2 text-[11px] text-[#c8c9c4]">
                      <span className="text-[#e6cf98] font-medium">
                        {uiCopy.roleTitle}可能追问：
                      </span>
                      {claim.likelyJudgeQuestion}
                    </div>

                    {isEditingAnchors && practiceCase.anchors.length > 0 && (
                      <div
                        className="mt-3 pt-2.5 border-t border-white/10 space-y-1.5"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="text-[11px] font-medium text-[#e6cf98]">
                          勾选关联的原文页码锚点：
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {practiceCase.anchors.map((anc) => {
                            const checked = claim.evidenceIds.includes(anc.anchorId);
                            return (
                              <button
                                key={anc.anchorId}
                                type="button"
                                onClick={() =>
                                  handleToggleClaimAnchor(claim.claimId, anc.anchorId)
                                }
                                className={cn(
                                  "min-h-[34px] rounded-lg border px-2.5 text-[11px] transition-colors cursor-pointer",
                                  checked
                                    ? "border-emerald-400/50 bg-emerald-500/20 text-emerald-100"
                                    : "border-white/12 bg-white/[0.03] text-[#a5a6a1]"
                                )}
                              >
                                {checked ? "✓ " : "+ "}
                                {anc.docTitle} P{anc.pageOrSlide}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/[0.07]">
                      <span className="text-[11px] text-[#a5a6a1]">
                        关联依据：{claim.evidenceIds.length} 处原文锚点
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onStartStageWithClaim(claim);
                        }}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[#e6cf98] px-3.5 text-xs font-semibold text-[#141516] hover:bg-[#f0ddad] transition-colors cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5" />
                        <span>就这题开练</span>
                      </button>
                    </div>
                  </article>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Synchronized Sticky Slide Preview + Source Document Original Viewer */}
        <div
          className={cn(
            "space-y-3 lg:sticky lg:top-20 lg:max-h-[calc(100vh-104px)] lg:overflow-y-auto fs-scroll lg:pr-0.5",
            tabletDrawerOpen
              ? "lg:col-span-4 xl:col-span-4 block"
              : "hidden xl:block xl:col-span-4",
            mobilePane === "source" && "!block"
          )}
        >
          {activeSlide && (
            <SlidePreviewCard
              slide={activeSlide}
              totalSlides={practiceCase.slides.length}
              highlightedClaim={activeClaim}
              isDemoSample={practiceCase.isDemoSample}
              compact
            />
          )}

          <div className="rounded-2xl border border-white/[0.1] bg-[#0f1421]/85 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold text-[#e6cf98] flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5" />
                <span>报告原文定位（可核对依据）</span>
              </h3>
              <span className="text-[11px] text-[#a5a6a1]">
                命中 {linkedAnchors.length} 处锚点
              </span>
            </div>

            {linkedAnchors.length === 0 ? (
              <div className="rounded-xl border border-dashed border-white/15 p-4 text-xs text-[#a5a6a1] space-y-2">
                <p>尚未上传支撑报告，当前主张无法自动核对原文。</p>
                <Button
                  variant="outline"
                  size="sm"
                  className="min-h-[44px]"
                  onClick={() => reportInputRef.current?.click()}
                >
                  <Upload className="w-4 h-4" />
                  <span>立即上传 PDF / Markdown 报告</span>
                </Button>
              </div>
            ) : (
              <div className="space-y-2.5 max-h-[380px] overflow-y-auto fs-scroll pr-1">
                {linkedAnchors.map((anc) => (
                  <div
                    key={anc.anchorId}
                    className="rounded-xl border border-[#e6cf98]/30 bg-[#151c2d]/90 p-3 space-y-1.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <span className="font-semibold text-white">
                        {anc.docTitle} · 第 {anc.pageOrSlide} 页
                      </span>
                      <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px] text-[#e6cf98]">
                        {anc.anchorId}
                      </span>
                    </div>
                    <p className="text-xs text-[#e2e4e8] leading-relaxed whitespace-pre-wrap">
                      {anc.excerpt}
                    </p>
                    {anc.externalUrl && (
                      <a
                        href={anc.externalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] text-[#e6cf98] hover:underline pt-1"
                      >
                        <span>核对官方原公告链接 →</span>
                      </a>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
