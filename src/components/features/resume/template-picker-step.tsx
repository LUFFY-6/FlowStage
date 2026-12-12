"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  BookmarkPlus,
  Printer,
  ArrowLeft,
  Sparkles,
  Loader2,
  Palette,
  FolderOpen,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useFlowStage } from "@/lib/flowstage-store";
import {
  NAMED_RESUME_TEMPLATES,
  getResumeTemplateById,
} from "@/data/resume-templates-catalog";
import { RenderedResumeSheet } from "@/components/features/resume/rendered-resume-sheet";

interface TemplatePickerStepProps {
  onBackToProfile: () => void;
  onGoLibrary: () => void;
  onExportPdf: () => void;
}

export function TemplatePickerStep({
  onBackToProfile,
  onGoLibrary,
  onExportPdf,
}: TemplatePickerStepProps) {
  const {
    resume,
    setResume,
    activeTemplateId,
    setActiveTemplateId,
    activeTargetJob,
    saveResumeToLibrary,
    aiConfig,
    hasAiAccess,
    setAiConfigOpen,
    triggerToast,
  } = useFlowStage();

  const currentTpl = getResumeTemplateById(activeTemplateId);
  const [customSaveName, setCustomSaveName] = useState("");
  const [polishingAll, setPolishingAll] = useState(false);

  const handleSaveToLibrary = () => {
    const defaultName = activeTargetJob
      ? `${activeTargetJob.title} · ${currentTpl.name}`
      : `${resume.name || "我的简历"} · ${currentTpl.name}`;
    const finalName = customSaveName.trim() || defaultName;
    saveResumeToLibrary({
      name: finalName,
      templateId: currentTpl.id,
      templateTitle: currentTpl.name,
      profile: resume,
    });
    setCustomSaveName("");
    triggerToast(`已将「${finalName}」存入我的简历库！可随时重命名或对比不同岗位`);
    onGoLibrary();
  };

  // 1-click AI polish for the first project or work experience directly from template stage
  const handleQuickAiBeautify = async () => {
    if (!hasAiAccess) {
      setAiConfigOpen(true);
      triggerToast("请先配置您的大模型 API Key，即可一键用 AI 美化包装简历经历！");
      return;
    }
    const targetProj = resume.projects[0];
    const targetWork = (resume.workExperiences || [])[0];
    if (!targetProj && !targetWork) {
      triggerToast("请先在第一步填写至少一段项目或实习经历，再用 AI 美化包装");
      return;
    }
    setPolishingAll(true);
    try {
      const rawText = targetProj
        ? targetProj.highlights.join("\n")
        : targetWork!.highlights.join("\n");
      const title = targetProj
        ? targetProj.name
        : `${targetWork!.company} ${targetWork!.role}`;

      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          task: "polish_experience",
          apiKey: aiConfig.apiKey,
          baseUrl: aiConfig.baseUrl,
          model: aiConfig.model,
          allowServerFallback: true,
          targetRole: activeTargetJob?.title || resume.targetRole || "校招岗位",
          projectName: title,
          bulletText: rawText,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "AI 美化失败");
      const bullets = Array.isArray(data.bullets)
        ? (data.bullets as string[]).filter(Boolean)
        : [];
      if (bullets.length > 0) {
        if (targetProj) {
          setResume((prev) => ({
            ...prev,
            projects: prev.projects.map((p, idx) =>
              idx === 0 ? { ...p, highlights: bullets } : p
            ),
          }));
        } else if (targetWork) {
          setResume((prev) => ({
            ...prev,
            workExperiences: (prev.workExperiences || []).map((w, idx) =>
              idx === 0 ? { ...w, highlights: bullets } : w
            ),
          }));
        }
        triggerToast(`AI 已美化包装「${title}」并实时更新到右侧 A4 简历！`);
      }
    } catch (err) {
      triggerToast(err instanceof Error ? err.message : "AI 美化失败");
    } finally {
      setPolishingAll(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Top Action Bar */}
      <div className="rounded-2xl bg-[#181420]/90 border border-[#e8d5ce]/25 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <Button size="sm" variant="outline" onClick={onBackToProfile}>
            <ArrowLeft className="w-4 h-4" />
            <span>返回改档案</span>
          </Button>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="emerald">第二步 · 0 秒一键换肤</Badge>
            <span className="text-sm font-bold text-white">
              当前模板：{currentTpl.name}（{currentTpl.styleTag}）
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            value={customSaveName}
            onChange={(e) => setCustomSaveName(e.target.value)}
            placeholder="给这份简历起个名（选填）..."
            className="h-9 w-48 rounded-full bg-black/40 border border-white/15 px-3.5 text-xs text-white placeholder:text-white/35 outline-none focus:border-[#e8d5ce]/55"
          />
          <Button size="sm" variant="default" onClick={handleSaveToLibrary}>
            <BookmarkPlus className="w-3.5 h-3.5" />
            <span>存入我的简历库</span>
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={polishingAll}
            onClick={() => void handleQuickAiBeautify()}
          >
            {polishingAll ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5 text-[#e8d5ce]" />
            )}
            <span>AI 美化经历</span>
          </Button>
          <Button size="sm" variant="outline" onClick={onExportPdf}>
            <Printer className="w-3.5 h-3.5 text-[#e8d5ce]" />
            <span>导出高清 PDF</span>
          </Button>
        </div>
      </div>

      {/* Main 5 : 7 Split — Left 12 Named Templates, Right Live Pixel-Perfect A4 */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left 5 Cols: 12 Named Templates Grid */}
        <div className="xl:col-span-5 double-bezel">
          <Card className="p-5 space-y-4 border border-white/12">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold text-white">
                <Palette className="w-4 h-4 text-[#e8d5ce]" />
                <span>挑选高颜值模板（共 {NAMED_RESUME_TEMPLATES.length} 套）</span>
              </div>
              <span className="text-xs text-fg-muted">点击即刻套用，不丢信息</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[780px] overflow-y-auto pr-1">
              {NAMED_RESUME_TEMPLATES.map((tpl) => {
                const selected = tpl.id === currentTpl.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => {
                      setActiveTemplateId(tpl.id);
                      triggerToast(`已切换至「${tpl.name}」模板，您的全部档案已自动排版套入`);
                    }}
                    className={`group rounded-2xl p-3.5 text-left transition-all cursor-pointer border ${
                      selected
                        ? "bg-white/[0.11] border-[#e8d5ce]/70 shadow-[0_0_24px_rgba(232,213,206,0.18)]"
                        : "bg-white/[0.03] hover:bg-white/[0.07] border-white/10"
                    }`}
                  >
                    {/* Mini Visual Layout Preview Thumbnail */}
                    <div className="h-24 w-full rounded-xl bg-white overflow-hidden border border-black/10 mb-3 flex flex-col">
                      {tpl.layout === "dark-left-sidebar" || tpl.layout === "light-left-sidebar" ? (
                        <div className="flex h-full w-full">
                          <div
                            className="w-1/3 h-full p-2 space-y-1.5"
                            style={{
                              backgroundColor:
                                tpl.layout === "dark-left-sidebar"
                                  ? tpl.primary
                                  : tpl.tint,
                            }}
                          >
                            <div className="h-4 w-4 rounded-full bg-white/80 mx-auto" />
                            <div className="h-1.5 w-3/4 mx-auto rounded bg-current opacity-30" />
                            <div className="h-1 w-full rounded bg-current opacity-20" />
                          </div>
                          <div className="flex-1 p-2 space-y-1.5">
                            <div
                              className="h-2 w-1/2 rounded"
                              style={{ backgroundColor: tpl.primary }}
                            />
                            <div className="h-1.5 w-full rounded bg-zinc-200" />
                            <div className="h-1.5 w-5/6 rounded bg-zinc-200" />
                            <div
                              className="h-1.5 w-1/3 rounded mt-2"
                              style={{ backgroundColor: tpl.primary }}
                            />
                            <div className="h-1.5 w-full rounded bg-zinc-200" />
                          </div>
                        </div>
                      ) : tpl.layout === "top-banner-pro" || tpl.layout === "photo-left-header" ? (
                        <>
                          <div
                            className="h-7 w-full px-2.5 flex items-center justify-between"
                            style={{ backgroundColor: tpl.primary }}
                          >
                            <div className="h-2 w-12 rounded bg-white/90" />
                            <div className="h-4 w-3.5 rounded-sm bg-white/75" />
                          </div>
                          <div className="p-2 space-y-1.5 flex-1">
                            <div
                              className="h-1.5 w-1/3 rounded"
                              style={{ backgroundColor: tpl.primary }}
                            />
                            <div className="h-1.5 w-full rounded bg-zinc-200" />
                            <div className="h-1.5 w-4/5 rounded bg-zinc-200" />
                            <div className="h-1.5 w-3/4 rounded bg-zinc-200" />
                          </div>
                        </>
                      ) : tpl.layout === "dual-column-editorial" || tpl.layout === "left-card-split" ? (
                        <>
                          <div
                            className="h-1.5 w-full"
                            style={{ backgroundColor: tpl.primary }}
                          />
                          <div className="p-2 grid grid-cols-12 gap-1.5 flex-1">
                            <div className="col-span-5 space-y-1.5 border-r border-zinc-200 pr-1">
                              <div
                                className="h-1.5 w-2/3 rounded"
                                style={{ backgroundColor: tpl.primary }}
                              />
                              <div className="h-1 w-full rounded bg-zinc-200" />
                              <div className="h-1 w-4/5 rounded bg-zinc-200" />
                            </div>
                            <div className="col-span-7 space-y-1.5">
                              <div
                                className="h-1.5 w-1/2 rounded"
                                style={{ backgroundColor: tpl.primary }}
                              />
                              <div className="h-1 w-full rounded bg-zinc-200" />
                              <div className="h-1 w-5/6 rounded bg-zinc-200" />
                              <div className="h-1 w-full rounded bg-zinc-200" />
                            </div>
                          </div>
                        </>
                      ) : tpl.layout === "academic-centered" ? (
                        <div className="p-2.5 space-y-1.5 flex-1">
                          <div
                            className="h-2 w-1/3 mx-auto rounded"
                            style={{ backgroundColor: tpl.primary }}
                          />
                          <div className="h-1 w-1/2 mx-auto rounded bg-zinc-300" />
                          <div
                            className="h-0.5 w-full my-1"
                            style={{ backgroundColor: tpl.primary }}
                          />
                          <div className="h-1.5 w-full rounded bg-zinc-200" />
                          <div className="h-1.5 w-5/6 rounded bg-zinc-200" />
                        </div>
                      ) : (
                        <div className="p-2.5 space-y-1.5 flex-1">
                          <div className="flex justify-between items-center">
                            <div
                              className="h-2 w-1/3 rounded"
                              style={{ backgroundColor: tpl.primary }}
                            />
                            <div className="h-3.5 w-3 rounded-sm bg-zinc-300" />
                          </div>
                          <div
                            className="h-0.5 w-full"
                            style={{ backgroundColor: tpl.primary }}
                          />
                          <div className="h-1.5 w-full rounded bg-zinc-200" />
                          <div className="h-1.5 w-4/5 rounded bg-zinc-200" />
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-1.5">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span
                          className="h-2.5 w-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: tpl.primary }}
                        />
                        <span className="text-sm font-bold text-white truncate">
                          {tpl.name}
                        </span>
                      </div>
                      {selected && (
                        <CheckCircle2 className="w-4 h-4 text-[#e8d5ce] shrink-0" />
                      )}
                    </div>
                    <div className="mt-1 text-[11px] text-fg-secondary truncate">
                      {tpl.styleTag}
                    </div>
                    <div className="mt-0.5 text-[10.5px] text-fg-muted truncate">
                      {tpl.scene}
                    </div>
                  </button>
                );
              })}
            </div>
          </Card>
        </div>

        {/* Right 7 Cols: Live 100% Pixel-Perfect A4 Resume Preview */}
        <div className="xl:col-span-7 double-bezel">
          <Card className="p-4 sm:p-5 space-y-3 border border-white/12">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-[#e8d5ce]">
                A4 预览 · {currentTpl.name}
              </span>
              <button
                type="button"
                onClick={onGoLibrary}
                className="inline-flex items-center gap-1 text-fg-secondary hover:text-white cursor-pointer"
              >
                <FolderOpen className="w-3.5 h-3.5 text-[#e8d5ce]" />
                <span>查看我的简历库</span>
              </button>
            </div>
            <div className="max-h-[820px] overflow-auto rounded-xl bg-zinc-200/90 p-3 sm:p-5">
              <RenderedResumeSheet
                profile={resume}
                templateId={currentTpl.id}
              />
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
