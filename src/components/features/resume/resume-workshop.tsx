"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Radio,
  Download,
  BookmarkCheck,
  Maximize2,
  Loader2,
  ChevronDown,
  ChevronUp,
  FileText,
  Printer,
  LayoutGrid,
  Palette,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { ProfileInfoStep } from "@/components/features/resume/profile-info-step";
import { RenderedResumeSheet } from "@/components/features/resume/rendered-resume-sheet";
import { TemplatesGallery } from "@/components/features/templates/templates-gallery";
import { ResumeLibraryTab } from "@/components/features/resume/resume-library-tab";
import { LiveSyncedResumePanel } from "@/components/features/resume/live-synced-resume-panel";
import { JdRadarPanel } from "@/components/features/resume/jd-radar-panel";
import { AcademicAlignmentPanel } from "@/components/features/resume/academic-alignment-panel";
import {
  RESUME_FORMATS,
  RESUME_COLOR_THEMES,
  encodeResumeStyleId,
  resolveResumeStyle,
  type ResumeFormatId,
  type ResumeColorId,
} from "@/data/resume-templates-catalog";
import type { ResumeDensity } from "@/lib/docx-resume-generator";
import { useFlowStage, type WorkflowTrack } from "@/lib/flowstage-store";
import { analyzeJdMatch } from "@/lib/resume-intelligence";
import { printWithOrientation } from "@/lib/print-helper";
import {
  RESUME_MODE_META,
  resolveDefaultResumeMode,
  type ResumeMode,
} from "@/lib/resume-mode-config";
import type { ResumeProfile } from "@/data/mocks/resume-mock";

type ModuleKey = "studio" | "refine-jd" | "library";

export function ResumeWorkshop() {
  const searchParams = useSearchParams();
  const {
    accountScope,
    workflowTrack,
    resume,
    setResume,
    importBasicProfileFromTrack,
    jdText,
    setJdText,
    activeTemplateId,
    setActiveTemplateId,
    activeTargetJob,
    setActiveTargetJob,
    savedResumes,
    activeLibraryResumeId,
    setActiveLibraryResume,
    saveResumeToLibrary,
    aiConfig,
    triggerToast,
  } = useFlowStage();

  const [activeModule, setActiveModule] = useState<ModuleKey>("studio");
  const [resumeMode, setResumeMode] = useState<ResumeMode>(() =>
    resolveDefaultResumeMode(workflowTrack)
  );
  const [transformingMode, setTransformingMode] = useState(false);
  const [resumeFontPx, setResumeFontPx] = useState<number>(12);
  const density: ResumeDensity =
    resumeFontPx <= 11
      ? "compact"
      : resumeFontPx >= 13.5
      ? "relaxed"
      : "standard";
  const [exportingDocx, setExportingDocx] = useState(false);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [showOriginalWordBank, setShowOriginalWordBank] = useState(true);

  useEffect(() => {
    setResumeMode(resolveDefaultResumeMode(workflowTrack));
  }, [workflowTrack]);

  const modeMeta = RESUME_MODE_META[resumeMode];
  const careerMode = resumeMode === "career";
  const displayProfile = careerMode ? resume : { ...resume, targetRole: "" };

  const handleAiModeTransform = async () => {
    setTransformingMode(true);
    try {
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          task: "resume_mode_transform",
          apiKey: aiConfig.apiKey,
          baseUrl: aiConfig.baseUrl,
          model: aiConfig.model,
          allowServerFallback: true,
          userProfileJson: JSON.stringify(displayProfile),
          instruction: resumeMode,
        }),
      });
      const data = await res.json();
      if (res.ok && data?.transformedProfile && data.transformedProfile.name) {
        const nextProfile: ResumeProfile = {
          ...resume,
          ...data.transformedProfile,
          education: {
            ...resume.education,
            ...(data.transformedProfile.education || {}),
          },
        };
        const suffix = resumeMode === "abroad-cv" ? "English CV" : "学术复试版";
        setResume(nextProfile);
        saveResumeToLibrary({
          name: `${nextProfile.name || "我的简历"} · ${suffix}`,
          templateId: resolvedStyle.compositeId,
          templateTitle: resolvedStyle.displayName,
          profile: nextProfile,
        });
        triggerToast(`已生成「${suffix}」并另存副本至我的简历库（原版不受影响）`);
      } else {
        triggerToast(data?.error || "AI 转换失败，请核对 API 配置");
      }
    } catch {
      triggerToast("网络异常，请重试");
    } finally {
      setTransformingMode(false);
    }
  };

  const resolvedStyle = resolveResumeStyle(activeTemplateId);

  const handleSelectFormat = (formatId: ResumeFormatId) => {
    setActiveTemplateId(encodeResumeStyleId(formatId, resolvedStyle.color.id));
  };

  const handleSelectColor = (colorId: ResumeColorId) => {
    if (resumeMode === "abroad-cv") {
      const curAbroad = activeTemplateId.startsWith("abroad-")
        ? activeTemplateId.split("::")[0]
        : "abroad-lse";
      setActiveTemplateId(`${curAbroad}::${colorId}`);
      return;
    }
    setActiveTemplateId(encodeResumeStyleId(resolvedStyle.format.id, colorId));
  };

  useEffect(() => {
    const tab = searchParams.get("tab");
    if (tab === "refine-jd") {
      setActiveModule("refine-jd");
    } else if (tab === "library" || tab === "templates") {
      setActiveModule("library");
      if (tab === "templates") setShowOriginalWordBank(true);
    } else if (tab === "studio" || tab === "profile" || tab === "editor") {
      setActiveModule("studio");
    }

    const jobIdParam = searchParams.get("jobId");
    if (jobIdParam && careerMode && typeof window !== "undefined") {
      try {
        const raw =
          window.localStorage.getItem(`fs-u:${accountScope}:collectedJobs`) ||
          window.localStorage.getItem("flowstage-collected-jobs-v1");
        if (raw) {
          const parsed = JSON.parse(raw) as {
            id: string;
            title: string;
            company: string;
            salary?: string;
            source?: string;
            jd: string;
          }[];
          const hit = Array.isArray(parsed)
            ? parsed.find((j) => j.id === jobIdParam)
            : null;
          if (hit) {
            setActiveTargetJob({
              id: hit.id,
              title: hit.title,
              company: hit.company,
              salary: hit.salary,
              source: hit.source,
            });
            setJdText(
              `目标岗位：${hit.title}（${hit.company} · ${hit.salary || "薪资面议"}）\n${hit.jd}`
            );
          }
        }
      } catch {
        // ignore
      }
    }
  }, [searchParams, accountScope, careerMode, setActiveTargetJob, setJdText]);

  const jdAnalysis = careerMode ? analyzeJdMatch(resume, jdText) : null;

  const handleExportPureDocx = async () => {
    setExportingDocx(true);
    try {
      const normalizedProfile = {
        ...displayProfile,
        targetRole: careerMode ? resume.targetRole?.trim() || activeTargetJob?.title || "" : "",
      };
      const fileName = `${resume.name?.trim() || "我的简历"}-${resolvedStyle.format.name}`;
      const res = await fetch("/api/resume-export-docx", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          profile: normalizedProfile,
          templateId: resolvedStyle.compositeId,
          density,
          resumeMode,
          fileName,
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "导出 Word 失败");
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${fileName}.docx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      triggerToast(`已导出 ${fileName}.docx`);
    } catch (err) {
      triggerToast(err instanceof Error ? err.message : "导出 Word 失败");
    } finally {
      setExportingDocx(false);
    }
  };

  const handleExportVectorPdf = () => {
    triggerToast("正在调起矢量 A4 简历打印 / 另存为 PDF...");
    window.setTimeout(() => {
      printWithOrientation("a4-portrait");
    }, 120);
  };

  const handleSaveToLibrary = () => {
    const defaultName = careerMode && activeTargetJob
      ? `${activeTargetJob.title} · ${resolvedStyle.displayName}`
      : `${resume.name?.trim() || "我的简历"} · ${resolvedStyle.displayName}`;
    saveResumeToLibrary({
      name: defaultName,
      templateId: resolvedStyle.compositeId,
      templateTitle: resolvedStyle.displayName,
      profile: resume,
    });
    triggerToast(`已存入我的简历库并设为当前主简历：「${defaultName}」`);
  };

  const MODE_PILLS: { id: ModuleKey; label: string }[] = [
    { id: "studio", label: "① 精修与实时成稿" },
    {
      id: "refine-jd",
      label:
        resumeMode === "career"
          ? `${modeMeta.alignTabLabel} (${jdAnalysis?.matchScore ?? 0}%)`
          : modeMeta.alignTabLabel,
    },
    { id: "library", label: `③ 我的简历库 (${savedResumes.length})` },
  ];

  return (
    <>
      <div className="mx-auto max-w-[1820px] px-4 pt-3 pb-10 sm:px-6 lg:px-8 no-print">
        {/* Serene Single-Row Workshop Header */}
        <div className="mb-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-sans text-2xl sm:text-3xl font-bold tracking-tight text-white">
              {modeMeta.pageTitle}
            </h1>
            {/* Tri-Mode Switcher: Career / Academic (Baoyan & Kaoyan) / English CV (Abroad) */}
            <div className="inline-flex items-center rounded-full bg-white/[0.05] border border-white/12 p-0.5 text-[11px]">
              {(["career", "academic", "abroad-cv"] as ResumeMode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setResumeMode(m)}
                  className={`rounded-full px-2.5 py-1 transition-all cursor-pointer ${
                    resumeMode === m
                      ? "bg-[#e8d5ce] text-black font-semibold"
                      : "text-fg-secondary hover:text-white"
                  }`}
                >
                  {RESUME_MODE_META[m].shortLabel}
                </button>
              ))}
            </div>
            {/* Cross-track safe basic info import (keeps each track isolated while avoiding re-typing) */}
            <select
              defaultValue=""
              aria-label="从其他赛道导入基础信息"
              onChange={(e) => {
                const src = e.target.value as WorkflowTrack | "";
                if (!src) return;
                const ok = importBasicProfileFromTrack(src);
                e.target.value = "";
                triggerToast(
                  ok
                    ? "已仅导入姓名/学校/专业/GPA等基础信息（当前赛道项目与排版不受影响）"
                    : "该赛道暂无可导入的已保存简历信息"
                );
              }}
              className="rounded-full bg-white/[0.05] border border-white/12 px-2.5 py-1 text-[11px] text-[#e8d5ce] outline-none cursor-pointer"
            >
              <option value="" className="bg-[#171419] text-white">
                同步其他赛道基础资料...
              </option>
              {(
                [
                  { id: "career", label: "从「求职」导入姓名/学历" },
                  { id: "baoyan", label: "从「保研」导入姓名/学历" },
                  { id: "kaoyan", label: "从「考研」导入姓名/学历" },
                  { id: "abroad", label: "从「留学」导入姓名/学历" },
                ] as { id: WorkflowTrack; label: string }[]
              )
                .filter((x) => x.id !== workflowTrack)
                .map((opt) => (
                  <option key={opt.id} value={opt.id} className="bg-[#171419] text-white">
                    {opt.label}
                  </option>
                ))}
            </select>
            {savedResumes.length > 0 && (
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.06] border border-[#e8d5ce]/30 px-3 py-1 text-xs">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shrink-0" />
                <span className="text-fg-muted shrink-0">当前主简历</span>
                <select
                  value={activeLibraryResumeId || savedResumes[0]?.id || ""}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setActiveLibraryResume(nextId);
                    const picked = savedResumes.find((r) => r.id === nextId);
                    if (picked) {
                      triggerToast(`全站已切换当前主简历为「${picked.name}」`);
                    }
                  }}
                  aria-label="切换全局当前启用简历"
                  className="bg-transparent text-white font-semibold outline-none cursor-pointer max-w-[180px] truncate"
                >
                  {savedResumes.map((r) => (
                    <option key={r.id} value={r.id} className="bg-[#171419] text-white">
                      {r.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
            {careerMode && activeTargetJob && (
              <span className="hidden xl:inline-flex items-center gap-1.5 rounded-full bg-white/[0.05] border border-white/12 px-3 py-1 text-xs text-[#e8d5ce]">
                对齐：{activeTargetJob.company} · {activeTargetJob.title}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1 rounded-full bg-white/[0.06] border border-white/[0.14] p-1 shadow-[0_10px_28px_rgba(0,0,0,0.36),inset_0_1px_0_rgba(255,255,255,0.14)] backdrop-blur-2xl">
            {MODE_PILLS.map((pill) => {
              const active = activeModule === pill.id;
              return (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setActiveModule(pill.id)}
                  className={`relative rounded-full px-4 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? "text-[#f4f5f2] font-semibold"
                      : "text-[#a5a8a2] hover:text-white"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="resume-workshop-tab-pill"
                      transition={{ type: "spring", stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-gradient-to-b from-white/[0.16] to-white/[0.05] shadow-[inset_0_0_0_1px_rgba(236,236,232,0.24)]"
                    />
                  )}
                  <span className="relative z-10">{pill.label}</span>
                </button>
              );
            })}
          </div>

          <Link href="/studio">
            <Button size="sm" variant="default">
              <Radio className="w-3.5 h-3.5" />
              <span>{modeMeta.stageBtnLabel}</span>
            </Button>
          </Link>
        </div>

        {/* Mode-Specific Guidance & 1-Click AI Mode Transform Strip (Academic / English CV) */}
        {resumeMode !== "career" && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#e8d5ce]/[0.07] border border-[#e8d5ce]/25 px-4 py-2.5 text-xs">
            <span className="text-[#f5e7e1]">{modeMeta.guidanceBanner}</span>
            {modeMeta.aiActionLabel && (
              <Button
                size="sm"
                onClick={() => void handleAiModeTransform()}
                disabled={transformingMode}
                className="gap-1.5 bg-[#e8d5ce] text-black hover:bg-[#f2e3dd]"
              >
                {transformingMode ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                <span>{transformingMode ? "AI 转换中..." : modeMeta.aiActionLabel}</span>
              </Button>
            )}
          </div>
        )}

        <AnimatePresence mode="wait">
          {/* TAB 1: WYSIWYG Split Studio */}
          {activeModule === "studio" && (
            <motion.div
              key="studio"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
              className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start"
            >
              {/* Left 5 Cols: Independent Scroll Accordion Profile Form */}
              <div className="xl:col-span-5 xl:h-[calc(100vh-170px)] xl:overflow-y-auto xl:pr-2 overscroll-contain">
                <ProfileInfoStep resumeMode={resumeMode} />
              </div>

              {/* Right 7 Cols: Independent Scroll Live A4 Sheet + 2-Step Format × Color Selector */}
              <div className="xl:col-span-7 xl:h-[calc(100vh-170px)] xl:overflow-y-auto xl:pr-1 overscroll-contain space-y-3.5">
                <div className="rounded-[22px] bg-gradient-to-br from-white/[0.08] via-[#131b2e]/42 to-[#070b15]/52 border border-white/[0.14] backdrop-blur-2xl backdrop-saturate-150 shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_18px_48px_rgba(0,0,0,0.42)] p-4 space-y-3">
                  {/* Top Bar: Density + Actions */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <div className="inline-flex items-center gap-2 rounded-full bg-black/40 border border-white/10 px-3 py-1 text-[11px]">
                        <span className="text-fg-muted shrink-0">字体大小</span>
                        <span className="text-[10px] text-white/50">A</span>
                        <input
                          type="range"
                          min={10}
                          max={15}
                          step={0.5}
                          value={resumeFontPx}
                          onChange={(e) => setResumeFontPx(Number(e.target.value))}
                          aria-label="调整简历字体大小"
                          className="w-24 sm:w-28 accent-[#e8d5ce] cursor-pointer"
                        />
                        <span className="text-xs font-semibold text-white/80">A</span>
                        <span className="font-mono text-[#e8d5ce] tabular-nums min-w-[38px] text-right">
                          {resumeFontPx.toFixed(1)}px
                        </span>
                        {resumeFontPx !== 12 && (
                          <button
                            type="button"
                            onClick={() => setResumeFontPx(12)}
                            className="text-[10px] text-fg-muted hover:text-white underline cursor-pointer"
                          >
                            重置
                          </button>
                        )}
                      </div>
                      <span className="hidden sm:inline text-[11px] text-[#e8d5ce]/90">
                        当前：{resolvedStyle.displayName}（{resolvedStyle.format.photoPos}）
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setZoomOpen(true)}
                      >
                        <Maximize2 className="w-3.5 h-3.5 text-[#e8d5ce]" />
                        <span>放大</span>
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={handleSaveToLibrary}
                      >
                        <BookmarkCheck className="w-3.5 h-3.5 text-[#e8d5ce]" />
                        <span>存简历库</span>
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={handleExportVectorPdf}
                      >
                        <Printer className="w-3.5 h-3.5 text-[#e8d5ce]" />
                        <span>矢量 PDF</span>
                      </Button>
                      <Button
                        size="sm"
                        variant="default"
                        disabled={exportingDocx}
                        onClick={() => void handleExportPureDocx()}
                      >
                        {exportingDocx ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Download className="w-3.5 h-3.5" />
                        )}
                        <span>{exportingDocx ? "生成中..." : "下载 Word"}</span>
                      </Button>
                    </div>
                  </div>

                  {/* Step A: Pick Layout Format (10 formats for Career/Academic, 3 authentic International CV formats for Abroad) */}
                  <div className="space-y-1.5 pt-1 border-t border-white/[0.08]">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-white">
                        <LayoutGrid className="w-3.5 h-3.5 text-[#e8d5ce]" />
                        <span>
                          {resumeMode === "abroad-cv"
                            ? "① 选择国际英文 CV 版式（参考 LSE / Oxford / Harvard 真实样张）"
                            : "① 选择排版格式（10 种互不重复 · 全部支持证件照）"}
                        </span>
                      </span>
                      <span className="text-fg-muted">
                        {resumeMode === "abroad-cv"
                          ? "国际规范：无照片/无年龄"
                          : `适用：${resolvedStyle.format.scene}`}
                      </span>
                    </div>
                    {resumeMode === "abroad-cv" ? (
                      <div className="flex flex-wrap gap-1.5">
                        {[
                          {
                            id: "abroad-lse",
                            name: "LSE 英国双栏学术版",
                            tag: "左日期栏 + 课程成绩表",
                          },
                          {
                            id: "abroad-oxford",
                            name: "Oxford 极简横线版",
                            tag: "全大写居中 + 粗分割线",
                          },
                          {
                            id: "abroad-harvard",
                            name: "Harvard / US 经典衬线版",
                            tag: "美式单栏衬线学术 CV",
                          },
                        ].map((ab) => {
                          const activeAb =
                            activeTemplateId.startsWith(ab.id) ||
                            (ab.id === "abroad-lse" &&
                              !activeTemplateId.startsWith("abroad-oxford") &&
                              !activeTemplateId.startsWith("abroad-harvard"));
                          return (
                            <button
                              key={ab.id}
                              type="button"
                              onClick={() =>
                                setActiveTemplateId(
                                  `${ab.id}::${resolvedStyle.color.id}`
                                )
                              }
                              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[11px] transition-all cursor-pointer border ${
                                activeAb
                                  ? "bg-white text-black font-semibold border-white shadow-sm"
                                  : "bg-white/[0.04] text-fg-secondary hover:text-white border-white/10 hover:border-white/25"
                              }`}
                            >
                              <span>{ab.name}</span>
                              <span
                                className={`text-[10px] ${
                                  activeAb ? "text-zinc-500" : "text-fg-muted"
                                }`}
                              >
                                {ab.tag}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {RESUME_FORMATS.map((fmt) => {
                          const active = resolvedStyle.format.id === fmt.id;
                          return (
                            <button
                              key={fmt.id}
                              type="button"
                              onClick={() => handleSelectFormat(fmt.id)}
                              title={`${fmt.tag} · ${fmt.photoPos} · ${fmt.scene}`}
                              className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[11px] transition-all cursor-pointer border ${
                                active
                                  ? "bg-white text-black font-semibold border-white shadow-sm"
                                  : "bg-white/[0.04] text-fg-secondary hover:text-white border-white/10 hover:border-white/25"
                              }`}
                            >
                              <span>{fmt.name}</span>
                              <span
                                className={`text-[10px] ${
                                  active ? "text-zinc-500" : "text-fg-muted"
                                }`}
                              >
                                {fmt.photoPos.replace("证件照", "照")}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Step B: Pick 1 of 10 Independent Color Palettes (10 × 10 = 100 Combos!) */}
                  <div className="flex flex-wrap items-center gap-2 pt-1.5 border-t border-white/[0.08]">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-white shrink-0">
                      <Palette className="w-3.5 h-3.5 text-[#e8d5ce]" />
                      <span>② 自由搭配颜色：</span>
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {RESUME_COLOR_THEMES.map((col) => {
                        const active = resolvedStyle.color.id === col.id;
                        return (
                          <button
                            key={col.id}
                            type="button"
                            onClick={() => handleSelectColor(col.id)}
                            title={col.name}
                            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] transition-all cursor-pointer border ${
                              active
                                ? "bg-white text-black font-semibold border-white shadow-sm"
                                : "bg-white/[0.04] text-fg-secondary hover:text-white border-white/10 hover:border-white/25"
                            }`}
                          >
                            <span
                              className="h-3 w-3 rounded-full shrink-0 border border-white/40"
                              style={{ backgroundColor: col.primary }}
                            />
                            <span>{col.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Live Crisp A4 Preview Canvas */}
                <div className="rounded-[22px] bg-gradient-to-br from-white/[0.06] via-[#0d1322]/45 to-[#060912]/55 border border-white/[0.14] backdrop-blur-2xl backdrop-saturate-150 shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_20px_52px_rgba(0,0,0,0.45)] p-3 sm:p-5">
                  <div className="mx-auto max-w-[794px]">
                    <RenderedResumeSheet
                      profile={displayProfile}
                      templateId={
                        resumeMode === "abroad-cv"
                          ? activeTemplateId
                          : resolvedStyle.compositeId
                      }
                      density={density}
                      fontSizePx={resumeFontPx}
                      resumeMode={resumeMode}
                    />
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* TAB 2: JD Alignment & Live Diff */}
          {activeModule === "refine-jd" && (
            <motion.div
              key="refine-jd"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
              className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start"
            >
              {careerMode ? (
                <>
                  <div className="xl:col-span-6 xl:h-[calc(100vh-170px)] xl:overflow-y-auto xl:pr-2 overscroll-contain">
                    <JdRadarPanel />
                  </div>
                  <div className="xl:col-span-6 xl:h-[calc(100vh-170px)] xl:overflow-y-auto xl:pr-1 overscroll-contain">
                    <LiveSyncedResumePanel
                      onGoEditor={() => setActiveModule("studio")}
                      onGoLibrary={() => setActiveModule("library")}
                    />
                  </div>
                </>
              ) : (
                <>
                  <div className="xl:col-span-6 xl:h-[calc(100vh-170px)] xl:overflow-y-auto xl:pr-2 overscroll-contain">
                    <AcademicAlignmentPanel
                      resumeMode={resumeMode}
                      onGoEditor={() => setActiveModule("studio")}
                    />
                  </div>
                  <div className="rounded-[22px] bg-gradient-to-br from-white/[0.06] via-[#131b2e]/36 to-[#070b15]/48 border border-white/[0.12] backdrop-blur-2xl p-4 xl:col-span-6 xl:h-[calc(100vh-170px)] xl:overflow-y-auto overscroll-contain">
                    <RenderedResumeSheet
                      profile={displayProfile}
                      templateId={
                        resumeMode === "abroad-cv"
                          ? activeTemplateId
                          : resolvedStyle.compositeId
                      }
                      density={density}
                      fontSizePx={resumeFontPx}
                      resumeMode={resumeMode}
                    />
                  </div>
                </>
              )}
            </motion.div>
          )}

          {/* TAB 3: My Resume Library + Collapsible 50 Original Word Bank */}
          {activeModule === "library" && (
            <motion.div
              key="library"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
              className="space-y-6"
            >
              <ResumeLibraryTab
                onLoadToProfile={() => setActiveModule("studio")}
                onLoadToTemplates={() => setShowOriginalWordBank(true)}
                onLoadToCompare={() => setActiveModule("refine-jd")}
              />

              <div className="rounded-2xl bg-[#16131c]/80 border border-white/10 overflow-hidden">
                <button
                  type="button"
                  onClick={() => setShowOriginalWordBank((v) => !v)}
                  className="w-full px-5 py-4 flex items-center justify-between gap-3 hover:bg-white/[0.03] transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 text-left">
                    <FileText className="w-4 h-4 text-[#e8d5ce] shrink-0" />
                    <div>
                      <div className="text-sm font-semibold text-white">
                        原版 Word（.docx）模板参考库（50 套原件）
                      </div>
                      <div className="text-xs text-fg-muted">
                        如需下载或套用传统 Word 原件模板，可点击展开浏览
                      </div>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs text-[#e8d5ce]">
                    <span>{showOriginalWordBank ? "收起模板库" : "展开 50 套原件"}</span>
                    {showOriginalWordBank ? (
                      <ChevronUp className="w-4 h-4" />
                    ) : (
                      <ChevronDown className="w-4 h-4" />
                    )}
                  </span>
                </button>

                {showOriginalWordBank && (
                  <div className="p-5 pt-2 border-t border-white/10">
                    <TemplatesGallery
                      embedded
                      onImportedToWorkshop={() => setActiveModule("studio")}
                      onOpenLibrary={() => setShowOriginalWordBank(false)}
                    />
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Fullscreen Crisp A4 Preview Dialog */}
      <Dialog
        open={zoomOpen}
        onClose={() => setZoomOpen(false)}
        title={`高清全屏预览 · ${resolvedStyle.displayName}`}
        className="max-w-[92vw] w-[960px]"
      >
        <div className="p-4 sm:p-6 max-h-[82vh] overflow-y-auto">
          <div className="mx-auto max-w-[820px]">
            <RenderedResumeSheet
              profile={displayProfile}
              templateId={
                resumeMode === "abroad-cv"
                  ? activeTemplateId
                  : resolvedStyle.compositeId
              }
              density={density}
              fontSizePx={resumeFontPx}
              resumeMode={resumeMode}
            />
          </div>
        </div>
      </Dialog>

      {/* Hidden Vector Print Sheet */}
      <div className="hidden print-only bg-white">
        <RenderedResumeSheet
          profile={displayProfile}
          templateId={
            resumeMode === "abroad-cv"
              ? activeTemplateId
              : resolvedStyle.compositeId
          }
          density={density}
          fontSizePx={resumeFontPx}
          resumeMode={resumeMode}
        />
      </div>
    </>
  );
}
