"use client";

import React, { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Search, Eye, Download, FileText } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TemplateInspectorModal } from "@/components/features/templates/template-inspector-modal";
import { OriginalWordEditor } from "@/components/features/templates/original-word-editor";
import {
  REAL_RESUME_CATEGORIES,
  REAL_RESUME_TEMPLATES,
  type RealResumeCategory,
  type RealResumeTemplate,
} from "@/data/real-resume-templates";
import { useFlowStage } from "@/lib/flowstage-store";

export function TemplatesGallery({
  embedded = false,
  onImportedToWorkshop,
  onOpenLibrary,
}: {
  embedded?: boolean;
  onImportedToWorkshop?: () => void;
  onOpenLibrary?: () => void;
}) {
  const { triggerToast } = useFlowStage();
  const [selectedCategory, setSelectedCategory] =
    useState<RealResumeCategory>("全部模板");
  const [searchQuery, setSearchQuery] = useState("");
  const [visibleCount, setVisibleCount] = useState(12);
  const [inspecting, setInspecting] = useState<RealResumeTemplate | null>(null);
  const [editingWordTemplate, setEditingWordTemplate] =
    useState<RealResumeTemplate | null>(null);

  const filteredTemplates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return REAL_RESUME_TEMPLATES.filter((t) => {
      const matchCat =
        selectedCategory === "全部模板" || t.category === selectedCategory;
      if (!matchCat) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.styleTag.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        t.extractedLines.some((l) => l.toLowerCase().includes(q))
      );
    });
  }, [selectedCategory, searchQuery]);

  const displayedTemplates = filteredTemplates.slice(0, visibleCount);

  const countForCategory = (cat: RealResumeCategory) =>
    cat === "全部模板"
      ? REAL_RESUME_TEMPLATES.length
      : REAL_RESUME_TEMPLATES.filter((t) => t.category === cat).length;

  if (editingWordTemplate) {
    return (
      <div className={embedded ? "" : "mx-auto max-w-[1680px] px-4 py-6 sm:px-6"}>
        <OriginalWordEditor
          template={editingWordTemplate}
          onBack={() => setEditingWordTemplate(null)}
          onOpenLibrary={onOpenLibrary}
          onBackToProfile={onImportedToWorkshop}
        />
      </div>
    );
  }

  return (
    <div
      className={
        embedded
          ? "space-y-5"
          : "mx-auto max-w-[1680px] px-4 py-6 sm:px-6 space-y-5"
      }
    >
      {/* Clean Header & Search */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-lg sm:text-xl font-bold tracking-tight text-white">
            原版 Word（.docx）简历参考库（{REAL_RESUME_TEMPLATES.length} 套）
          </h2>
          <p className="text-xs text-fg-secondary mt-1">
            选择 Word 模板，下载原件或套用到简历。
          </p>
        </div>

        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-fg-muted"
            strokeWidth={1.75}
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setVisibleCount(12);
            }}
            placeholder="搜索简约 / 双栏 / 表格..."
            className="h-9 w-56 sm:w-64 rounded-full bg-white/[0.06] pl-9 pr-4 text-xs text-fg outline-none border border-white/12 focus:border-[#e8d5ce]/50"
          />
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="flex flex-wrap items-center gap-1.5">
        {REAL_RESUME_CATEGORIES.map((category) => {
          const active = selectedCategory === category;
          const count = countForCategory(category);
          return (
            <button
              key={category}
              type="button"
              onClick={() => {
                setSelectedCategory(category);
                setVisibleCount(12);
              }}
              className={`relative inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                active
                  ? "text-black font-semibold"
                  : "text-fg-secondary hover:text-fg bg-white/[0.05]"
              }`}
            >
              {active && (
                <motion.span
                  layoutId="resume-cat-pill"
                  transition={{ type: "spring", stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-full bg-white shadow-sm"
                />
              )}
              <span className="relative z-10">{category}</span>
              <span
                className={`relative z-10 font-mono text-[11px] ${
                  active ? "text-zinc-600" : "text-fg-muted"
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Clean 4-Column A4 Grid */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {displayedTemplates.map((template) => (
          <div
            key={template.id}
            onClick={() => setEditingWordTemplate(template)}
            className="group cursor-pointer rounded-2xl bg-[#16131c]/85 hover:bg-[#1e1a27] border border-white/10 hover:border-[#e8d5ce]/40 p-4 flex flex-col justify-between gap-3 transition-all"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <Badge variant="default">{template.category}</Badge>
                <span className="font-mono text-[10.5px] text-fg-muted">
                  {template.fileSize}
                </span>
              </div>

              <div className="relative aspect-[3/4] max-h-[260px] w-full overflow-hidden rounded-xl bg-white shadow-md">
                {template.previewImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={template.previewImage}
                    alt={template.title}
                    loading="lazy"
                    className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.02]"
                  />
                ) : (
                  <div className="h-full w-full p-4 text-zinc-400 flex flex-col items-center justify-center gap-2 text-xs">
                    <FileText className="w-6 h-6" />
                    <span>Word 原件</span>
                  </div>
                )}

                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-black/55 to-transparent" />
                <div className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[10.5px] font-semibold text-black shadow">
                  <Eye className="w-3 h-3" />
                  <span>套用原件</span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              <h4 className="text-xs sm:text-sm font-semibold tracking-tight text-fg truncate">
                {template.title}
              </h4>
              <a
                href={template.downloadUrl}
                download={template.originalFileName}
                onClick={(e) => {
                  e.stopPropagation();
                  triggerToast(`正在下载原版 Word：${template.originalFileName}`);
                }}
                className="inline-flex items-center gap-1 rounded-full bg-white/[0.08] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-white hover:text-black transition-colors shrink-0"
              >
                <Download className="w-3 h-3" />
                <span>下载</span>
              </a>
            </div>
          </div>
        ))}
      </div>

      {visibleCount < filteredTemplates.length && (
        <div className="pt-2 flex justify-center">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setVisibleCount((prev) => prev + 12)}
          >
            <span>
              加载更多（已展示 {displayedTemplates.length} / {filteredTemplates.length} 份）
            </span>
          </Button>
        </div>
      )}

      <TemplateInspectorModal
        template={inspecting}
        onClose={() => setInspecting(null)}
        onEditOriginalWord={(tpl) => setEditingWordTemplate(tpl)}
        onImportedToWorkshop={onImportedToWorkshop}
      />
    </div>
  );
}
