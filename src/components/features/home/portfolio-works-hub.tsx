"use client";

import React, { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  FileText,
  Presentation,
  ScrollText,
  Upload,
  Plus,
  Play,
  Trash2,
  PenLine,
  Trophy,
  X,
  BookOpen,
  Search,
  Sparkles,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { DuotoneIcon, type DuotoneTone } from "@/components/ui/duotone-icon";
import { useFlowStage } from "@/lib/flowstage-store";
import { parseUploadedWorkFile } from "@/lib/work-file-parser";
import {
  buildRagDocument,
  buildRagDocumentFromPages,
  retrieveRagChunks,
} from "@/lib/algorithms/personal-rag-engine";
import {
  WORK_CATEGORY_META,
  type PortfolioWork,
  type WorkCategory,
} from "@/types/portfolio";

type FilterTab = "all" | WorkCategory | "knowledge";

export function PortfolioWorksHub() {
  const router = useRouter();
  const {
    works,
    addCustomWork,
    removeCustomWork,
    setSelectedWorkId,
    allReplaySessions,
    ragDocs,
    addRagDoc,
    removeRagDoc,
    loadSampleRagDocs,
    triggerToast,
  } = useFlowStage();

  const [activeFilter, setActiveFilter] = useState<FilterTab>("all");
  const [uploading, setUploading] = useState(false);
  const [showScriptCreator, setShowScriptCreator] = useState(false);
  const [scriptTitle, setScriptTitle] = useState("");
  const [scriptContent, setScriptContent] = useState("");
  const [ragQuery, setRagQuery] = useState("");

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const ragFileInputRef = useRef<HTMLInputElement | null>(null);
  const preferredCatRef = useRef<WorkCategory | undefined>(undefined);

  const filteredWorks = works.filter((w) =>
    activeFilter === "all" || activeFilter === "knowledge"
      ? true
      : w.category === activeFilter
  );

  const ragHits = useMemo(
    () => (ragQuery.trim() ? retrieveRagChunks(ragDocs, ragQuery, 3) : []),
    [ragDocs, ragQuery]
  );

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setUploading(true);
    try {
      const parsed = await parseUploadedWorkFile(
        fileList[0],
        preferredCatRef.current
      );
      addCustomWork(parsed);
      triggerToast(`已载入「${parsed.title}」，点击即可直接上台演练`);
    } catch {
      triggerToast("文件解析失败，请检查格式（支持 PDF / DOCX / PPTX / MD / TXT / 图片）");
    } finally {
      setUploading(false);
      preferredCatRef.current = undefined;
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleRagFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setUploading(true);
    try {
      const file = fileList[0];
      const ext = file.name.split(".").pop()?.toUpperCase() || "TXT";

      // Reliable page-preserving PDF extraction via server API (supports FlateDecode & CMap Chinese PDFs)
      if (/\.pdf$/i.test(file.name)) {
        const form = new FormData();
        form.append("file", file);
        const res = await fetch("/api/rag-extract-pdf", {
          method: "POST",
          body: form,
        });
        const data = (await res.json()) as {
          ok?: boolean;
          isScanned?: boolean;
          totalPages?: number;
          pages?: { pageNumber: number; text: string }[];
          error?: string;
        };
        if (!res.ok || !data.ok || !Array.isArray(data.pages) || data.pages.length === 0) {
          triggerToast(
            data.error ||
              "未读取到可检索文本（疑似扫描件 PDF，请先 OCR 转换或粘贴正文）"
          );
          return;
        }
        const ragDoc = buildRagDocumentFromPages({
          title: file.name,
          sourceFormat: "PDF",
          pages: data.pages,
          sourceOrigin: "user_upload",
        });
        if (ragDoc.chunks.length === 0) {
          triggerToast("未读取到可检索文本，未能建立知识库索引");
          return;
        }
        addRagDoc(ragDoc);
        triggerToast(
          `已从「${file.name}」提取 ${data.pages.length} 页可检索正文，切分为 ${ragDoc.chunks.length} 个带页码片段`
        );
        return;
      }

      let text = "";
      if (/\.(md|txt|json|csv|ts|tsx|py|java)$/i.test(file.name)) {
        text = await file.text();
      } else {
        const parsed = await parseUploadedWorkFile(file);
        text = parsed.extractedText;
      }
      if (!text.trim() || text.replace(/\s+/g, "").length < 12) {
        triggerToast("未读取到可检索文本，未能建立知识库索引");
        return;
      }
      const ragDoc = buildRagDocument({
        title: file.name,
        sourceFormat: ext,
        rawText: text,
        sourceOrigin: "user_upload",
      });
      addRagDoc(ragDoc);
      triggerToast(
        `已将「${file.name}」切分为 ${ragDoc.chunks.length} 个语义片段并存入本地知识库`
      );
    } catch {
      triggerToast("知识库文档解析失败，推荐上传 .pdf / .md / .txt / .docx");
    } finally {
      setUploading(false);
      if (ragFileInputRef.current) ragFileInputRef.current.value = "";
    }
  };

  const handleSaveNewScript = () => {
    const cleanTitle = scriptTitle.trim() || "未命名自我介绍 / 演讲稿";
    const cleanBody = scriptContent.trim();
    if (!cleanBody) {
      triggerToast("请先输入或粘贴讲稿内容");
      return;
    }
    const lines = cleanBody
      .split(/\n+/)
      .map((l) => l.trim())
      .filter((l) => l.length >= 6);

    const newWork: PortfolioWork = {
      id: `work-script-${Date.now()}`,
      category: "script",
      title: cleanTitle,
      subtitle: `自定义讲稿 · 约 ${cleanBody.length} 字`,
      source: "uploaded",
      fileFormat: "TEXT",
      updatedAt: new Date().toLocaleString("zh-CN", {
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      }),
      extractedText: cleanBody,
      highlights: lines.slice(0, 5),
    };
    addCustomWork(newWork);
    setScriptTitle("");
    setScriptContent("");
    setShowScriptCreator(false);
    triggerToast(`讲稿「${cleanTitle}」已保存至作品库`);
  };

  const handleLaunchRehearsal = (work: PortfolioWork) => {
    setSelectedWorkId(work.id);
    router.push(`/studio?workId=${encodeURIComponent(work.id)}`);
  };

  const getWorkBestScore = (workId: string): number | null => {
    const matched = allReplaySessions.filter((s) => s.workId === workId);
    if (matched.length === 0) return null;
    return Math.max(...matched.map((m) => m.summary.overallScore));
  };

  const getCategoryMeta = (
    cat: WorkCategory
  ): { Icon: React.ComponentType<{ className?: string; strokeWidth?: number }>; tone: DuotoneTone } => {
    if (cat === "ppt") return { Icon: Presentation, tone: "sky" };
    if (cat === "script") return { Icon: ScrollText, tone: "amber" };
    return { Icon: FileText, tone: "champagne" };
  };

  const isKnowledgeTab = activeFilter === "knowledge";

  return (
    <Card className="h-full flex flex-col p-6 bg-[#131118]/85 border border-white/[0.08] rounded-3xl">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/[0.07]">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-base font-semibold tracking-tight text-white">
            备战作品与知识库
          </h2>
          <div className="inline-flex flex-wrap rounded-full bg-white/[0.04] border border-white/[0.06] p-0.5">
            {(
              [
                { id: "all", label: `全部 ${works.length}` },
                { id: "resume", label: "简历" },
                { id: "ppt", label: "PPT" },
                { id: "script", label: "讲稿" },
                { id: "knowledge", label: `项目知识库 (${ragDocs.length})` },
              ] as { id: FilterTab; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveFilter(tab.id)}
                className={`rounded-full px-3 py-1 text-[11px] font-medium transition-all cursor-pointer ${
                  activeFilter === tab.id
                    ? "bg-white text-black font-semibold"
                    : "text-fg-secondary hover:text-white"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.docx,.pptx,.md,.txt,.png,.jpg,.jpeg,.webp"
            onChange={(e) => void handleFiles(e.target.files)}
            className="hidden"
          />
          <input
            ref={ragFileInputRef}
            type="file"
            accept=".md,.txt,.pdf,.docx,.py,.ts,.tsx,.java"
            onChange={(e) => void handleRagFiles(e.target.files)}
            className="hidden"
          />

          {isKnowledgeTab ? (
            <>
              <button
                type="button"
                disabled={uploading}
                onClick={() => ragFileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-full bg-white text-black hover:bg-[#e8d5ce] px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{uploading ? "切片中..." : "导入项目文档"}</span>
              </button>
              <button
                type="button"
                onClick={loadSampleRagDocs}
                className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/12 px-3 py-1.5 text-xs font-medium text-[#e8d5ce] transition-colors cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>载入示例文档</span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                disabled={uploading}
                onClick={() => {
                  preferredCatRef.current =
                    activeFilter === "all" ? undefined : activeFilter;
                  fileInputRef.current?.click();
                }}
                className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.07] hover:bg-white/[0.13] border border-white/12 px-3.5 py-1.5 text-xs font-medium text-white transition-colors cursor-pointer disabled:opacity-50"
              >
                <Upload className="w-3.5 h-3.5 text-[#e8d5ce]" />
                <span>{uploading ? "解析中..." : "上传文件"}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowScriptCreator((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-full bg-transparent hover:bg-white/[0.06] border border-white/10 px-3 py-1.5 text-xs font-medium text-fg-secondary hover:text-white transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>新建讲稿</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Collapsible Inline Script Creator */}
      {!isKnowledgeTab && showScriptCreator && (
        <div className="mt-4 rounded-2xl bg-white/[0.035] p-4 space-y-3 border border-white/12">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#e8d5ce]">
              新建演讲稿 / 自我介绍
            </span>
            <button
              type="button"
              onClick={() => setShowScriptCreator(false)}
              className="text-fg-muted hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <input
            type="text"
            value={scriptTitle}
            onChange={(e) => setScriptTitle(e.target.value)}
            placeholder="标题，例如：2 分钟自我介绍"
            className="w-full rounded-xl bg-black/30 px-3.5 py-2 text-xs text-white placeholder:text-fg-muted outline-none border border-white/10 focus:border-[#e8d5ce]/45"
          />
          <textarea
            rows={3}
            value={scriptContent}
            onChange={(e) => setScriptContent(e.target.value)}
            placeholder="粘贴逐字稿内容..."
            className="w-full resize-none rounded-xl bg-black/30 px-3.5 py-2 text-xs leading-relaxed text-white placeholder:text-fg-muted outline-none border border-white/10 focus:border-[#e8d5ce]/45"
          />
          <div className="flex justify-end gap-2">
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setShowScriptCreator(false)}
            >
              取消
            </Button>
            <Button size="sm" variant="default" onClick={handleSaveNewScript}>
              保存讲稿
            </Button>
          </div>
        </div>
      )}

      {/* TAB A: Personal RAG Knowledge Base View */}
      {isKnowledgeTab ? (
        <div className="mt-4 flex-1 flex flex-col gap-3.5">
          {/* Quick Retrieval Test Bar */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#e8d5ce] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              value={ragQuery}
              onChange={(e) => setRagQuery(e.target.value)}
              placeholder="输入关键词实时测试知识库片段召回（如：高并发压测、缓存雪崩、MediaPipe 耗时）..."
              className="w-full rounded-2xl bg-black/35 border border-white/10 focus:border-[#e8d5ce]/45 pl-9 pr-4 py-2 text-xs text-white placeholder:text-fg-muted outline-none"
            />
          </div>

          {ragHits.length > 0 ? (
            <div className="rounded-2xl bg-[#e8d5ce]/[0.06] border border-[#e8d5ce]/25 p-3 space-y-2">
              <div className="text-[11px] font-semibold text-[#e8d5ce]">
                命中 Top-{ragHits.length} 检索片段（保留文档名与页码，用户材料与演示材料已分标）
              </div>
              {ragHits.map((hit) => (
                <div
                  key={hit.chunkId}
                  className="rounded-xl bg-black/35 border border-white/[0.07] p-2.5 space-y-1 text-[11px]"
                >
                  <div className="flex items-center justify-between gap-2 font-mono text-[10px] text-[#e8d5ce]">
                    <span>{hit.citation}</span>
                    <span className="text-emerald-300">相关度 {hit.score}%</span>
                  </div>
                  <p className="text-white/85 leading-relaxed line-clamp-3">
                    {hit.content}
                  </p>
                </div>
              ))}
            </div>
          ) : ragQuery.trim().length > 0 ? (
            <div className="rounded-2xl bg-white/[0.025] border border-dashed border-white/15 px-3.5 py-3 text-xs text-fg-muted">
              未在当前知识库中找到与「{ragQuery.trim()}」相关的原文依据。
            </div>
          ) : null}

          {ragDocs.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-8 space-y-2.5">
              <DuotoneIcon icon={BookOpen} tone="violet" size="md" />
              <div className="text-xs font-medium text-white">
                个人项目与论文知识库为空
              </div>
              <p className="text-[11.5px] text-fg-muted max-w-sm leading-relaxed">
                上传你的项目 README、实验报告或课程论文，系统将自动语义切片并持久化到本地 IndexedDB，供 AI 领航官与简历精修实时检索佐证。
              </p>
            </div>
          ) : (
            <div className="flex-1 divide-y divide-white/[0.06]">
              {ragDocs.map((doc) => (
                <div
                  key={doc.id}
                  className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <DuotoneIcon icon={BookOpen} tone="violet" size="sm" />
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-white truncate">
                        {doc.title}
                      </div>
                      <div className="mt-0.5 text-[11px] text-fg-muted font-mono">
                        {doc.chunks.length} 个语义分块 · {doc.charCount} 字 · {doc.updatedAt}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeRagDoc(doc.id)}
                    title="移除文档"
                    className="grid h-8 w-8 place-items-center rounded-full text-fg-muted hover:text-[#f0a8b0] hover:bg-[#d4969e]/10 transition-colors cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        /* TAB B: Compact Executive Works List Rows */
        <div className="mt-4 flex-1 divide-y divide-white/[0.06]">
          {filteredWorks.length === 0 ? (
            <div className="py-12 text-center text-xs text-fg-muted">
              当前分类暂无作品，可点击右上角上传本地文件或新建讲稿。
            </div>
          ) : (
            filteredWorks.map((work) => {
              const { Icon, tone } = getCategoryMeta(work.category);
              const bestScore = getWorkBestScore(work.id);

              return (
                <div
                  key={work.id}
                  className="group flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 py-3.5 first:pt-1 last:pb-1 transition-colors"
                >
                  <div className="flex items-center gap-3.5 min-w-0 flex-1">
                    <DuotoneIcon icon={Icon} tone={tone} size="md" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-medium text-white truncate group-hover:text-[#f5e6e0] transition-colors">
                          {work.title}
                        </h3>
                        <span className="shrink-0 rounded-md bg-white/[0.06] px-1.5 py-0.5 font-mono text-[10px] text-fg-muted">
                          {WORK_CATEGORY_META[work.category].shortLabel} ·{" "}
                          {work.fileFormat || "DOC"}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-fg-muted truncate">
                        {work.subtitle}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    {bestScore !== null ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#e8d5ce]/[0.08] border border-[#e8d5ce]/20 px-2.5 py-1 font-mono text-[11px] tabular-nums text-[#e8d5ce]">
                        <Trophy className="w-3 h-3" />
                        <span>{bestScore.toFixed(1)}</span>
                      </span>
                    ) : (
                      <span className="text-[11px] text-fg-muted px-1">
                        待排练
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={() => handleLaunchRehearsal(work)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.08] hover:bg-white text-white hover:text-black border border-white/12 px-3.5 py-1.5 text-xs font-medium transition-all cursor-pointer"
                    >
                      <Play className="w-3 h-3 fill-current" />
                      <span>排练</span>
                    </button>

                    {work.source === "workshop" && work.category !== "script" ? (
                      <button
                        type="button"
                        onClick={() =>
                          router.push(work.category === "ppt" ? "/ppt" : "/resume")
                        }
                        title="去工坊编辑"
                        className="grid h-8 w-8 place-items-center rounded-full text-fg-secondary hover:text-white hover:bg-white/[0.08] border border-transparent hover:border-white/10 transition-colors cursor-pointer"
                      >
                        <PenLine className="w-3.5 h-3.5" />
                      </button>
                    ) : work.source === "uploaded" ? (
                      <button
                        type="button"
                        onClick={() => removeCustomWork(work.id)}
                        title="删除作品"
                        className="grid h-8 w-8 place-items-center rounded-full text-fg-muted hover:text-[#f0a8b0] hover:bg-[#d4969e]/10 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    ) : null}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Subtle Footer Hint */}
      <div className="mt-4 pt-3 border-t border-white/[0.06] flex items-center justify-between text-[11px] text-fg-muted">
        <span>
          {isKnowledgeTab
            ? "文档切片持久化至浏览器本地 IndexedDB，按 Ctrl+J 可让 AI 领航官直接基于知识库改简历与备战。"
            : "支持 PDF / PPTX / DOCX / MD / 图片原版载入，本地答辩课件建议导出 PDF 保留 100% 字体排版。"}
        </span>
      </div>
    </Card>
  );
}
