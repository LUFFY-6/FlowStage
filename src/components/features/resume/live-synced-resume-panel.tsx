"use client";

import React, { useState } from "react";
import {
  FileText,
  X,
  Sparkles,
  Loader2,
  Edit3,
  CheckCircle2,
  Plus,
  FolderOpen,
  Maximize2,
  Download,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { RenderedResumeSheet } from "@/components/features/resume/rendered-resume-sheet";
import { getResumeTemplateById } from "@/data/resume-templates-catalog";
import { useFlowStage } from "@/lib/flowstage-store";
import { verifyResumeClaims } from "@/lib/algorithms/fact-verifier";

interface LiveSyncedResumePanelProps {
  onGoEditor: () => void;
  onGoLibrary: () => void;
}

export function LiveSyncedResumePanel({
  onGoEditor,
  onGoLibrary,
}: LiveSyncedResumePanelProps) {
  const {
    resume,
    setResume,
    activeTemplateId,
    savedResumes,
    activeLibraryResumeId,
    activeTargetJob,
    aiConfig,
    hasAiAccess,
    setAiConfigOpen,
    triggerToast,
  } = useFlowStage();

  const [polishingProjectId, setPolishingProjectId] = useState<string | null>(
    null
  );
  const [quickSkill, setQuickSkill] = useState("");
  const [zoomOpen, setZoomOpen] = useState(false);
  const [viewMode, setViewMode] = useState<"sheet" | "interactive">("sheet");
  const [exportingDocx, setExportingDocx] = useState(false);

  const activeLibItem =
    savedResumes.find((r) => r.id === activeLibraryResumeId) ??
    savedResumes[0] ??
    null;

  const tpl = getResumeTemplateById(activeTemplateId);

  const handleRemoveSkill = (skill: string) => {
    setResume((prev) => ({
      ...prev,
      skills: prev.skills.filter((s) => s !== skill),
    }));
    triggerToast(`已移除技能「${skill}」`);
  };

  const handleQuickAddSkill = () => {
    const val = quickSkill.trim();
    if (!val) return;
    if (resume.skills.some((s) => s.toLowerCase() === val.toLowerCase())) {
      setQuickSkill("");
      return;
    }
    setResume((prev) => ({ ...prev, skills: [...prev.skills, val] }));
    setQuickSkill("");
    triggerToast(`已实时添加到技能栏：「${val}」`);
  };

  const handleDownloadDocx = async () => {
    setExportingDocx(true);
    try {
      const fileName = `${activeLibItem?.name || resume.name || "我的简历"}`;
      const res = await fetch("/api/resume-export-docx", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          profile: resume,
          templateId: tpl.id,
          density: "standard",
          fileName,
        }),
      });
      if (!res.ok) throw new Error("导出 Word 失败");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${fileName}.docx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      triggerToast(`已导出最新纯净 Word：${fileName}.docx`);
    } catch (err) {
      triggerToast(err instanceof Error ? err.message : "导出失败");
    } finally {
      setExportingDocx(false);
    }
  };

  const handleAiPolishProject = async (projectId: string) => {
    const proj = resume.projects.find((p) => p.id === projectId);
    if (!proj) return;
    if (!hasAiAccess) {
      setAiConfigOpen(true);
      triggerToast("请先配置 API Key，即可调用大模型按目标岗位润色项目经历");
      return;
    }

    setPolishingProjectId(projectId);
    try {
      const targetRoleLabel = activeTargetJob
        ? `${activeTargetJob.company} · ${activeTargetJob.title}`
        : resume.targetRole;
      const bulletText = proj.highlights.join("\n");
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          task: "refine",
          apiKey: aiConfig.apiKey,
          baseUrl: aiConfig.baseUrl,
          model: aiConfig.model,
          allowServerFallback: true,
          projectName: proj.name,
          targetRole: targetRoleLabel,
          bulletText,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "AI 润色失败");

      const upgradedText: string =
        data?.rewritten?.["1"] || data?.rewritten?.["2"] || bulletText;
      const upgradedBullets = upgradedText
        .split(/\n+/)
        .map((line: string) => line.replace(/^[-•*\d.\s]+/, "").trim())
        .filter(Boolean);

      if (upgradedBullets.length > 0) {
        const audit = verifyResumeClaims(bulletText, upgradedBullets.join("。"));
        setResume((prev) => ({
          ...prev,
          projects: prev.projects.map((p) =>
            p.id === projectId ? { ...p, highlights: upgradedBullets } : p
          ),
        }));
        triggerToast(
          audit.unverifiedMetrics.length > 0
            ? `已润色「${proj.name}」· ${audit.summaryText}`
            : `已按目标岗位润色「${proj.name}」（忠实度 ${audit.faithfulnessScore}%，与原经历一致）`
        );
      }
    } catch (err) {
      triggerToast(err instanceof Error ? err.message : "AI 润色失败");
    } finally {
      setPolishingProjectId(null);
    }
  };

  return (
    <div className="double-bezel xl:sticky xl:top-20">
      <Card className="p-5 space-y-4 border border-white/12 bg-[#15121b]/95">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <FileText className="w-4 h-4 text-[#e8d5ce] shrink-0" />
            <h2 className="text-sm font-bold text-white truncate">
              当前主简历：
              <span className="text-[#e8d5ce]">
                {activeLibItem ? activeLibItem.name : resume.name || "未命名简历"}
              </span>
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <div className="inline-flex rounded-full bg-black/40 border border-white/10 p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => setViewMode("sheet")}
                className={`rounded-full px-2.5 py-0.5 cursor-pointer ${
                  viewMode === "sheet"
                    ? "bg-white text-black font-semibold"
                    : "text-fg-muted hover:text-white"
                }`}
              >
                A4 成稿
              </button>
              <button
                type="button"
                onClick={() => setViewMode("interactive")}
                className={`rounded-full px-2.5 py-0.5 cursor-pointer ${
                  viewMode === "interactive"
                    ? "bg-white text-black font-semibold"
                    : "text-fg-muted hover:text-white"
                }`}
              >
                快捷改词
              </button>
            </div>
            <Button size="sm" variant="outline" onClick={() => setZoomOpen(true)}>
              <Maximize2 className="w-3.5 h-3.5 text-[#e8d5ce]" />
            </Button>
            <Button size="sm" variant="outline" onClick={onGoLibrary}>
              <FolderOpen className="w-3.5 h-3.5 text-[#e8d5ce]" />
            </Button>
            <Button size="sm" variant="outline" onClick={onGoEditor}>
              <Edit3 className="w-3.5 h-3.5 text-[#e8d5ce]" />
            </Button>
            <Button
              size="sm"
              variant="default"
              disabled={exportingDocx}
              onClick={() => void handleDownloadDocx()}
            >
              {exportingDocx ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              <span>Word</span>
            </Button>
          </div>
        </div>

        {viewMode === "sheet" ? (
          <div className="max-h-[780px] overflow-y-auto rounded-xl bg-black/30 p-3">
            <RenderedResumeSheet profile={resume} templateId={tpl.id} compact />
          </div>
        ) : (
          <div className="rounded-2xl bg-white text-[#18181b] p-5 sm:p-6 shadow-xl space-y-5 max-h-[760px] overflow-y-auto">
            <div className="border-b border-zinc-200 pb-3.5 flex items-start justify-between gap-4">
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-baseline gap-2.5">
                  <h3 className="text-xl font-bold tracking-tight text-zinc-900">
                    {resume.name || "未填姓名"}
                  </h3>
                  <span className="text-xs text-zinc-500">
                    {resume.phone}
                    {resume.email ? ` · ${resume.email}` : ""}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {resume.targetRole && (
                    <span className="inline-flex items-center rounded bg-zinc-900 text-white px-2.5 py-0.5 text-xs font-semibold">
                      求职意向：{resume.targetRole}
                    </span>
                  )}
                  <span className="text-xs text-zinc-600">
                    {resume.education.school}
                    {resume.education.major ? ` · ${resume.education.major}` : ""}
                  </span>
                </div>
              </div>
              {resume.avatarDataUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={resume.avatarDataUrl}
                  alt="证件照"
                  className="h-18 w-14 rounded-lg object-cover border border-zinc-200 shrink-0"
                />
              )}
            </div>

            {/* Live Skills */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-zinc-900 border-l-3 border-zinc-900 pl-2">
                  核心专业技能（{resume.skills.length} 项）
                </h4>
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                  <CheckCircle2 className="w-3 h-3" />
                  <span>实时同步</span>
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {resume.skills.map((skill) => (
                  <span
                    key={skill}
                    className="inline-flex items-center gap-1 rounded-md bg-zinc-100 border border-zinc-200 px-2.5 py-1 text-xs font-medium text-zinc-800"
                  >
                    <span>{skill}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveSkill(skill)}
                      className="text-zinc-400 hover:text-rose-600 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  value={quickSkill}
                  onChange={(e) => setQuickSkill(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleQuickAddSkill();
                    }
                  }}
                  placeholder="补充一项技能，回车即加入..."
                  className="flex-1 rounded-lg bg-zinc-50 border border-zinc-200 px-3 py-1.5 text-xs text-zinc-800 outline-none focus:border-zinc-500"
                />
                <button
                  type="button"
                  onClick={handleQuickAddSkill}
                  className="inline-flex items-center gap-1 rounded-lg bg-zinc-900 hover:bg-zinc-700 text-white px-3 py-1.5 text-xs font-medium cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>添加</span>
                </button>
              </div>
            </div>

            {/* Work Experiences */}
            {(resume.workExperiences?.length ?? 0) > 0 && (
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-zinc-900 border-l-3 border-zinc-900 pl-2">
                  工作 / 实习经历
                </h4>
                {resume.workExperiences!.map((it) => (
                  <div
                    key={it.id}
                    className="rounded-xl bg-zinc-50 border border-zinc-200/80 p-3.5 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="text-xs font-bold text-zinc-900">
                        {it.company} · {it.role}
                      </div>
                      <div className="text-[11px] text-zinc-500">{it.period}</div>
                    </div>
                    <ul className="space-y-1 text-xs leading-relaxed text-zinc-700 list-disc pl-4">
                      {it.highlights.map((h, i) => (
                        <li key={i}>{h}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}

            {/* Projects */}
            {resume.projects.length > 0 && (
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-zinc-900 border-l-3 border-zinc-900 pl-2">
                  核心项目经历
                </h4>
                {resume.projects.map((proj) => (
                  <div
                    key={proj.id}
                    className="rounded-xl bg-zinc-50 border border-zinc-200/80 p-3.5 space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="text-xs font-bold text-zinc-900">
                          {proj.name}
                        </div>
                        <div className="text-[11px] text-zinc-500">
                          {proj.role} · {proj.period}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={polishingProjectId === proj.id}
                        onClick={() => void handleAiPolishProject(proj.id)}
                        className="inline-flex items-center gap-1 rounded-full bg-zinc-900 hover:bg-zinc-700 text-white px-3 py-1 text-[11px] font-medium cursor-pointer disabled:opacity-60"
                      >
                        {polishingProjectId === proj.id ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <Sparkles className="w-3 h-3" />
                        )}
                        <span>
                          {polishingProjectId === proj.id ? "润色中..." : "AI 按岗位润色"}
                        </span>
                      </button>
                    </div>
                    <ul className="space-y-1 text-xs leading-relaxed text-zinc-700 list-disc pl-4">
                      {proj.highlights.map((h, i) => (
                        <li key={i}>{h}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </Card>

      <Dialog
        open={zoomOpen}
        onClose={() => setZoomOpen(false)}
        title={`放大查看 · ${activeLibItem ? activeLibItem.name : resume.name || "当前简历"}`}
        className="max-w-[92vw] w-[960px]"
      >
        <div className="p-4 sm:p-6 max-h-[82vh] overflow-y-auto">
          <div className="mx-auto max-w-[820px]">
            <RenderedResumeSheet profile={resume} templateId={tpl.id} />
          </div>
        </div>
      </Dialog>
    </div>
  );
}
