"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Download,
  ExternalLink,
  Loader2,
  RefreshCw,
  FileText,
  BookmarkCheck,
  Camera,
  CheckCircle2,
  Edit3,
  Maximize2,
  Sparkles,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import type { RealResumeTemplate } from "@/data/real-resume-templates";
import { useFlowStage } from "@/lib/flowstage-store";

interface OriginalWordEditorProps {
  template: RealResumeTemplate;
  onBack: () => void;
  onOpenLibrary?: () => void;
  onBackToProfile?: () => void;
}

function stripLeadingPrefix(val: string | undefined): string {
  if (!val) return "";
  return val
    .replace(
      /^(姓\s*名|电\s*话|手\s*机|邮\s*箱|住\s*址|现\s*居|毕业院校|学\s*校|专\s*业|学\s*历|民\s*族|政治面貌|出生年月|年\s*龄|求职意向)[:：]\s*/i,
      ""
    )
    .trim();
}

export function OriginalWordEditor({
  template,
  onBack,
  onOpenLibrary,
  onBackToProfile,
}: OriginalWordEditorProps) {
  const {
    resume,
    activeTargetJob,
    aiConfig,
    hasAiAccess,
    setAiConfigOpen,
    saveResumeToLibrary,
    triggerToast,
  } = useFlowStage();

  const [statusText, setStatusText] = useState("正在自动将您的个人档案套入原版模板...");
  const [rendering, setRendering] = useState(true);
  const [usedAiEngine, setUsedAiEngine] = useState(false);

  const [uploadedPhotoBase64, setUploadedPhotoBase64] = useState<string>(
    resume.avatarDataUrl || ""
  );

  const [docxUrl, setDocxUrl] = useState<string>(template.downloadUrl);
  const [pdfUrl, setPdfUrl] = useState<string>("");
  const [pdfVersion, setPdfVersion] = useState(1);
  const [editedFileName, setEditedFileName] = useState<string>("");
  const [customSaveName, setCustomSaveName] = useState("");
  const [zoomOpen, setZoomOpen] = useState(false);

  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const hasApiKey = hasAiAccess;

  const runApplyPipeline = useCallback(
    async (options?: {
      photoOverride?: string;
      preferAi?: boolean;
      isActive?: () => boolean;
    }) => {
      const checkActive = options?.isActive ?? (() => true);
      const photoB64 = options?.photoOverride ?? resume.avatarDataUrl ?? uploadedPhotoBase64 ?? "";
      const cleanName = stripLeadingPrefix(resume.name);
      const normalizedProfile = {
        ...resume,
        targetRole: resume.targetRole?.trim() || activeTargetJob?.title || "",
      };

      setRendering(true);
      const shouldTryAi = hasAiAccess && options?.preferAi !== false;

      if (shouldTryAi) {
        try {
          setStatusText(
            `大模型正在按真实排版坐标拆解「${template.title}」（精准区分实习 / 校园 / 教育 / 技能）...`
          );
          const inspectRes = await fetch("/api/resume-docx-edit", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              action: "inspect_visual",
              templateId: template.id,
            }),
          });
          const inspectData = await inspectRes.json();
          if (!inspectRes.ok || !Array.isArray(inspectData.slots)) {
            throw new Error(inspectData.error || "读取模板视觉坐标失败");
          }
          if (!checkActive()) return;

          setStatusText(
            cleanName
              ? `大模型正在将「${cleanName}」的完整档案 100% 语义对齐填入「${template.title}」...`
              : `大模型正在语义对齐「${template.title}」各栏目...`
          );
          const aiRes = await fetch("/api/ai", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              task: "resume_docx_ai_fill",
              apiKey: aiConfig.apiKey,
              baseUrl: aiConfig.baseUrl,
              model: aiConfig.model,
              allowServerFallback: true,
              visualSlots: inspectData.slots,
              userProfileJson: JSON.stringify(normalizedProfile),
            }),
          });
          const aiData = await aiRes.json();
          if (
            !aiRes.ok ||
            !aiData.edits ||
            typeof aiData.edits !== "object" ||
            Object.keys(aiData.edits).length === 0
          ) {
            throw new Error(aiData.error || "大模型返回对齐结果为空");
          }
          if (!checkActive()) return;

          setStatusText("大模型对齐完成，正在写入原版 Word 并由本机 Word 1:1 渲染（约 3 秒）...");
          const applyRes = await fetch("/api/resume-docx-edit", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              action: "apply",
              templateId: template.id,
              edits: aiData.edits,
              photoBase64: photoB64,
            }),
          });
          const applyData = await applyRes.json();
          if (!applyRes.ok) throw new Error(applyData.error || "写入原版 Word 失败");
          if (!checkActive()) return;

          setUsedAiEngine(true);
          setDocxUrl(applyData.docxUrl);
          setPdfUrl(applyData.pdfUrl);
          setEditedFileName(applyData.editedFileName || "");
          setPdfVersion((v) => v + 1);
          triggerToast(
            `大模型已按真实视觉坐标将您的档案 100% 语义对齐写入「${template.title}」！`
          );
          return;
        } catch (aiErr) {
          console.warn("LLM resume_docx_ai_fill fallback to local visual engine:", aiErr);
          if (!checkActive()) return;
          triggerToast(
            `大模型调用异常（${aiErr instanceof Error ? aiErr.message : "连接失败"}），已自动切换本地视觉坐标引擎完成套用。`
          );
        }
      }

      // Fallback / Local Visual-Y-Sorted Engine
      try {
        setStatusText(
          cleanName
            ? `正在通过视觉坐标引擎将「${cleanName}」的档案与照片写入「${template.title}」并由本机 Word 渲染（约 3 秒）...`
            : `正在加载「${template.title}」原版模板...`
        );
        const res = await fetch("/api/resume-docx-edit", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "fill_profile",
            templateId: template.id,
            profile: normalizedProfile,
            photoBase64: photoB64,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "自动套用模板失败");
        if (!checkActive()) return;

        setUsedAiEngine(false);
        setDocxUrl(data.docxUrl);
        setPdfUrl(data.pdfUrl);
        setEditedFileName(data.editedFileName || "");
        setPdfVersion((v) => v + 1);
        triggerToast(
          `已将您的全部个人档案与照片 100% 写入「${template.title}」（已按真实视觉坐标排序并清空模板假信息）！`
        );
      } catch (err) {
        if (checkActive()) {
          triggerToast(err instanceof Error ? err.message : "自动套用模板失败");
        }
      } finally {
        if (checkActive()) setRendering(false);
      }
    },
    [
      activeTargetJob?.title,
      aiConfig.apiKey,
      aiConfig.baseUrl,
      aiConfig.model,
      hasAiAccess,
      resume,
      template.id,
      template.title,
      triggerToast,
      uploadedPhotoBase64,
    ]
  );

  // On template open: run AI semantic fill (if API Key configured) or visual-Y local fill automatically
  useEffect(() => {
    let active = true;
    const photoB64 = resume.avatarDataUrl || "";
    setUploadedPhotoBase64(photoB64);
    void runApplyPipeline({
      photoOverride: photoB64,
      preferAi: true,
      isActive: () => active,
    });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [template.id]);

  const handlePhotoUpload = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || "");
      if (!dataUrl) return;
      setUploadedPhotoBase64(dataUrl);
      void runApplyPipeline({ photoOverride: dataUrl, preferAi: true });
    };
    reader.readAsDataURL(files[0]);
  };

  const handleSaveToLibrary = () => {
    const defaultName = activeTargetJob
      ? `${activeTargetJob.title} · ${template.title}`
      : `${stripLeadingPrefix(resume.name) || "我的简历"} · ${template.title}`;
    const finalName = customSaveName.trim() || defaultName;
    saveResumeToLibrary({
      name: finalName,
      templateId: template.id,
      templateTitle: template.title,
      docxUrl,
      pdfUrl: pdfUrl || undefined,
      profile: resume,
    });
    triggerToast(`已将「${finalName}」存入我的简历库（支持重命名与岗位对比）！`);
    onOpenLibrary?.();
  };

  const handleOpenLocalWord = async () => {
    try {
      const res = await fetch("/api/resume-docx-edit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "open_local",
          templateId: template.id,
          editedFileName: editedFileName || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "唤起本机 Word 失败");
      triggerToast("正在用本机 Word 打开这份已套用好信息的原版简历...");
    } catch (err) {
      triggerToast(err instanceof Error ? err.message : "唤起失败");
    }
  };

  return (
    <div className="space-y-5">
      {/* Top Action Bar */}
      <div className="rounded-2xl bg-[#181420]/90 border border-[#e8d5ce]/25 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <Button size="sm" variant="outline" onClick={onBack}>
            <ArrowLeft className="w-4 h-4" />
            <span>换一套模板</span>
          </Button>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-bold text-white">
              已自动套用模板：{template.title}
            </span>
            <Badge variant="emerald">
              {usedAiEngine ? (
                <Sparkles className="w-3 h-3" />
              ) : (
                <CheckCircle2 className="w-3 h-3" />
              )}
              <span>
                {usedAiEngine
                  ? "大模型智能语义对齐成稿 · 100% 原版排版"
                  : "视觉坐标精准对齐成稿 · 100% 原版排版"}
              </span>
            </Badge>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            value={customSaveName}
            onChange={(e) => setCustomSaveName(e.target.value)}
            placeholder="给这份简历起个名（选填）..."
            className="h-9 w-48 rounded-full bg-black/40 border border-white/15 px-3.5 text-xs text-white placeholder:text-white/35 outline-none focus:border-[#e8d5ce]/55"
          />
          <Button
            size="sm"
            variant="default"
            disabled={rendering}
            onClick={handleSaveToLibrary}
          >
            <BookmarkCheck className="w-3.5 h-3.5" />
            <span>存入我的简历库</span>
          </Button>
          <a
            href={docxUrl}
            download={editedFileName || `${template.title}.docx`}
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white/[0.08] hover:bg-white/[0.16] border border-white/15 px-3.5 text-xs font-medium text-white transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-[#e8d5ce]" />
            <span>下载 .docx</span>
          </a>
          <Button
            size="sm"
            variant="outline"
            onClick={() => void handleOpenLocalWord()}
          >
            <ExternalLink className="w-3.5 h-3.5 text-[#e8d5ce]" />
            <span>本机 Word 打开</span>
          </Button>
        </div>
      </div>

      {/* Main Stage: Huge 1:1 Original Word Result + Sleek Right Control Card */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-9 double-bezel">
          <Card className="p-4 space-y-3 border border-white/12">
            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#e8d5ce]">
                <FileText className="w-4 h-4" />
                <span>
                  {template.title} · 1:1 自动套用成稿预览（已自动替换您的信息与照片）
                </span>
              </span>
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-fg-muted">
                  {rendering ? "正在对齐并渲染..." : "已渲染最新成稿"}
                </span>
                {pdfUrl && !rendering && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setZoomOpen(true)}
                  >
                    <Maximize2 className="w-3.5 h-3.5 text-[#e8d5ce]" />
                    <span>全屏放大</span>
                  </Button>
                )}
              </div>
            </div>

            <div className="relative h-[860px] w-full overflow-hidden rounded-xl border border-white/15 bg-white">
              {!pdfUrl || rendering ? (
                <div className="h-full w-full flex flex-col items-center justify-center gap-3 bg-[#14111a] text-sm text-[#e8d5ce] px-6 text-center">
                  <Loader2 className="w-8 h-8 animate-spin text-[#e8d5ce]" />
                  <span>{statusText}</span>
                </div>
              ) : (
                <iframe
                  key={`${pdfUrl}-${pdfVersion}`}
                  src={`${pdfUrl}&v=${pdfVersion}#toolbar=1&view=FitH`}
                  title={template.title}
                  className="h-full w-full"
                />
              )}
            </div>
          </Card>
        </div>

        {/* Right Side: Clean Summary & AI Engine Card */}
        <div className="xl:col-span-3 double-bezel">
          <Card className="p-5 space-y-4 border border-white/12">
            <div className="space-y-1">
              <div className="text-sm font-bold text-white">
                {usedAiEngine ? "大模型语义对齐完成" : "自动套用完成"}
              </div>
              <p className="text-xs text-fg-secondary leading-relaxed">
                {usedAiEngine
                  ? "系统已调用大模型按模板真实视觉坐标，将您的实习经历、校园经历、教育背景与技能证书精准写入对应栏目。"
                  : "系统已按模板真实视觉坐标将您的第一步档案与证件照写入本模板。接入大模型 API 后可进一步启用 AI 语义级精准对齐。"}
              </p>
            </div>

            <div className="rounded-xl bg-white/[0.04] border border-white/10 p-3.5 space-y-2 text-xs">
              <div className="flex justify-between gap-2">
                <span className="text-fg-muted">当前档案姓名</span>
                <span className="text-white font-semibold truncate">
                  {stripLeadingPrefix(resume.name) || "未填写"}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-fg-muted">套用模板</span>
                <span className="text-[#e8d5ce] font-semibold truncate">{template.title}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-fg-muted">对齐引擎</span>
                <span className={usedAiEngine ? "text-emerald-300 font-semibold" : "text-white"}>
                  {usedAiEngine ? "大模型语义对齐" : "本地视觉坐标引擎"}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-fg-muted">证件照</span>
                <span className="text-white">
                  {uploadedPhotoBase64 ? "已替换为您的照片" : "使用模板默认"}
                </span>
              </div>
            </div>

            <div className="space-y-2">
              {hasApiKey ? (
                <Button
                  size="sm"
                  variant="default"
                  className="w-full"
                  disabled={rendering}
                  onClick={() => void runApplyPipeline({ preferAi: true })}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>用大模型重新精准对齐</span>
                </Button>
              ) : (
                <Button
                  size="sm"
                  variant="default"
                  className="w-full"
                  disabled={rendering}
                  onClick={() => setAiConfigOpen(true)}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>配置大模型 API · 启用 AI 精准对齐</span>
                </Button>
              )}

              <Button
                size="sm"
                variant="outline"
                className="w-full"
                disabled={rendering}
                onClick={() => void runApplyPipeline({ preferAi: false })}
              >
                <RefreshCw className="w-3.5 h-3.5 text-[#e8d5ce]" />
                <span>本地坐标引擎重新同步</span>
              </Button>

              <input
                ref={photoInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => handlePhotoUpload(e.target.files)}
                className="hidden"
              />
              <Button
                size="sm"
                variant="outline"
                className="w-full"
                disabled={rendering}
                onClick={() => photoInputRef.current?.click()}
              >
                <Camera className="w-3.5 h-3.5 text-[#e8d5ce]" />
                <span>更换证件照</span>
              </Button>

              {onBackToProfile && (
                <Button
                  size="sm"
                  variant="outline"
                  className="w-full"
                  onClick={onBackToProfile}
                >
                  <Edit3 className="w-3.5 h-3.5 text-[#e8d5ce]" />
                  <span>返回第一步修改我的档案</span>
                </Button>
              )}
            </div>
          </Card>
        </div>
      </div>
      <Dialog
        open={zoomOpen}
        onClose={() => setZoomOpen(false)}
        title={`全屏放大查看 · ${template.title}`}
        className="max-w-[94vw] w-[1320px]"
      >
        <div className="p-4">
          <div className="h-[82vh] w-full overflow-hidden rounded-xl border border-white/15 bg-white">
            {pdfUrl && (
              <iframe
                src={`${pdfUrl}&v=${pdfVersion}#toolbar=1&view=FitH`}
                title={template.title}
                className="h-full w-full"
              />
            )}
          </div>
        </div>
      </Dialog>
    </div>
  );
}
