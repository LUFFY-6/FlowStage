"use client";

import React, { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  User,
  GraduationCap,
  FolderGit2,
  Wrench,
  Plus,
  X,
  Printer,
  Trash2,
  ArrowUp,
  ArrowDown,
  Upload,
  FileText,
  Sparkles,
  Target,
  Radio,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useFlowStage } from "@/lib/flowstage-store";
import { RESUME_SKINS } from "@/data/mocks/templates-mock";
import { printWithOrientation } from "@/lib/print-helper";
import {
  analyzeJdMatch,
  parsePlainTextToResume,
} from "@/lib/resume-intelligence";

type SectionKey = "basic" | "edu" | "projects" | "skills";

const SECTION_TABS: { key: SectionKey; label: string; icon: React.ElementType }[] = [
  { key: "basic", label: "基本信息", icon: User },
  { key: "edu", label: "教育背景", icon: GraduationCap },
  { key: "projects", label: "项目经历", icon: FolderGit2 },
  { key: "skills", label: "技能清单", icon: Wrench },
];

export function ResumeEditorPanel() {
  const router = useRouter();
  const { resume, jdText, setResume, activeSkin, setActiveSkin, triggerToast } =
    useFlowStage();
  const [activeTab, setActiveTab] = useState<SectionKey>("basic");
  const [skillInput, setSkillInput] = useState("");
  const [showImportBox, setShowImportBox] = useState(false);
  const [rawImportText, setRawImportText] = useState("");
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const diagnostics = useMemo(() => {
    const jd = analyzeJdMatch(resume, jdText);
    const allBullets = resume.projects.flatMap((p) => p.highlights);
    const quantBullets = allBullets.filter((b) => /\d+%|\d+ms|\d+倍|\d+万|\d+x|\d+秒/i.test(b));
    const totalChars =
      resume.projects.reduce(
        (acc, p) => acc + p.name.length + p.highlights.join("").length,
        0
      ) + resume.skills.join("").length;
    const quantRatio =
      allBullets.length > 0
        ? Math.round((quantBullets.length / allBullets.length) * 100)
        : 0;
    return {
      jdScore: jd.matchScore,
      matchedKeywords: resume.skills.slice(0, 6),
      missingKeywords: jd.missingKeywords.map((m) => m.keyword).slice(0, 5),
      quantRatio,
      totalChars,
      pageStatus:
        totalChars < 240
          ? "内容偏少（建议补充量化细节）"
          : totalChars <= 780
          ? "黄金一页纸密度（最佳）"
          : "篇幅较满（注意控制行距）",
    };
  }, [resume, jdText]);

  const handleAddSkill = () => {
    const trimmed = skillInput.trim();
    if (!trimmed || resume.skills.includes(trimmed)) return;
    setResume((prev) => ({ ...prev, skills: [...prev.skills, trimmed] }));
    setSkillInput("");
  };

  const handleRemoveSkill = (skill: string) => {
    setResume((prev) => ({
      ...prev,
      skills: prev.skills.filter((s) => s !== skill),
    }));
  };

  const handleAddProject = () => {
    const newId = `proj-${Date.now()}`;
    setResume((prev) => ({
      ...prev,
      projects: [
        ...prev.projects,
        {
          id: newId,
          name: "新项目经历（点击修改名称）",
          role: "核心开发者",
          period: "2026.01 - 2026.05",
          techStack: ["TypeScript", "React"],
          summary: "",
          highlights: ["在此填写你的核心贡献与量化成果..."],
        },
      ],
    }));
    triggerToast("已新增一段项目经历");
  };

  const handleDeleteProject = (projId: string) => {
    setResume((prev) => ({
      ...prev,
      projects: prev.projects.filter((p) => p.id !== projId),
    }));
    triggerToast("已删除该项目经历");
  };

  const handleMoveProject = (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= resume.projects.length) return;
    setResume((prev) => {
      const next = [...prev.projects];
      const [moved] = next.splice(index, 1);
      next.splice(targetIndex, 0, moved);
      return { ...prev, projects: next };
    });
  };

  const handleAddBullet = (projId: string) => {
    setResume((prev) => ({
      ...prev,
      projects: prev.projects.map((p) =>
        p.id === projId
          ? { ...p, highlights: [...p.highlights, "补充一条具体贡献与量化结果..."] }
          : p
      ),
    }));
  };

  const handleRemoveBullet = (projId: string, bIdx: number) => {
    setResume((prev) => ({
      ...prev,
      projects: prev.projects.map((p) =>
        p.id === projId && p.highlights.length > 1
          ? { ...p, highlights: p.highlights.filter((_, i) => i !== bIdx) }
          : p
      ),
    }));
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      triggerToast("照片大小请控制在 2MB 以内");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setResume((prev) => ({
          ...prev,
          avatarDataUrl: reader.result as string,
          showAvatar: true,
        }));
        triggerToast("证件照已更新并同步至 A4 简历");
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSmartImport = () => {
    if (!rawImportText.trim()) {
      triggerToast("请先粘贴简历文本内容");
      return;
    }
    const parsed = parsePlainTextToResume(rawImportText, resume);
    setResume(parsed);
    setShowImportBox(false);
    setRawImportText("");
    triggerToast("已智能拆解旧简历并填入表单");
  };

  const inputClass =
    "w-full rounded-2xl bg-white/[0.05] px-4 py-2.5 text-sm text-fg outline-none shadow-[inset_0_0_0_1px_var(--border-hairline)] focus:shadow-[inset_0_0_0_1.5px_rgba(232,213,206,0.5)] transition-all";

  const isTwoCol = activeSkin === "dense-two-col";
  const isAcademic = activeSkin === "academic-clean";

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
      {/* Left 4 Cols: Structured Inputs */}
      <div className="xl:col-span-4 double-bezel">
        <Card className="p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="grid grid-cols-4 gap-1 flex-1 rounded-full bg-white/[0.05] p-1">
              {SECTION_TABS.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setActiveTab(tab.key)}
                    className={`relative flex items-center justify-center gap-1.5 rounded-full py-2 text-xs font-medium transition-colors cursor-pointer ${
                      active ? "text-fg" : "text-fg-secondary hover:text-fg"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="editor-subtab-pill"
                        transition={{ type: "spring", stiffness: 400, damping: 32 }}
                        className="absolute inset-0 rounded-full bg-white/[0.14] shadow-sm"
                      />
                    )}
                    <Icon className="relative z-10 w-3.5 h-3.5" strokeWidth={1.75} />
                    <span className="relative z-10">{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <Button
              size="sm"
              variant="outline"
              onClick={() => setShowImportBox((v) => !v)}
            >
              <FileText className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>文本导入</span>
            </Button>
          </div>

          {showImportBox && (
            <div className="rounded-2xl bg-white/[0.04] p-4 space-y-3 shadow-[inset_0_0_0_1px_rgba(232,213,206,0.25)]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#e8d5ce]">
                  粘贴旧简历文本 · 一键智能拆解填入
                </span>
                <button
                  type="button"
                  onClick={() => setShowImportBox(false)}
                  className="text-fg-muted hover:text-fg cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <textarea
                rows={5}
                value={rawImportText}
                onChange={(e) => setRawImportText(e.target.value)}
                placeholder="直接复制 Word / PDF 里的旧简历文字粘贴到此处，自动提取姓名、电话、邮箱、学校、技能与项目要点..."
                className={`${inputClass} resize-none text-xs leading-relaxed`}
              />
              <div className="flex justify-end gap-2">
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setShowImportBox(false)}
                >
                  取消
                </Button>
                <Button size="sm" variant="default" onClick={handleSmartImport}>
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>解析并填入简历</span>
                </Button>
              </div>
            </div>
          )}

          {activeTab === "basic" && (
            <div className="space-y-4">
              {/* Avatar Upload Row */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white/[0.03] p-3.5 shadow-[inset_0_0_0_1px_var(--border-hairline)]">
                <div className="flex items-center gap-3">
                  <div className="h-12 w-10 rounded-lg overflow-hidden border border-white/15 bg-white/[0.06] flex items-center justify-center text-xs font-bold text-[#e8d5ce]">
                    {resume.avatarDataUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={resume.avatarDataUrl}
                        alt="证件照"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      (resume.name || "简").slice(0, 1)
                    )}
                  </div>
                  <div>
                    <div className="text-xs font-medium text-fg">简历证件照</div>
                    <div className="text-[11px] text-fg-muted">
                      仅存本地浏览器，支持随时隐藏或替换
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleAvatarUpload}
                    className="hidden"
                  />
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>上传照片</span>
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() =>
                      setResume((prev) => ({
                        ...prev,
                        showAvatar: prev.showAvatar === false ? true : false,
                      }))
                    }
                  >
                    {resume.showAvatar === false ? "显示照片框" : "隐藏照片框"}
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  { label: "姓名", field: "name" as const },
                  { label: "求职意向", field: "targetRole" as const },
                  { label: "意向城市", field: "city" as const },
                  { label: "联系电话", field: "phone" as const },
                  { label: "邮箱", field: "email" as const },
                  { label: "GitHub / 主页", field: "github" as const },
                ].map((item) => (
                  <label key={item.field} className="block space-y-1.5">
                    <span className="text-xs font-medium text-fg-secondary">
                      {item.label}
                    </span>
                    <input
                      type="text"
                      value={resume[item.field]}
                      onChange={(e) =>
                        setResume((prev) => ({
                          ...prev,
                          [item.field]: e.target.value,
                        }))
                      }
                      className={inputClass}
                    />
                  </label>
                ))}
              </div>
            </div>
          )}

          {activeTab === "edu" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                { label: "学校名称", field: "school" as const },
                { label: "学历年级", field: "degree" as const },
                { label: "专业名称", field: "major" as const },
                { label: "就读时间", field: "period" as const },
                { label: "GPA 与排名", field: "gpa" as const },
                { label: "核心奖项", field: "honors" as const },
              ].map((item) => (
                <label key={item.field} className="block space-y-1.5">
                  <span className="text-xs font-medium text-fg-secondary">
                    {item.label}
                  </span>
                  <input
                    type="text"
                    value={resume.education[item.field]}
                    onChange={(e) =>
                      setResume((prev) => ({
                        ...prev,
                        education: {
                          ...prev.education,
                          [item.field]: e.target.value,
                        },
                      }))
                    }
                    className={inputClass}
                  />
                </label>
              ))}
            </div>
          )}

          {activeTab === "projects" && (
            <div className="space-y-4">
              {resume.projects.map((proj, projIdx) => (
                <div
                  key={proj.id}
                  className="rounded-2xl bg-white/[0.03] p-4 space-y-3 shadow-[inset_0_0_0_1px_var(--border-hairline)]"
                >
                  <div className="flex items-center justify-between gap-2 text-xs font-mono text-[#e8d5ce]">
                    <span>项目 0{projIdx + 1}</span>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={proj.period}
                        onChange={(e) => {
                          const val = e.target.value;
                          setResume((prev) => ({
                            ...prev,
                            projects: prev.projects.map((p) =>
                              p.id === proj.id ? { ...p, period: val } : p
                            ),
                          }));
                        }}
                        className="w-32 rounded-lg bg-transparent text-right text-xs text-fg-secondary outline-none focus:text-fg"
                      />
                      <button
                        type="button"
                        disabled={projIdx === 0}
                        onClick={() => handleMoveProject(projIdx, -1)}
                        className="p-1 text-fg-muted hover:text-fg disabled:opacity-30 cursor-pointer"
                        title="上移"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={projIdx === resume.projects.length - 1}
                        onClick={() => handleMoveProject(projIdx, 1)}
                        className="p-1 text-fg-muted hover:text-fg disabled:opacity-30 cursor-pointer"
                        title="下移"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteProject(proj.id)}
                        className="p-1 text-fg-muted hover:text-[#d4969e] cursor-pointer"
                        title="删除项目"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <input
                    type="text"
                    value={proj.name}
                    onChange={(e) => {
                      const val = e.target.value;
                      setResume((prev) => ({
                        ...prev,
                        projects: prev.projects.map((p) =>
                          p.id === proj.id ? { ...p, name: val } : p
                        ),
                      }));
                    }}
                    className={`${inputClass} font-medium`}
                  />
                  <div className="space-y-2">
                    {proj.highlights.map((bullet, bIdx) => (
                      <div key={bIdx} className="flex items-start gap-2">
                        <textarea
                          rows={2}
                          value={bullet}
                          onChange={(e) => {
                            const val = e.target.value;
                            setResume((prev) => ({
                              ...prev,
                              projects: prev.projects.map((p) =>
                                p.id === proj.id
                                  ? {
                                      ...p,
                                      highlights: p.highlights.map((h, i) =>
                                        i === bIdx ? val : h
                                      ),
                                    }
                                  : p
                              ),
                            }));
                          }}
                          className={`${inputClass} flex-1 resize-none text-xs leading-relaxed`}
                        />
                        {proj.highlights.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveBullet(proj.id, bIdx)}
                            className="mt-2 p-1 text-fg-muted hover:text-[#d4969e] cursor-pointer"
                            title="删除该要点"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={() => handleAddBullet(proj.id)}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[#e8d5ce] hover:text-white cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      <span>添加一条成果要点</span>
                    </button>
                  </div>
                </div>
              ))}

              <Button
                variant="outline"
                size="sm"
                onClick={handleAddProject}
                className="w-full"
              >
                <Plus className="w-4 h-4" strokeWidth={1.75} />
                <span>新增一段项目经历</span>
              </Button>
            </div>
          )}

          {activeTab === "skills" && (
            <div className="space-y-4">
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="输入技能名称后回车添加..."
                  value={skillInput}
                  onChange={(e) => setSkillInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddSkill();
                    }
                  }}
                  className={`${inputClass} flex-1`}
                />
                <Button variant="default" onClick={handleAddSkill}>
                  <Plus className="w-4 h-4" strokeWidth={1.75} />
                  <span>添加</span>
                </Button>
              </div>
              <div className="flex flex-wrap gap-2">
                {resume.skills.map((skill) => (
                  <span
                    key={skill}
                    className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.07] px-3.5 py-1.5 text-xs font-medium text-fg"
                  >
                    <span>{skill}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveSkill(skill)}
                      className="text-fg-muted hover:text-[#d4969e] cursor-pointer"
                      aria-label={`移除 ${skill}`}
                    >
                      <X className="w-3.5 h-3.5" strokeWidth={1.75} />
                    </button>
                  </span>
                ))}
              </div>
            </div>
          )}
        </Card>
      </div>

      {/* Center 5 Cols: Real-time WYSIWYG A4 Paper Preview */}
      <div className="xl:col-span-5 double-bezel">
        <Card className="p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex rounded-full bg-white/[0.05] p-1">
              {RESUME_SKINS.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setActiveSkin(s.id)}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                    activeSkin === s.id
                      ? "bg-white text-black font-semibold"
                      : "text-fg-secondary hover:text-fg"
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
            <Button
              size="sm"
              variant="default"
              onClick={() => printWithOrientation("a4-portrait")}
            >
              <Printer className="w-4 h-4" strokeWidth={1.75} />
              <span>打印 / 导出 PDF</span>
            </Button>
          </div>

          {/* Live Crisp White A4 Paper Sheet */}
          <div className="rounded-2xl bg-white text-zinc-800 p-6 sm:p-7 shadow-[0_20px_50px_-15px_rgba(0,0,0,0.35),0_0_0_1px_rgba(0,0,0,0.06)] space-y-3.5">
            <div
              className={`pb-3 border-b-[1.5px] ${
                isAcademic
                  ? "border-zinc-900 text-center"
                  : "border-zinc-900 flex items-start justify-between gap-3"
              }`}
            >
              <div>
                <h3 className="text-xl font-bold tracking-tight text-zinc-950">
                  {resume.name}
                </h3>
                <p className="text-xs font-medium text-zinc-700 mt-1">
                  求职意向：{resume.targetRole} · {resume.city}
                </p>
                <p className="text-[11px] font-mono text-zinc-500 mt-1">
                  {resume.phone} | {resume.email} | {resume.github}
                </p>
              </div>
              {!isAcademic && resume.showAvatar !== false && (
                <div className="flex h-14 w-11 shrink-0 overflow-hidden items-center justify-center rounded border border-zinc-200 bg-zinc-50 text-xs font-bold text-zinc-600">
                  {resume.avatarDataUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={resume.avatarDataUrl}
                      alt="证件照"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    (resume.name || "简").slice(0, 1)
                  )}
                </div>
              )}
            </div>

            <div className={isTwoCol ? "grid grid-cols-12 gap-4" : "space-y-3.5"}>
              <div
                className={
                  isTwoCol
                    ? "col-span-4 space-y-3 border-r border-zinc-200 pr-3"
                    : "space-y-3"
                }
              >
                <div>
                  <div className="mb-1 flex items-center gap-1.5 border-b border-zinc-200 pb-0.5 text-[11px] font-bold uppercase tracking-wider text-zinc-900">
                    <span className="h-3 w-1 rounded-full bg-zinc-900" />
                    <span>教育背景</span>
                  </div>
                  <div className="flex items-baseline justify-between text-xs font-bold text-zinc-900">
                    <span>{resume.education.school}</span>
                    <span className="font-mono text-[10.5px] font-normal text-zinc-600">
                      {resume.education.period}
                    </span>
                  </div>
                  <div className="text-[11px] text-zinc-700 mt-0.5">
                    {resume.education.degree} · {resume.education.major}
                  </div>
                  <div className="text-[11px] text-zinc-600 mt-0.5">
                    {resume.education.gpa} | {resume.education.honors}
                  </div>
                </div>

                <div>
                  <div className="mb-1 flex items-center gap-1.5 border-b border-zinc-200 pb-0.5 text-[11px] font-bold uppercase tracking-wider text-zinc-900">
                    <span className="h-3 w-1 rounded-full bg-zinc-900" />
                    <span>专业技能</span>
                  </div>
                  <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-zinc-700 leading-relaxed">
                    {resume.skills.map((s, idx) => (
                      <li key={idx}>{s}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className={isTwoCol ? "col-span-8 space-y-3" : "space-y-3"}>
                <div className="mb-1 flex items-center gap-1.5 border-b border-zinc-200 pb-0.5 text-[11px] font-bold uppercase tracking-wider text-zinc-900">
                  <span className="h-3 w-1 rounded-full bg-zinc-900" />
                  <span>项目与实习经历</span>
                </div>
                {resume.projects.map((proj) => (
                  <div key={proj.id} className="space-y-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-xs font-bold text-zinc-950">
                        {proj.name}
                      </span>
                      <span className="font-mono text-[10.5px] text-zinc-600 shrink-0">
                        {proj.period}
                      </span>
                    </div>
                    <ul className="list-disc pl-4 space-y-1 text-[11px] text-zinc-700 leading-relaxed">
                      {proj.highlights.map((h, i) => (
                        <li key={i}>{h}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Card>
      </div>

      {/* Right 3 Cols: Persistent Live Resume Health & JD Telemetry Rail */}
      <div className="xl:col-span-3 space-y-4">
        <div className="double-bezel">
          <Card className="p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <Target className="w-4 h-4 text-[#e8d5ce]" />
                <span>实时简历竞争力体检</span>
              </div>
              <Badge variant="sky">{diagnostics.jdScore} 分</Badge>
            </div>

            {/* JD Match & Quantification Progress Bars */}
            <div className="space-y-3">
              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-fg-secondary">岗位 JD 关键词命中率</span>
                  <span className="font-mono text-white font-semibold">
                    {diagnostics.jdScore}%
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-white/[0.08] overflow-hidden">
                  <div
                    style={{ width: `${diagnostics.jdScore}%` }}
                    className="h-full rounded-full bg-gradient-to-r from-[#e8d5ce] to-[#d4969e]"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-fg-secondary">项目量化指标覆盖率</span>
                  <span className="font-mono text-white font-semibold">
                    {diagnostics.quantRatio}%
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-white/[0.08] overflow-hidden">
                  <div
                    style={{ width: `${diagnostics.quantRatio}%` }}
                    className="h-full rounded-full bg-white"
                  />
                </div>
              </div>
            </div>

            <div className="rounded-2xl bg-white/[0.04] border border-white/10 p-3.5 space-y-1.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-fg-muted">一页纸篇幅密度</span>
                <span className="font-mono text-[#e8d5ce]">
                  {diagnostics.totalChars} 字
                </span>
              </div>
              <div className="text-white font-medium">{diagnostics.pageStatus}</div>
            </div>

            {diagnostics.matchedKeywords.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-[11px] text-fg-muted flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#e8d5ce]" />
                  <span>已命中核心词：</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {diagnostics.matchedKeywords.map((kw) => (
                    <span
                      key={kw}
                      className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] text-white"
                    >
                      {kw}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {diagnostics.missingKeywords.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-[11px] text-[#d4969e] flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5" />
                  <span>建议补充高频词：</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {diagnostics.missingKeywords.map((kw) => (
                    <button
                      key={kw}
                      type="button"
                      onClick={() => {
                        if (!resume.skills.includes(kw)) {
                          setResume((prev) => ({
                            ...prev,
                            skills: [...prev.skills, kw],
                          }));
                          triggerToast(`已将「${kw}」一键补入技能清单`);
                        }
                      }}
                      className="rounded-full bg-[#d4969e]/15 hover:bg-[#d4969e]/30 border border-[#d4969e]/30 px-2.5 py-0.5 text-[11px] text-[#f7d8dc] cursor-pointer transition-colors"
                    >
                      + {kw}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="pt-2 border-t border-white/10 space-y-2">
              <Button
                size="sm"
                variant="outline"
                className="w-full"
                onClick={() => router.push("/resume?tab=refine-jd")}
              >
                <Sparkles className="w-3.5 h-3.5 text-[#e8d5ce]" />
                <span>打开拖拽分屏 STAR 精修</span>
              </Button>
              <Button
                size="sm"
                variant="default"
                className="w-full"
                onClick={() => router.push("/studio")}
              >
                <Radio className="w-3.5 h-3.5" />
                <span>带此简历进入面试演练室</span>
              </Button>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
