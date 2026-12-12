"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Download,
  FileEdit,
  ZoomIn,
  ZoomOut,
  FileText,
} from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { RealResumeTemplate } from "@/data/real-resume-templates";
import { useFlowStage } from "@/lib/flowstage-store";
import { parsePlainTextToResume } from "@/lib/resume-intelligence";

interface TemplateInspectorModalProps {
  template: RealResumeTemplate | null;
  onClose: () => void;
  onEditOriginalWord?: (template: RealResumeTemplate) => void;
  onImportedToWorkshop?: () => void;
}

export function TemplateInspectorModal({
  template,
  onClose,
  onEditOriginalWord,
  onImportedToWorkshop,
}: TemplateInspectorModalProps) {
  const router = useRouter();
  const {
    resume,
    setResume,
    setActiveSkin,
    triggerToast,
  } = useFlowStage();
  const [zoom, setZoom] = useState(100);

  if (!template) return null;

  const cleanedLines = template.extractedLines.filter(
    (l) => l.trim().length > 1 && !/^[\d\s\-.,;:()\[\]{}/\\|]+$/.test(l.trim())
  );
  const fullText = cleanedLines.join("\n");

  const handleImportToWorkshop = () => {
    const parsed = parsePlainTextToResume(fullText || template.title, resume);
    setResume(parsed);
    if (template.styleTag.includes("双栏") || template.styleTag.includes("创意")) {
      setActiveSkin("dense-two-col");
    } else if (
      template.styleTag.includes("商务") ||
      template.styleTag.includes("学术") ||
      template.styleTag.includes("蓝")
    ) {
      setActiveSkin("academic-clean");
    } else {
      setActiveSkin("minimal-single");
    }
    triggerToast(`已将「${template.title}」导入简历工坊并切换至编辑器！`);
    onClose();
    if (onImportedToWorkshop) {
      onImportedToWorkshop();
    } else {
      router.push("/resume?tab=editor");
    }
  };

  return (
    <Dialog
      open={Boolean(template)}
      onClose={onClose}
      title={`原版 Word 模板检视 · ${template.title}`}
      className="max-w-[1160px]"
    >
      <div className="flex flex-col">
        {/* Top Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] px-6 py-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <Badge variant="sky">{template.category}</Badge>
            <Badge variant="default">{template.styleTag}</Badge>
            <span className="font-mono text-xs text-fg-muted">
              {template.originalFileName} · {template.fileSize}
            </span>
          </div>

          <div className="hidden md:inline-flex items-center gap-1 rounded-full bg-white/[0.06] px-2.5 py-1 text-xs">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(70, z - 10))}
              className="p-1 text-fg-secondary hover:text-white cursor-pointer"
              aria-label="缩小预览"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="font-mono tabular-nums text-[11px] w-10 text-center text-fg">
              {zoom}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(130, z + 10))}
              className="p-1 text-fg-secondary hover:text-white cursor-pointer"
              aria-label="放大预览"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Body: 8 Cols Real Preview + 4 Cols Actions */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 p-5 sm:p-6">
          <div className="lg:col-span-8 max-h-[72vh] overflow-auto rounded-2xl bg-[#0e0c10] p-4 border border-white/10 flex justify-center">
            {template.previewImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={template.previewImage}
                alt={template.title}
                style={{ width: `${zoom}%`, maxWidth: "none" }}
                className="rounded-xl shadow-2xl object-contain h-auto self-start"
              />
            ) : (
              <div
                style={{ width: `${Math.min(100, zoom)}%` }}
                className="rounded-xl bg-white text-zinc-900 p-7 sm:p-9 shadow-2xl space-y-4 self-start"
              >
                <div
                  className="pb-3 border-b-2 flex items-center justify-between gap-3"
                  style={{ borderColor: template.accentColor }}
                >
                  <div>
                    <div className="text-lg font-bold text-zinc-950">
                      {template.title}
                    </div>
                    <div className="text-xs text-zinc-500 mt-0.5">
                      原版 Word (.docx) 真实结构提取预览 · {template.styleTag}
                    </div>
                  </div>
                  <span
                    className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold text-white shrink-0"
                    style={{ backgroundColor: template.accentColor }}
                  >
                    DOCX 原件
                  </span>
                </div>

                <div className="space-y-2 text-xs leading-relaxed text-zinc-700">
                  {template.extractedLines.length > 0 ? (
                    template.extractedLines.map((line, i) => (
                      <p
                        key={i}
                        className={
                          line.length <= 10
                            ? "font-bold text-zinc-950 pt-2 border-b border-zinc-200 pb-0.5"
                            : ""
                        }
                      >
                        {line}
                      </p>
                    ))
                  ) : (
                    <p className="text-zinc-500 py-8 text-center">
                      该模板为图形/文本框排版 Word 原件，请点击右侧按钮直接下载原版 .docx 文件在 Word / WPS 中打开编辑。
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="lg:col-span-4 flex flex-col justify-between gap-5">
            <div className="space-y-4">
              <div className="rounded-2xl bg-white/[0.04] p-4 space-y-2 border border-white/10">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#e8d5ce]">
                  <FileText className="w-4 h-4" />
                  <span>模板文件信息</span>
                </div>
                <div className="space-y-1.5 text-xs text-fg-secondary">
                  <div className="flex justify-between">
                    <span className="text-fg-muted">所属分类</span>
                    <span className="text-fg font-medium">{template.category}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-fg-muted">版式风格</span>
                    <span className="text-fg font-medium">{template.styleTag}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-fg-muted">文件格式</span>
                    <span className="font-mono text-fg">Word (.docx)</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-fg-muted">文件体积</span>
                    <span className="font-mono text-fg">{template.fileSize}</span>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl bg-[#e8d5ce]/[0.06] p-4 text-xs leading-relaxed text-[#e4dce0] border border-[#e8d5ce]/20">
                选中此模板后即可直接在线修改所有文字内容，改完可一键存入「我的简历库」用于后续多版本岗位对比，也支持导出 100% 原版 Word `.docx`。
              </div>
            </div>

            <div className="space-y-2.5">
              {onEditOriginalWord && (
                <Button
                  variant="default"
                  size="lg"
                  className="w-full"
                  onClick={() => {
                    const target = template;
                    onClose();
                    onEditOriginalWord(target);
                  }}
                >
                  <FileEdit className="w-4 h-4" />
                  <span>选中此模板直接在线编辑</span>
                </Button>
              )}

              <Button
                variant="outline"
                className="w-full"
                onClick={handleImportToWorkshop}
              >
                <FileText className="w-4 h-4 text-[#e8d5ce]" />
                <span>导入结构化简历编辑器</span>
              </Button>

              <a
                href={template.downloadUrl}
                download={template.originalFileName}
                onClick={() =>
                  triggerToast(`正在下载原版 Word：${template.originalFileName}`)
                }
                className="block"
              >
                <Button variant="outline" className="w-full">
                  <Download className="w-4 h-4" />
                  <span>下载原版 .docx 原件</span>
                </Button>
              </a>
            </div>
          </div>
        </div>
      </div>
    </Dialog>
  );
}
