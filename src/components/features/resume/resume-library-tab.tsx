"use client";

import React, { useState } from "react";
import {
  FolderOpen,
  Pencil,
  Check,
  X,
  Target,
  Edit3,
  Trash2,
  BookmarkPlus,
  Download,
  CheckCircle2,
  Maximize2,
  Loader2,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { RenderedResumeSheet } from "@/components/features/resume/rendered-resume-sheet";
import { getResumeTemplateById } from "@/data/resume-templates-catalog";
import { useFlowStage, type SavedResumeItem } from "@/lib/flowstage-store";
import { analyzeJdMatch } from "@/lib/resume-intelligence";

interface ResumeLibraryTabProps {
  onLoadToProfile: () => void;
  onLoadToTemplates: () => void;
  onLoadToCompare: () => void;
}

export function ResumeLibraryTab({
  onLoadToProfile,
  onLoadToCompare,
}: ResumeLibraryTabProps) {
  const {
    resume,
    jdText,
    activeTemplateId,
    setActiveTemplateId,
    savedResumes,
    activeLibraryResumeId,
    setActiveLibraryResume,
    saveResumeToLibrary,
    renameResumeInLibrary,
    deleteResumeFromLibrary,
    triggerToast,
  } = useFlowStage();

  const [editingId, setEditingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState("");
  const [zoomItem, setZoomItem] = useState<SavedResumeItem | null>(null);
  const [exportingId, setExportingId] = useState<string | null>(null);

  const handleSaveCurrentQuick = () => {
    const tpl = getResumeTemplateById(activeTemplateId);
    const name = `${resume.name?.trim() || "我的简历"} · ${tpl.name}`;
    saveResumeToLibrary({
      name,
      templateId: tpl.id,
      templateTitle: tpl.name,
      profile: resume,
    });
    triggerToast(`已保存为「${name}」并设为当前使用简历`);
  };

  const commitRename = (id: string) => {
    const trimmed = renameDraft.trim();
    if (!trimmed) {
      setEditingId(null);
      return;
    }
    renameResumeInLibrary(id, trimmed);
    setEditingId(null);
    triggerToast(`已重命名为「${trimmed}」`);
  };

  const handleExportItemDocx = async (item: SavedResumeItem) => {
    if (item.docxUrl) {
      const a = document.createElement("a");
      a.href = item.docxUrl;
      a.download = `${item.name}.docx`;
      a.click();
      return;
    }
    setExportingId(item.id);
    try {
      const res = await fetch("/api/resume-export-docx", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          profile: item.profile,
          templateId: item.templateId || activeTemplateId,
          density: "standard",
          fileName: item.name,
        }),
      });
      if (!res.ok) throw new Error("导出 Word 失败");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${item.name}.docx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      triggerToast(`已导出纯净 Word：${item.name}.docx`);
    } catch (err) {
      triggerToast(err instanceof Error ? err.message : "导出失败");
    } finally {
      setExportingId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="rounded-2xl bg-[#16131c]/85 border border-white/12 px-5 py-4 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <FolderOpen className="w-4 h-4 text-[#e8d5ce]" />
            <h2 className="text-sm font-bold text-white">
              我的简历库（共 {savedResumes.length} 份）
            </h2>
          </div>
          <p className="text-xs text-fg-secondary">
            点击任意简历卡片即可全屏放大预览，全站（岗位对齐、模拟面试）统一同步您选中的「当前使用简历」。
          </p>
        </div>

        <Button size="sm" variant="default" onClick={handleSaveCurrentQuick}>
          <BookmarkPlus className="w-3.5 h-3.5" />
          <span>保存当前简历为新版本</span>
        </Button>
      </div>

      {savedResumes.length === 0 ? (
        <Card className="p-10 text-center space-y-3 border border-dashed border-white/15">
          <FolderOpen className="w-9 h-9 text-[#e8d5ce]/70 mx-auto" />
          <h3 className="text-sm font-bold text-white">还没有保存的简历版本</h3>
          <p className="text-xs text-fg-muted max-w-md mx-auto">
            在「① 精修与实时成稿」填好信息、选好版式后点击「存入简历库」，即可在这里管理多份针对不同岗位的简历版本。
          </p>
          <div className="pt-1">
            <Button size="sm" variant="default" onClick={onLoadToProfile}>
              <span>去制作我的第一份简历</span>
            </Button>
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {savedResumes.map((item) => {
            const isActive = item.id === activeLibraryResumeId;
            const score = analyzeJdMatch(item.profile, jdText).matchScore;
            const isRenaming = editingId === item.id;

            return (
              <Card
                key={item.id}
                className={`p-4 h-full flex flex-col justify-between gap-4 border transition-all ${
                  isActive
                    ? "border-[#e8d5ce]/70 bg-[#1c1724]/95"
                    : "border-white/10 bg-[#15121b]/85"
                }`}
              >
                <div className="space-y-3">
                  {/* Live Scaled A4 Preview Thumbnail */}
                  <div
                    onClick={() => setZoomItem(item)}
                    className="group relative h-[280px] w-full overflow-hidden rounded-xl border border-white/15 bg-white cursor-pointer"
                  >
                    {item.pdfUrl && !item.pdfUrl.startsWith("blob:") ? (
                      <iframe
                        src={`${item.pdfUrl}#toolbar=0&navpanes=0&scrollbar=0&view=FitH`}
                        title={item.name}
                        className="h-full w-full pointer-events-none"
                      />
                    ) : (
                      <div className="origin-top-left scale-[0.42] w-[238%] pointer-events-none">
                        <RenderedResumeSheet
                          profile={item.profile}
                          templateId={item.templateId}
                          compact
                        />
                      </div>
                    )}

                    {isActive && (
                      <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-full bg-emerald-500 text-black px-2.5 py-0.5 text-[11px] font-bold shadow">
                        <CheckCircle2 className="w-3 h-3" />
                        <span>当前使用中</span>
                      </span>
                    )}
                    <div className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-full bg-black/80 group-hover:bg-white group-hover:text-black text-white px-2.5 py-1 text-[11px] font-semibold transition-colors shadow">
                      <Maximize2 className="w-3 h-3" />
                      <span>放大</span>
                    </div>
                  </div>

                  {/* Title + Rename + Score */}
                  <div className="flex items-start justify-between gap-2">
                    {isRenaming ? (
                      <div className="flex items-center gap-1.5 flex-1">
                        <input
                          autoFocus
                          value={renameDraft}
                          onChange={(e) => setRenameDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") commitRename(item.id);
                            if (e.key === "Escape") setEditingId(null);
                          }}
                          className="flex-1 rounded-lg bg-black/50 border border-[#e8d5ce]/60 px-2.5 py-1 text-xs text-white outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => commitRename(item.id)}
                          className="p-1.5 rounded-lg bg-white text-black cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="p-1.5 rounded-lg bg-white/10 text-white cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <h3 className="text-sm font-bold text-white truncate">
                            {item.name}
                          </h3>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(item.id);
                              setRenameDraft(item.name);
                            }}
                            title="重命名"
                            className="p-1 rounded text-fg-muted hover:text-[#e8d5ce] cursor-pointer shrink-0"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <div className="mt-0.5 text-[11px] text-fg-muted">
                          {item.templateTitle ? `${item.templateTitle} · ` : ""}
                          {item.updatedAt}
                        </div>
                      </div>
                    )}

                    <Badge variant={score >= 70 ? "emerald" : "default"}>
                      契合 {score}%
                    </Badge>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/10">
                  {!isActive ? (
                    <Button
                      size="sm"
                      variant="default"
                      onClick={() => {
                        setActiveLibraryResume(item.id);
                        if (item.templateId) setActiveTemplateId(item.templateId);
                        triggerToast(`已将「${item.name}」设为当前使用简历`);
                      }}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>设为主简历</span>
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      variant="default"
                      onClick={() => {
                        setActiveLibraryResume(item.id);
                        onLoadToCompare();
                      }}
                    >
                      <Target className="w-3.5 h-3.5" />
                      <span>岗位对齐</span>
                    </Button>
                  )}

                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setActiveLibraryResume(item.id);
                      if (item.templateId) setActiveTemplateId(item.templateId);
                      onLoadToProfile();
                    }}
                  >
                    <Edit3 className="w-3.5 h-3.5 text-[#e8d5ce]" />
                    <span>编辑</span>
                  </Button>

                  <Button
                    size="sm"
                    variant="outline"
                    disabled={exportingId === item.id}
                    onClick={() => void handleExportItemDocx(item)}
                  >
                    {exportingId === item.id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Download className="w-3.5 h-3.5 text-[#e8d5ce]" />
                    )}
                    <span>Word</span>
                  </Button>

                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      deleteResumeFromLibrary(item.id);
                      triggerToast(`已删除「${item.name}」`);
                    }}
                    title="删除"
                  >
                    <Trash2 className="w-3.5 h-3.5 text-rose-300" />
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Dialog
        open={Boolean(zoomItem)}
        onClose={() => setZoomItem(null)}
        title={zoomItem ? `高清预览 · ${zoomItem.name}` : "预览"}
        className="max-w-[92vw] w-[960px]"
      >
        {zoomItem && (
          <div className="p-4 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-fg-secondary">
                版式：{zoomItem.templateTitle || "高定版式"}
              </span>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="default"
                  onClick={() => {
                    setActiveLibraryResume(zoomItem.id);
                    if (zoomItem.templateId) setActiveTemplateId(zoomItem.templateId);
                    setZoomItem(null);
                    triggerToast(`已将「${zoomItem.name}」设为当前使用简历`);
                  }}
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>设为当前主简历</span>
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => void handleExportItemDocx(zoomItem)}
                >
                  <Download className="w-3.5 h-3.5 text-[#e8d5ce]" />
                  <span>下载纯净 Word</span>
                </Button>
              </div>
            </div>
            <div className="max-h-[75vh] overflow-y-auto rounded-xl bg-black/25 p-3">
              {zoomItem.pdfUrl && !zoomItem.pdfUrl.startsWith("blob:") ? (
                <iframe
                  src={`${zoomItem.pdfUrl}#toolbar=1&view=FitH`}
                  title={zoomItem.name}
                  className="h-[72vh] w-full rounded-lg bg-white"
                />
              ) : (
                <div className="mx-auto max-w-[800px]">
                  <RenderedResumeSheet
                    profile={zoomItem.profile}
                    templateId={zoomItem.templateId}
                  />
                </div>
              )}
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
}
