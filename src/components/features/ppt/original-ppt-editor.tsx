"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Cpu,
  Download,
  Loader2,
  Radio,
  RefreshCw,
  Save,
  Sparkles,
  Wand2,
  CheckCircle2,
  Layers,
  Scissors,
  MessageSquareText,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { RealPptTemplate } from "@/data/real-ppt-templates";
import { useFlowStage } from "@/lib/flowstage-store";

interface ShapeSlot {
  shapePath: string;
  shapeName?: string;
  text: string;
  fontSize: number;
  maxChars: number;
  roleHint?: string;
}

interface SlideSlots {
  slideIndex: number;
  role?: string;
  shapes: ShapeSlot[];
}

interface OriginalPptEditorProps {
  template: RealPptTemplate;
  initialTopic?: string;
  autoRunAi?: boolean;
  onBack: () => void;
}

const ROLE_LABELS: Record<string, string> = {
  cover: "封面",
  toc: "目录",
  divider: "章节",
  content: "内容",
  closing: "致谢",
  visual_only: "纯图",
};

export function OriginalPptEditor({
  template,
  initialTopic = "",
  autoRunAi = false,
  onBack,
}: OriginalPptEditorProps) {
  const router = useRouter();
  const {
    resume,
    aiConfig,
    hasAiAccess,
    setAiConfigOpen,
    addCustomWork,
    setSelectedWorkId,
    triggerToast,
  } = useFlowStage();

  const [loadingInspect, setLoadingInspect] = useState(true);
  const [blueprintReady, setBlueprintReady] = useState(false);
  const [slides, setSlides] = useState<SlideSlots[]>([]);
  const [totalSlides, setTotalSlides] = useState(template.slideCount);
  const [selectedSlideIndices, setSelectedSlideIndices] = useState<number[]>([]);
  const [trimUnselected, setTrimUnselected] = useState(true);
  const [activeSlideIndex, setActiveSlideIndex] = useState(1);

  // Live edited session URLs
  const [sessionId, setSessionId] = useState<string>("");
  const [pdfUrl, setPdfUrl] = useState<string>(
    `/ppt-templates/pdfs/${template.id}.pdf`
  );
  const [pptxUrl, setPptxUrl] = useState<string>(template.downloadUrl);
  const [pdfVersion, setPdfVersion] = useState<number>(1);
  const [finalSlideCount, setFinalSlideCount] = useState<number>(template.slideCount);
  const [isTrimmedOutput, setIsTrimmedOutput] = useState(false);

  // Draft values keyed by `${slideIndex}:${shapePath}` & per-slide speaker notes
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [speakerNotes, setSpeakerNotes] = useState<Record<string, string>>({});
  const [dirtyKeys, setDirtyKeys] = useState<Set<string>>(new Set());
  const [applying, setApplying] = useState(false);

  // AI Director inputs
  const [topic, setTopic] = useState(initialTopic);
  const [extraInstruction, setExtraInstruction] = useState("");
  const [rewriting, setRewriting] = useState(false);
  const [aiSummary, setAiSummary] = useState("");
  const [autoTriggered, setAutoTriggered] = useState(false);

  // Load 0ms pre-analyzed blueprint first (fallback to inspect if missing)
  useEffect(() => {
    let cancelled = false;
    setLoadingInspect(true);
    fetch("/api/ppt-edit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "inspect",
        templateId: template.id,
      }),
    })
      .then((r) => r.json())
      .then((data) => {
        if (cancelled) return;
        if (Array.isArray(data.slides)) {
          const loadedSlides = data.slides as SlideSlots[];
          setSlides(loadedSlides);
          setTotalSlides(data.totalSlides || loadedSlides.length);
          setFinalSlideCount(data.totalSlides || loadedSlides.length);
          setBlueprintReady(data.source === "preanalyzed-blueprint");

          const rec =
            Array.isArray(data.recommendedSlideIndices) &&
            data.recommendedSlideIndices.length > 0
              ? (data.recommendedSlideIndices as number[])
              : loadedSlides.slice(0, 9).map((s) => s.slideIndex);
          setSelectedSlideIndices(rec);
          setActiveSlideIndex(rec[0] || 1);

          const initDrafts: Record<string, string> = {};
          for (const s of loadedSlides) {
            for (const sh of s.shapes) {
              initDrafts[`${s.slideIndex}:${sh.shapePath}`] = sh.text;
            }
          }
          setDrafts(initDrafts);
          if (data.pdfUrl) setPdfUrl(data.pdfUrl);
          if (data.pptxUrl) setPptxUrl(data.pptxUrl);
        } else {
          triggerToast(data.error || "解析原版 PPT 蓝图失败");
        }
      })
      .catch(() => {
        if (!cancelled) triggerToast("无法读取原版 PPT 蓝图结构");
      })
      .finally(() => {
        if (!cancelled) setLoadingInspect(false);
      });

    return () => {
      cancelled = true;
    };
  }, [template.id, triggerToast]);

  const sortedSelectedSlides = useMemo(
    () => [...selectedSlideIndices].sort((a, b) => a - b),
    [selectedSlideIndices]
  );

  // Compute the displayed page number in the PDF (if trimmed, map original slideIndex -> 1..K)
  const pdfDisplayPage = useMemo(() => {
    if (!isTrimmedOutput) return activeSlideIndex;
    const pos = sortedSelectedSlides.indexOf(activeSlideIndex);
    return pos >= 0 ? pos + 1 : 1;
  }, [isTrimmedOutput, sortedSelectedSlides, activeSlideIndex]);

  const applyEditsToRealPpt = useCallback(
    async (params: {
      edits: { slideIndex: number; shapePath: string; shapeName?: string; newText: string }[];
      keepSlides?: number[];
      notes?: Record<string, string>;
    }) => {
      if (params.edits.length === 0) return false;
      setApplying(true);
      try {
        const res = await fetch("/api/ppt-edit", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "apply",
            templateId: template.id,
            sessionId: sessionId || undefined,
            edits: params.edits,
            keepSlides: params.keepSlides,
            speakerNotes: params.notes,
          }),
        });
        const data = await res.json();
        if (!res.ok || !data.ok) {
          triggerToast(data.error || "写入原版 PPT 失败");
          return false;
        }
        setSessionId(data.sessionId);
        setPdfUrl(data.pdfUrl);
        setPptxUrl(data.pptxUrl);
        setPdfVersion(data.version || Date.now());
        setFinalSlideCount(data.finalSlides || totalSlides);
        setIsTrimmedOutput(Boolean(params.keepSlides && params.keepSlides.length > 0));
        setDirtyKeys(new Set());
        triggerToast(
          data.trimmed > 0
            ? `已精准写入 ${data.applied} 处槽位、自动裁剪 ${data.trimmed} 页废页（成稿 ${data.finalSlides} 页）并嵌入答辩逐字稿！`
            : `已直接写入原版 PPT（更新 ${data.applied} 处文本框）并刷新 1:1 预览！`
        );
        return true;
      } catch {
        triggerToast("调用本机 PowerPoint 写入失败，请重试");
        return false;
      } finally {
        setApplying(false);
      }
    },
    [template.id, sessionId, totalSlides, triggerToast]
  );

  // Blueprint-Driven LLM Content Director
  const handleAiBlueprintFill = useCallback(
    async (onlySlideIndex?: number) => {
      if (!hasAiAccess) {
        setAiConfigOpen(true);
        triggerToast("请先在右上角填入您的 API Key，即可启动大模型蓝图填充");
        return;
      }
      if (slides.length === 0) {
        triggerToast("模板蓝图尚未加载完成，请稍候");
        return;
      }
      const userTopic =
        topic.trim() || `${resume.name || "个人"} · ${resume.targetRole || "项目"} 竞赛答辩汇报`;
      const keepIndices = onlySlideIndex
        ? [onlySlideIndex]
        : sortedSelectedSlides.length > 0
        ? sortedSelectedSlides
        : slides.slice(0, 9).map((s) => s.slideIndex);

      setRewriting(true);
      try {
        const resumeSummary = `姓名：${resume.name || "未填"}，院校专业：${resume.education.school} ${resume.education.major}，意向：${resume.targetRole}，核心项目：${resume.projects
          .map((p) => `${p.name}（${p.role}）：${p.highlights.slice(0, 2).join("；")}`)
          .join(" | ")}`;

        const res = await fetch("/api/ai", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            task: "ppt_blueprint_fill",
            apiKey: aiConfig.apiKey,
            baseUrl: aiConfig.baseUrl,
            model: aiConfig.model,
            allowServerFallback: true,
            topic: userTopic,
            templateTitle: template.title,
            category: template.category,
            instruction: extraInstruction.trim(),
            slidesSkeleton: slides,
            keepSlideIndices: keepIndices,
            resumeSummary,
          }),
        });
        const data = await res.json();
        if (!res.ok || !Array.isArray(data.edits) || data.edits.length === 0) {
          triggerToast(data.error || "大模型未返回有效蓝图内容，请重试");
          return;
        }

        const validEdits = (
          data.edits as {
            slideIndex: number;
            shapePath: string;
            shapeName?: string;
            newText: string;
          }[]
        ).filter(
          (e) =>
            typeof e.slideIndex === "number" &&
            typeof e.shapePath === "string" &&
            typeof e.newText === "string"
        );

        const nextNotes: Record<string, string> = {
          ...speakerNotes,
          ...(data.speakerNotes && typeof data.speakerNotes === "object"
            ? (data.speakerNotes as Record<string, string>)
            : {}),
        };
        setSpeakerNotes(nextNotes);
        if (data.summary) setAiSummary(String(data.summary));

        setDrafts((prev) => {
          const next = { ...prev };
          for (const ed of validEdits) {
            next[`${ed.slideIndex}:${ed.shapePath}`] = ed.newText;
          }
          return next;
        });

        await applyEditsToRealPpt({
          edits: validEdits,
          keepSlides: !onlySlideIndex && trimUnselected ? keepIndices : undefined,
          notes: nextNotes,
        });
      } catch {
        triggerToast("大模型蓝图改写请求失败，请检查网络或 API Key");
      } finally {
        setRewriting(false);
      }
    },
    [
      aiConfig,
      hasAiAccess,
      setAiConfigOpen,
      slides,
      topic,
      resume,
      sortedSelectedSlides,
      template.title,
      template.category,
      extraInstruction,
      speakerNotes,
      trimUnselected,
      applyEditsToRealPpt,
      triggerToast,
    ]
  );

  useEffect(() => {
    if (autoRunAi && !autoTriggered && !loadingInspect && slides.length > 0) {
      setAutoTriggered(true);
      void handleAiBlueprintFill();
    }
  }, [autoRunAi, autoTriggered, loadingInspect, slides.length, handleAiBlueprintFill]);

  const toggleSlideSelection = (idx: number) => {
    setSelectedSlideIndices((prev) => {
      if (prev.includes(idx)) {
        if (prev.length <= 2) {
          triggerToast("至少保留 2 页幻灯片");
          return prev;
        }
        return prev.filter((x) => x !== idx);
      }
      return [...prev, idx].sort((a, b) => a - b);
    });
  };

  const handleSaveManualEdits = async () => {
    // Re-apply full edited set cleanly from drafts (so trimmed slides stay consistent!)
    const targetSlides = trimUnselected && isTrimmedOutput ? sortedSelectedSlides : slides.map((s) => s.slideIndex);
    const edits: { slideIndex: number; shapePath: string; shapeName?: string; newText: string }[] = [];
    for (const s of slides) {
      if (!targetSlides.includes(s.slideIndex)) continue;
      for (const sh of s.shapes) {
        const key = `${s.slideIndex}:${sh.shapePath}`;
        if (dirtyKeys.has(key) || drafts[key] !== sh.text) {
          edits.push({
            slideIndex: s.slideIndex,
            shapePath: sh.shapePath,
            shapeName: sh.shapeName,
            newText: drafts[key] ?? sh.text,
          });
        }
      }
    }
    if (edits.length === 0) {
      triggerToast("当前没有待保存的文字改动");
      return;
    }
    await applyEditsToRealPpt({
      edits,
      keepSlides: trimUnselected && isTrimmedOutput ? sortedSelectedSlides : undefined,
      notes: speakerNotes,
    });
  };

  const withVersion = (url: string) =>
    `${url}${url.includes("?") ? "&" : "?"}v=${pdfVersion}`;

  const handleSendEditedToStage = () => {
    const workId = `work-edited-ppt-${Date.now()}`;
    const targetIndices = isTrimmedOutput
      ? sortedSelectedSlides
      : slides.map((s) => s.slideIndex);
    const slidesSummary = slides
      .filter((s) => targetIndices.includes(s.slideIndex))
      .map((s, orderIdx) => {
        const note = speakerNotes[String(s.slideIndex)];
        const bulletsFromShapes = s.shapes
          .slice(1, 5)
          .map((sh) => (drafts[`${s.slideIndex}:${sh.shapePath}`] ?? sh.text).trim())
          .filter(Boolean);
        return {
          title:
            (drafts[`${s.slideIndex}:${s.shapes[0]?.shapePath}`] ?? s.shapes[0]?.text) ||
            `${template.title} · 第 ${orderIdx + 1} 页`,
          bullets: note
            ? [note, ...bulletsFromShapes.slice(0, 2)]
            : bulletsFromShapes.length > 0
            ? bulletsFromShapes
            : ["结合当前页要点完成答辩讲解"],
          budgetSeconds: orderIdx === 0 ? 40 : 55,
        };
      });

    addCustomWork({
      id: workId,
      category: "ppt",
      title: topic.trim() ? `${topic.trim()}（蓝图精修版）` : `${template.title}（精修版）`,
      subtitle: `${template.category} · 原版蓝图精准成稿 (${slidesSummary.length} 页 · 含演讲逐字稿)`,
      source: "uploaded",
      fileName: `${(topic.trim() || template.title).slice(0, 24)}-精修版.pptx`,
      fileFormat: "PPTX",
      updatedAt: "蓝图精准成稿",
      pdfDataUrl: withVersion(pdfUrl),
      extractedText: slidesSummary
        .map((s, i) => `第${i + 1}页 ${s.title}：${s.bullets.join("；")}`)
        .join("\n"),
      highlights: slidesSummary.map((s) => s.title).slice(0, 8),
      slides: slidesSummary,
    });
    setSelectedWorkId(workId);
    triggerToast(`已同步精修成稿（${slidesSummary.length} 页 + 逐字稿）至演练舞台！`);
    router.push(`/studio?workId=${encodeURIComponent(workId)}`);
  };

  const handleOpenInLocalPowerPoint = async () => {
    try {
      const res = await fetch("/api/ppt-edit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "open_local",
          templateId: template.id,
          sessionId: sessionId || undefined,
        }),
      });
      if (res.ok) {
        triggerToast("正在启动本机 PowerPoint 打开该 .pptx 文件...");
      } else {
        triggerToast("唤起失败，请点击下载 .pptx 原件");
      }
    } catch {
      triggerToast("唤起本机 PowerPoint 失败");
    }
  };

  const currentSlide = slides.find((s) => s.slideIndex === activeSlideIndex);
  const currentNote = speakerNotes[String(activeSlideIndex)] || "";

  return (
    <div className="space-y-5">
      {/* Top Action Bar */}
      <div className="rounded-2xl bg-[#16131c]/90 border border-white/12 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="outline" size="sm" onClick={onBack}>
            <ArrowLeft className="w-4 h-4" />
            <span>换模板</span>
          </Button>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-bold text-white">{template.title}</span>
            <Badge variant={blueprintReady ? "emerald" : "sky"}>
              {blueprintReady
                ? `蓝图已预剖析 · 原 ${totalSlides} 页`
                : `共 ${totalSlides} 页`}
            </Badge>
            {sessionId && (
              <Badge variant="emerald">
                成稿 {finalSlideCount} 页 · 已写入演讲稿
              </Badge>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href={withVersion(pptxUrl)}
            download={
              sessionId
                ? `${(topic.trim() || template.title).slice(0, 24)}-蓝图成稿.pptx`
                : template.originalFileName
            }
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white text-black hover:bg-[#e8d5ce] px-4 text-xs font-semibold transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{sessionId ? "下载精修 .pptx" : "下载原版 .pptx"}</span>
          </a>

          <Button
            size="sm"
            variant="outline"
            onClick={() => void handleOpenInLocalPowerPoint()}
          >
            <Layers className="w-3.5 h-3.5 text-[#e8d5ce]" />
            <span>本机 PowerPoint 打开</span>
          </Button>

          <Button size="sm" variant="outline" onClick={handleSendEditedToStage}>
            <Radio className="w-3.5 h-3.5 text-[#e8d5ce]" />
            <span>带逐字稿去舞台彩排</span>
          </Button>
        </div>
      </div>

      {/* Main Split Workspace: Left 7 Cols Live PDF + Speaker Notes | Right 5 Cols Blueprint Director + Slot Editor */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className="xl:col-span-7 space-y-4">
          <Card className="p-4 space-y-3 border border-white/12">
            <div className="flex items-center justify-between gap-2 px-1 text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#e8d5ce]">
                <Layers className="w-4 h-4" />
                <span>
                  1:1 PowerPoint 真实预览（当前显示第 {pdfDisplayPage} / {finalSlideCount} 页）
                </span>
              </span>
              {applying && (
                <span className="inline-flex items-center gap-1.5 text-white">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>精密施工写入中（防爆框 + 裁剪废页）...</span>
                </span>
              )}
            </div>

            <div className="w-full h-[640px] overflow-hidden rounded-xl border border-white/15 bg-[#121016]">
              <iframe
                key={`${pdfUrl}-${pdfVersion}-${pdfDisplayPage}`}
                src={`${withVersion(pdfUrl)}#page=${pdfDisplayPage}&toolbar=1&view=FitH`}
                title={`${template.title} 实时预览`}
                className="h-full w-full"
              />
            </div>
          </Card>

          {/* Per-Slide Speaker Notes Card (Synced to .pptx Notes & Studio Teleprompter) */}
          <Card className="p-4 space-y-2 border border-white/12 bg-[#16131c]/90">
            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#e8d5ce]">
                <MessageSquareText className="w-4 h-4" />
                <span>
                  第 P{String(activeSlideIndex).padStart(2, "0")} 页答辩逐字稿（将写入 .pptx 备注并直通演练舞台提词器）
                </span>
              </span>
              <span className="font-mono text-[11px] text-fg-muted">
                {currentNote ? `${currentNote.length} 字` : "生成后自动填充"}
              </span>
            </div>
            <textarea
              rows={3}
              value={currentNote}
              onChange={(e) =>
                setSpeakerNotes((prev) => ({
                  ...prev,
                  [String(activeSlideIndex)]: e.target.value,
                }))
              }
              placeholder="点击右侧「AI 按蓝图精准生成」后，大模型将自动为每一页生成 45~60 秒的高分答辩逐字稿，也可手动修改..."
              className="w-full rounded-xl bg-black/35 border border-white/10 px-3.5 py-2.5 text-xs leading-relaxed text-white placeholder:text-white/35 outline-none focus:border-[#e8d5ce]/50 resize-y"
            />
          </Card>
        </div>

        {/* Right 5 Cols: Blueprint Content Director + Manual Slot Fine-Tune */}
        <div className="xl:col-span-5 space-y-4">
          <Card className="p-5 space-y-4 border border-[#e8d5ce]/25 bg-[#17131f]/95">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold text-white">
                <Cpu className="w-4 h-4 text-[#e8d5ce]" />
                <span>蓝图总导演 · 大模型精准填槽</span>
              </div>
              <label className="inline-flex items-center gap-1.5 text-[11px] text-fg-secondary cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={trimUnselected}
                  onChange={(e) => setTrimUnselected(e.target.checked)}
                  className="accent-[#e8d5ce] rounded cursor-pointer"
                />
                <Scissors className="w-3 h-3 text-[#e8d5ce]" />
                <span>自动裁剪未选废页</span>
              </label>
            </div>

            {/* Pre-Analyzed Blueprint Slide Selector */}
            <div className="space-y-2 rounded-xl bg-black/30 border border-white/10 p-3">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-[#e8d5ce] font-semibold">
                  已选答辩骨架：{sortedSelectedSlides.length} / {totalSlides} 页（点击可增减保留页）
                </span>
                <span className="text-fg-muted">已清除多余假页</span>
              </div>
              <div className="flex flex-wrap gap-1.5 max-h-[112px] overflow-y-auto pr-1">
                {slides.map((s) => {
                  const kept = selectedSlideIndices.includes(s.slideIndex);
                  const roleTag = ROLE_LABELS[s.role || "content"] || "内容";
                  return (
                    <button
                      key={s.slideIndex}
                      type="button"
                      onClick={() => toggleSlideSelection(s.slideIndex)}
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] transition-all cursor-pointer border ${
                        kept
                          ? "bg-white text-black font-semibold border-white"
                          : "bg-white/[0.04] text-fg-muted border-white/10 hover:text-white"
                      }`}
                    >
                      <span className="font-mono">P{String(s.slideIndex).padStart(2, "0")}</span>
                      <span className={kept ? "text-zinc-600" : "text-fg-muted"}>
                        {roleTag}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {aiSummary && (
              <div className="rounded-xl bg-emerald-500/10 border border-emerald-400/25 px-3.5 py-2 text-xs text-emerald-200 flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>{aiSummary}</span>
              </div>
            )}

            <div className="space-y-2.5">
              <input
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="输入你的项目/论文答辩主题（如：FlowStage 智能求职演练平台）..."
                className="w-full rounded-xl bg-black/40 border border-white/12 px-3.5 py-2.5 text-xs text-white placeholder:text-white/35 outline-none focus:border-[#e8d5ce]/55"
              />
              <textarea
                rows={2}
                value={extraInstruction}
                onChange={(e) => setExtraInstruction(e.target.value)}
                placeholder="补充项目亮点、实验数据或团队分工（选填）"
                className="w-full rounded-xl bg-black/40 border border-white/12 px-3.5 py-2 text-xs text-white placeholder:text-white/35 outline-none focus:border-[#e8d5ce]/55 resize-none"
              />

              <div className="grid grid-cols-2 gap-2">
                <Button
                  size="sm"
                  variant="default"
                  disabled={rewriting || applying || loadingInspect}
                  onClick={() => void handleAiBlueprintFill()}
                >
                  {rewriting || applying ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Wand2 className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {rewriting
                      ? "大模型按蓝图填槽中..."
                      : applying
                      ? "写入 .pptx 中..."
                      : `AI 生成整套 (${sortedSelectedSlides.length} 页)`}
                  </span>
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={rewriting || applying || loadingInspect}
                  onClick={() => void handleAiBlueprintFill(activeSlideIndex)}
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#e8d5ce]" />
                  <span>AI 仅重写 P{String(activeSlideIndex).padStart(2, "0")}</span>
                </Button>
              </div>
            </div>
          </Card>

          {/* Per-Slide Manual Text-Box Fine-Tune */}
          <Card className="p-5 space-y-3.5 border border-white/12">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-semibold text-white">
                单页槽位微调（P{String(activeSlideIndex).padStart(2, "0")}）
              </span>
              <Button
                size="sm"
                variant={dirtyKeys.size > 0 ? "default" : "outline"}
                disabled={applying || dirtyKeys.size === 0}
                onClick={() => void handleSaveManualEdits()}
              >
                {applying ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Save className="w-3.5 h-3.5" />
                )}
                <span>
                  {dirtyKeys.size > 0 ? `保存 ${dirtyKeys.size} 处修改` : "已同步"}
                </span>
              </Button>
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {(trimUnselected ? sortedSelectedSlides : slides.map((s) => s.slideIndex)).map(
                (sIdx) => {
                  const active = sIdx === activeSlideIndex;
                  return (
                    <button
                      key={sIdx}
                      type="button"
                      onClick={() => setActiveSlideIndex(sIdx)}
                      className={`shrink-0 rounded-full px-3 py-1 text-xs font-mono transition-colors cursor-pointer ${
                        active
                          ? "bg-white text-black font-semibold"
                          : "bg-white/[0.06] text-fg-secondary hover:text-white"
                      }`}
                    >
                      P{String(sIdx).padStart(2, "0")}
                    </button>
                  );
                }
              )}
            </div>

            {loadingInspect ? (
              <div className="py-8 flex items-center justify-center gap-2 text-xs text-[#e8d5ce]">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>正在载入模板蓝图...</span>
              </div>
            ) : currentSlide && currentSlide.shapes.length > 0 ? (
              <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
                {currentSlide.shapes.map((sh, idx) => {
                  const key = `${currentSlide.slideIndex}:${sh.shapePath}`;
                  const val = drafts[key] ?? sh.text;
                  const isDirty = dirtyKeys.has(key);
                  return (
                    <div key={key} className="space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-mono text-[#e8d5ce]">
                          槽位 #{idx + 1}
                          {sh.fontSize > 0 ? ` · ${sh.fontSize}pt` : ""}
                        </span>
                        <span className="text-fg-muted">
                          防爆框上限 {sh.maxChars} 字 {isDirty ? "· 未保存" : ""}
                        </span>
                      </div>
                      <textarea
                        rows={val.length > 34 || val.includes("\n") ? 3 : 2}
                        value={val}
                        onChange={(e) => {
                          const nextVal = e.target.value;
                          setDrafts((prev) => ({ ...prev, [key]: nextVal }));
                          setDirtyKeys((prev) => new Set(prev).add(key));
                        }}
                        className={`w-full rounded-xl bg-black/35 px-3 py-2 text-xs text-white outline-none resize-none border ${
                          isDirty
                            ? "border-[#e8d5ce]/65"
                            : "border-white/12 focus:border-white/40"
                        }`}
                      />
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="py-8 text-center text-xs text-fg-muted flex flex-col items-center gap-2">
                <RefreshCw className="w-4 h-4" />
                <span>本页为纯图形页，请切换其他页码</span>
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
