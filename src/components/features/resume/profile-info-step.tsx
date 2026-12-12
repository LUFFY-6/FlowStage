"use client";

import React, { useRef, useState } from "react";
import {
  User,
  GraduationCap,
  Briefcase,
  FolderGit2,
  Wrench,
  Award,
  Sparkles,
  Loader2,
  Plus,
  Trash2,
  Camera,
  Eraser,
  X,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useFlowStage } from "@/lib/flowstage-store";
import { getDefaultResumeForTrack } from "@/data/track-default-assets";

import type { ResumeMode } from "@/lib/resume-mode-config";

interface ProfileInfoStepProps {
  resumeMode?: ResumeMode;
  onNextToTemplates?: () => void;
}

type SectionKey = "basic" | "edu" | "skills" | "work" | "projects" | "more";

export function ProfileInfoStep({ resumeMode = "career" }: ProfileInfoStepProps) {
  const careerMode = resumeMode === "career";
  const {
    workflowTrack,
    resume,
    setResume,
    activeTargetJob,
    aiConfig,
    hasAiAccess,
    setAiConfigOpen,
    triggerToast,
  } = useFlowStage();

  const [skillInput, setSkillInput] = useState("");
  const [polishingId, setPolishingId] = useState<string | null>(null);
  const [openSections, setOpenSections] = useState<Record<SectionKey, boolean>>({
    basic: true,
    edu: true,
    skills: true,
    work: true,
    projects: true,
    more: false,
  });
  const photoInputRef = useRef<HTMLInputElement | null>(null);

  const toggleSection = (key: SectionKey) =>
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));

  const jumpToSection = (key: SectionKey) => {
    setOpenSections((prev) => ({ ...prev, [key]: true }));
    const el = document.getElementById(`resume-sec-${key}`);
    el?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  };

  const handlePhotoChange = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || "");
      if (!dataUrl) return;
      setResume((prev) => ({
        ...prev,
        avatarDataUrl: dataUrl,
        showAvatar: true,
      }));
      triggerToast("证件照已实时更新到右侧 A4 简历！");
    };
    reader.readAsDataURL(files[0]);
  };

  const handleClearAll = () => {
    setResume({
      name: "",
      targetRole: careerMode ? activeTargetJob?.title || "" : "",
      phone: "",
      email: "",
      github: "",
      city: "",
      age: "",
      ethnicity: "",
      politicalStatus: "",
      courses: "",
      avatarDataUrl: undefined,
      showAvatar: true,
      education: {
        school: "",
        degree: "",
        major: "",
        period: "",
        gpa: "",
        honors: "",
      },
      workExperiences: [],
      projects: [],
      skills: [],
      campusExperiences: [],
      certificates: [],
      selfEvaluation: "",
    });
    triggerToast("已清空为白板档案（空模块会自动隐藏，不留空白）");
  };

  const handleAddSkill = () => {
    const val = skillInput.trim();
    if (!val) return;
    if (!resume.skills.includes(val)) {
      setResume((prev) => ({ ...prev, skills: [...prev.skills, val] }));
    }
    setSkillInput("");
  };

  const handleAddWork = () => {
    setOpenSections((prev) => ({ ...prev, work: true }));
    setResume((prev) => ({
      ...prev,
      workExperiences: [
        ...(prev.workExperiences || []),
        {
          id: `work-${Date.now()}`,
          company: "",
          role: "",
          period: "",
          highlights: [""],
        },
      ],
    }));
  };

  const handleAddProject = () => {
    setOpenSections((prev) => ({ ...prev, projects: true }));
    setResume((prev) => ({
      ...prev,
      projects: [
        ...prev.projects,
        {
          id: `proj-${Date.now()}`,
          name: "",
          role: "",
          period: "",
          techStack: [],
          summary: "",
          highlights: [""],
        },
      ],
    }));
  };

  const handleAiPolish = async (params: {
    id: string;
    title: string;
    rawText: string;
    onApply: (bullets: string[]) => void;
  }) => {
    if (!params.rawText.trim()) {
      triggerToast("请先简单写几句经历大白话，再进行 AI 润色");
      return;
    }
    if (!hasAiAccess) {
      setAiConfigOpen(true);
      triggerToast("请先在右上角填入大模型 API Key，即可一键 AI 美化润色");
      return;
    }
    setPolishingId(params.id);
    try {
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          task: "polish_experience",
          apiKey: aiConfig.apiKey,
          baseUrl: aiConfig.baseUrl,
          model: aiConfig.model,
          allowServerFallback: true,
          targetRole: careerMode ? resume.targetRole?.trim() || activeTargetJob?.title || "校招岗位" : "",
          instruction: resumeMode,
          projectName: params.title,
          bulletText: params.rawText,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "AI 润色失败");
      const bullets = Array.isArray(data.bullets)
        ? (data.bullets as string[]).filter(Boolean)
        : [];
      if (bullets.length > 0) {
        params.onApply(bullets);
        triggerToast(`AI 润色完成：${data.tip || "已润色经历"}`);
      }
    } catch (err) {
      triggerToast(err instanceof Error ? err.message : "AI 润色失败");
    } finally {
      setPolishingId(null);
    }
  };

  const inputCls =
    "w-full rounded-xl bg-white/[0.045] px-3 py-2 text-xs text-[#f4f5f2] placeholder:text-white/35 outline-none border border-white/[0.12] focus:border-[#e6cf98]/55 focus:bg-white/[0.07] transition-colors backdrop-blur-md";

  const SectionBox = ({
    id,
    title,
    icon: Icon,
    right,
    children,
  }: {
    id: SectionKey;
    title: string;
    icon: React.ElementType;
    right?: React.ReactNode;
    children: React.ReactNode;
  }) => {
    const isOpen = openSections[id];
    return (
      <div
        id={`resume-sec-${id}`}
        className="rounded-[22px] bg-gradient-to-br from-white/[0.08] via-[#131b2e]/42 to-[#070b15]/52 border border-white/[0.14] backdrop-blur-2xl backdrop-saturate-150 shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_16px_42px_rgba(0,0,0,0.4)] overflow-hidden"
      >
        <div
          onClick={() => toggleSection(id)}
          className="px-4 py-3 flex items-center justify-between gap-2 cursor-pointer hover:bg-white/[0.04] transition-colors select-none"
        >
          <div className="flex items-center gap-2 text-xs font-semibold text-[#e6cf98]">
            <Icon className="w-4 h-4 shrink-0" />
            <span>{title}</span>
          </div>
          <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
            {right}
            <button
              type="button"
              onClick={() => toggleSection(id)}
              className="p-1 text-fg-muted hover:text-white cursor-pointer"
            >
              {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
          </div>
        </div>
        {isOpen && <div className="px-4 pb-4 pt-1 space-y-3 border-t border-white/[0.09]">{children}</div>}
      </div>
    );
  };

  return (
    <div className="space-y-3.5">
      {/* Compact Quick Anchor Bar (Frosted Glass) */}
      <div className="rounded-2xl bg-gradient-to-br from-white/[0.08] via-[#131b2e]/42 to-[#070b15]/52 border border-white/[0.14] backdrop-blur-2xl backdrop-saturate-150 shadow-[inset_0_1px_0_rgba(255,255,255,0.15)] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1">
          {(
            [
              { id: "basic", label: "基本信息" },
              { id: "edu", label: "教育" },
              { id: "skills", label: "技能" },
              { id: "work", label: "实习" },
              { id: "projects", label: "项目" },
              { id: "more", label: "校园/证书" },
            ] as { id: SectionKey; label: string }[]
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => jumpToSection(item.id)}
              className="rounded-full bg-white/[0.06] hover:bg-white/[0.16] hover:text-white border border-white/[0.08] px-2.5 py-1 text-[11px] text-[#c8cac4] transition-colors cursor-pointer"
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              const sample = getDefaultResumeForTrack(workflowTrack, true);
              setResume(sample);
              triggerToast("已载入当前赛道完整高定简历示例（可直接逐项替换为个人真实经历）");
            }}
            className="inline-flex items-center gap-1 rounded-full bg-[#e6cf98]/14 hover:bg-[#e6cf98]/24 border border-[#e6cf98]/32 px-2.5 py-1 text-[11px] text-[#f2e4bd] transition-colors cursor-pointer"
          >
            <Sparkles className="w-3 h-3 text-[#e6cf98]" />
            <span>载入完整示例</span>
          </button>
          <button
            type="button"
            onClick={handleClearAll}
            className="inline-flex items-center gap-1 rounded-full bg-white/[0.05] hover:bg-rose-500/20 hover:text-rose-200 px-2.5 py-1 text-[11px] text-fg-muted transition-colors cursor-pointer"
          >
            <Eraser className="w-3 h-3" />
            <span>清空</span>
          </button>
        </div>
      </div>

      {/* 1. Basic Info + Photo */}
      <SectionBox
        id="basic"
        title="一、基本信息与证件照"
        icon={User}
        right={
          <div className="flex items-center gap-1.5">
            <input
              ref={photoInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={(e) => handlePhotoChange(e.target.files)}
              className="hidden"
            />
            <Button
              size="sm"
              variant="outline"
              onClick={() => photoInputRef.current?.click()}
            >
              <Camera className="w-3.5 h-3.5 text-[#e8d5ce]" />
              <span>{resume.avatarDataUrl ? "换照片" : "传照片"}</span>
            </Button>
            {resume.avatarDataUrl && (
              <button
                type="button"
                onClick={() =>
                  setResume((prev) => ({ ...prev, avatarDataUrl: undefined }))
                }
                title="移除证件照"
                className="p-1.5 rounded-full bg-white/[0.06] hover:bg-rose-500/20 text-fg-muted hover:text-rose-200 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        }
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
          {[
            { key: "name", label: "姓名", placeholder: "您的真实姓名" },
            { key: "targetRole", label: "求职意向", placeholder: "如：前端开发实习生" },
            { key: "phone", label: "电话", placeholder: "11 位手机号" },
            { key: "email", label: "邮箱", placeholder: "yourname@qq.com" },
            { key: "city", label: "现居城市", placeholder: "如：杭州 / 郑州" },
            { key: "age", label: "出生年月 / 年龄", placeholder: "如：2005.12 或 21岁" },
            { key: "politicalStatus", label: "政治面貌（选填）", placeholder: "如：共青团员 / 中共党员" },
            { key: "github", label: "GitHub / 个人主页（选填）", placeholder: "github.com/yourname" },
          ].filter((field) => careerMode || field.key !== "targetRole").map((field) => (
            <div key={field.key} className="space-y-1">
              <label className="block text-[11px] font-medium text-fg-secondary">
                {field.label}
              </label>
              <input
                value={(resume[field.key as keyof typeof resume] as string) || ""}
                placeholder={field.placeholder}
                onChange={(e) =>
                  setResume((prev) => ({
                    ...prev,
                    [field.key]: e.target.value,
                  }))
                }
                className={inputCls}
              />
            </div>
          ))}
        </div>
      </SectionBox>

      {/* 2. Education */}
      <SectionBox id="edu" title="二、教育背景" icon={GraduationCap}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
          {[
            { key: "school", label: "学校名称", placeholder: "如：郑州大学" },
            { key: "major", label: "所学专业", placeholder: "如：人工智能 / 计算机" },
            { key: "degree", label: "学历层次", placeholder: "如：本科（2028届）" },
            { key: "period", label: "在校时间", placeholder: "如：2024.09 - 2028.06" },
            { key: "gpa", label: "GPA / 排名（选填）", placeholder: "如：3.8 / 4.0（前 10%）" },
            { key: "honors", label: "在校荣誉（选填）", placeholder: "如：校级三好学生、二等奖学金" },
          ].map((field) => (
            <div key={field.key} className="space-y-1">
              <label className="block text-[11px] font-medium text-fg-secondary">
                {field.label}
              </label>
              <input
                value={
                  (resume.education[
                    field.key as keyof typeof resume.education
                  ] as string) || ""
                }
                placeholder={field.placeholder}
                onChange={(e) =>
                  setResume((prev) => ({
                    ...prev,
                    education: {
                      ...prev.education,
                      [field.key]: e.target.value,
                    },
                  }))
                }
                className={inputCls}
              />
            </div>
          ))}
        </div>
        <div className="space-y-1">
          <label className="block text-[11px] font-medium text-fg-secondary">
            主修课程（选填）
          </label>
          <input
            value={resume.courses || ""}
            placeholder="如：数据结构、操作系统、计算机网络（不填自动隐藏）"
            onChange={(e) =>
              setResume((prev) => ({ ...prev, courses: e.target.value }))
            }
            className={inputCls}
          />
        </div>
      </SectionBox>

      {/* 3. Skills */}
      <SectionBox
        id="skills"
        title={`三、专业技能（${resume.skills.length} 项）`}
        icon={Wrench}
      >
        <div className="space-y-2.5 pt-2">
          {resume.skills.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {resume.skills.map((sk) => (
                <span
                  key={sk}
                  className="inline-flex items-center gap-1 rounded-full bg-white/[0.08] border border-white/12 px-2.5 py-1 text-[11px] text-white"
                >
                  <span>{sk}</span>
                  <button
                    type="button"
                    onClick={() =>
                      setResume((prev) => ({
                        ...prev,
                        skills: prev.skills.filter((s) => s !== sk),
                      }))
                    }
                    className="text-fg-muted hover:text-rose-400 cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
          )}
          <div className="flex gap-2">
            <input
              value={skillInput}
              onChange={(e) => setSkillInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleAddSkill();
                }
              }}
              placeholder="输入技能回车添加（如：TypeScript / React / Python）"
              className={inputCls}
            />
            <Button size="sm" variant="outline" onClick={handleAddSkill}>
              <Plus className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>
      </SectionBox>

      {/* 4. Work / Internship */}
      <SectionBox
        id="work"
        title={`四、工作 / 实习经历（${(resume.workExperiences || []).length} 段）`}
        icon={Briefcase}
        right={
          <Button size="sm" variant="outline" onClick={handleAddWork}>
            <Plus className="w-3.5 h-3.5 text-[#e8d5ce]" />
            <span>添加</span>
          </Button>
        }
      >
        <div className="space-y-3 pt-2">
          {(resume.workExperiences || []).length === 0 ? (
            <p className="text-xs text-fg-muted">
              暂无实习经历（右侧成稿将自动隐藏此模块，不留白）。
            </p>
          ) : (
            (resume.workExperiences || []).map((work) => (
              <div
                key={work.id}
                className="rounded-xl bg-white/[0.03] border border-white/10 p-3 space-y-2.5"
              >
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    value={work.company}
                    placeholder="公司名称"
                    onChange={(e) =>
                      setResume((prev) => ({
                        ...prev,
                        workExperiences: (prev.workExperiences || []).map((w) =>
                          w.id === work.id ? { ...w, company: e.target.value } : w
                        ),
                      }))
                    }
                    className={inputCls}
                  />
                  <input
                    value={work.role}
                    placeholder="担任岗位"
                    onChange={(e) =>
                      setResume((prev) => ({
                        ...prev,
                        workExperiences: (prev.workExperiences || []).map((w) =>
                          w.id === work.id ? { ...w, role: e.target.value } : w
                        ),
                      }))
                    }
                    className={inputCls}
                  />
                  <div className="flex gap-1.5">
                    <input
                      value={work.period}
                      placeholder="起止时间"
                      onChange={(e) =>
                        setResume((prev) => ({
                          ...prev,
                          workExperiences: (prev.workExperiences || []).map((w) =>
                            w.id === work.id ? { ...w, period: e.target.value } : w
                          ),
                        }))
                      }
                      className={inputCls}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setResume((prev) => ({
                          ...prev,
                          workExperiences: (prev.workExperiences || []).filter(
                            (w) => w.id !== work.id
                          ),
                        }))
                      }
                      className="p-2 rounded-xl bg-white/[0.05] hover:bg-rose-500/20 text-rose-300 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] text-fg-muted">
                    {careerMode ? "职责成果（每行一条，支持 AI STAR 润色）" : "实践职责与已有成果（每行一条）"}
                  </span>
                  <button
                    type="button"
                    disabled={polishingId === work.id}
                    onClick={() =>
                      void handleAiPolish({
                        id: work.id,
                        title: `${work.company} ${work.role}`,
                        rawText: work.highlights.join("\n"),
                        onApply: (bullets) =>
                          setResume((prev) => ({
                            ...prev,
                            workExperiences: (prev.workExperiences || []).map((w) =>
                              w.id === work.id ? { ...w, highlights: bullets } : w
                            ),
                          })),
                      })
                    }
                    className="inline-flex items-center gap-1 rounded-full bg-[#e8d5ce]/15 hover:bg-white hover:text-black px-2.5 py-1 text-[11px] font-medium text-[#e8d5ce] transition-colors cursor-pointer"
                  >
                    {polishingId === work.id ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <Sparkles className="w-3 h-3" />
                    )}
                    <span>AI 润色</span>
                  </button>
                </div>

                <textarea
                  rows={3}
                  value={work.highlights.join("\n")}
                  placeholder="每行写一条核心工作产出..."
                  onChange={(e) =>
                    setResume((prev) => ({
                      ...prev,
                      workExperiences: (prev.workExperiences || []).map((w) =>
                        w.id === work.id
                          ? { ...w, highlights: e.target.value.split("\n") }
                          : w
                      ),
                    }))
                  }
                  className={`${inputCls} resize-y leading-relaxed`}
                />
              </div>
            ))
          )}
        </div>
      </SectionBox>

      {/* 5. Projects */}
      <SectionBox
        id="projects"
        title={`五、核心项目经历（${resume.projects.length} 段）`}
        icon={FolderGit2}
        right={
          <Button size="sm" variant="outline" onClick={handleAddProject}>
            <Plus className="w-3.5 h-3.5 text-[#e8d5ce]" />
            <span>添加</span>
          </Button>
        }
      >
        <div className="space-y-3 pt-2">
          {resume.projects.length === 0 ? (
            <p className="text-xs text-fg-muted">
              暂无项目经历，点击右上角「添加」开始填写。
            </p>
          ) : (
            resume.projects.map((proj) => (
              <div
                key={proj.id}
                className="rounded-xl bg-white/[0.03] border border-white/10 p-3 space-y-2.5"
              >
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    value={proj.name}
                    placeholder="项目名称"
                    onChange={(e) =>
                      setResume((prev) => ({
                        ...prev,
                        projects: prev.projects.map((p) =>
                          p.id === proj.id ? { ...p, name: e.target.value } : p
                        ),
                      }))
                    }
                    className={inputCls}
                  />
                  <input
                    value={proj.role}
                    placeholder="担任角色"
                    onChange={(e) =>
                      setResume((prev) => ({
                        ...prev,
                        projects: prev.projects.map((p) =>
                          p.id === proj.id ? { ...p, role: e.target.value } : p
                        ),
                      }))
                    }
                    className={inputCls}
                  />
                  <div className="flex gap-1.5">
                    <input
                      value={proj.period}
                      placeholder="起止时间"
                      onChange={(e) =>
                        setResume((prev) => ({
                          ...prev,
                          projects: prev.projects.map((p) =>
                            p.id === proj.id ? { ...p, period: e.target.value } : p
                          ),
                        }))
                      }
                      className={inputCls}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setResume((prev) => ({
                          ...prev,
                          projects: prev.projects.filter((p) => p.id !== proj.id),
                        }))
                      }
                      className="p-2 rounded-xl bg-white/[0.05] hover:bg-rose-500/20 text-rose-300 cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <input
                  value={(proj.techStack || []).join(" / ")}
                  placeholder="技术栈（用 / 分隔，选填，如：Next.js / TypeScript / Python）"
                  onChange={(e) =>
                    setResume((prev) => ({
                      ...prev,
                      projects: prev.projects.map((p) =>
                        p.id === proj.id
                          ? {
                              ...p,
                              techStack: e.target.value
                                .split(/[\/,，]/)
                                .map((s) => s.trim())
                                .filter(Boolean),
                            }
                          : p
                      ),
                    }))
                  }
                  className={inputCls}
                />

                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] text-fg-muted">
                    {careerMode ? "项目亮点（每行一条，支持 AI STAR 润色）" : "研究问题、方法与个人贡献（每行一条）"}
                  </span>
                  <button
                    type="button"
                    disabled={polishingId === proj.id}
                    onClick={() =>
                      void handleAiPolish({
                        id: proj.id,
                        title: proj.name || "核心项目",
                        rawText: proj.highlights.join("\n"),
                        onApply: (bullets) =>
                          setResume((prev) => ({
                            ...prev,
                            projects: prev.projects.map((p) =>
                              p.id === proj.id ? { ...p, highlights: bullets } : p
                            ),
                          })),
                      })
                    }
                    className="inline-flex items-center gap-1 rounded-full bg-[#e8d5ce]/15 hover:bg-white hover:text-black px-2.5 py-1 text-[11px] font-medium text-[#e8d5ce] transition-colors cursor-pointer"
                  >
                    {polishingId === proj.id ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <Sparkles className="w-3 h-3" />
                    )}
                    <span>AI 润色</span>
                  </button>
                </div>

                <textarea
                  rows={3}
                  value={proj.highlights.join("\n")}
                  placeholder="每行写一条项目难点与量化结果..."
                  onChange={(e) =>
                    setResume((prev) => ({
                      ...prev,
                      projects: prev.projects.map((p) =>
                        p.id === proj.id
                          ? { ...p, highlights: e.target.value.split("\n") }
                          : p
                      ),
                    }))
                  }
                  className={`${inputCls} resize-y leading-relaxed`}
                />
              </div>
            ))
          )}
        </div>
      </SectionBox>

      {/* 6. Campus / Certificates / Self Eval */}
      <SectionBox id="more" title="六、校园实践 / 证书获奖 / 自我评价" icon={Award}>
        <div className="space-y-3 pt-2">
          <div className="space-y-1">
            <label className="block text-[11px] font-medium text-fg-secondary">
              校园实践 / 社团经历（每行一条，选填）
            </label>
            <textarea
              rows={2}
              value={(resume.campusExperiences || []).join("\n")}
              placeholder="如：校计算机协会技术部长，组织编程训练营（没有可留空）"
              onChange={(e) =>
                setResume((prev) => ({
                  ...prev,
                  campusExperiences: e.target.value
                    ? e.target.value.split("\n")
                    : [],
                }))
              }
              className={`${inputCls} resize-y leading-relaxed`}
            />
          </div>

          <div className="space-y-1">
            <label className="block text-[11px] font-medium text-fg-secondary">
              技能证书与获奖（每行一条，选填）
            </label>
            <textarea
              rows={2}
              value={(resume.certificates || []).join("\n")}
              placeholder="如：英语四级 470 / 传智杯国赛一等奖（没有可留空）"
              onChange={(e) =>
                setResume((prev) => ({
                  ...prev,
                  certificates: e.target.value ? e.target.value.split("\n") : [],
                }))
              }
              className={`${inputCls} resize-y leading-relaxed`}
            />
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label className="block text-[11px] font-medium text-fg-secondary">
                自我评价（选填）
              </label>
              <button
                type="button"
                disabled={polishingId === "self-eval"}
                onClick={() =>
                  void handleAiPolish({
                    id: "self-eval",
                    title: "个人自我评价",
                    rawText: resume.selfEvaluation || "",
                    onApply: (bullets) =>
                      setResume((prev) => ({
                        ...prev,
                        selfEvaluation: bullets.join(" "),
                      })),
                  })
                }
                className="inline-flex items-center gap-1 text-[11px] text-[#e8d5ce] hover:text-white cursor-pointer"
              >
                <Sparkles className="w-3 h-3" />
                <span>AI 润色</span>
              </button>
            </div>
            <textarea
              rows={2}
              value={resume.selfEvaluation || ""}
              placeholder="简洁概括工程素养与学习力（不填自动隐藏）"
              onChange={(e) =>
                setResume((prev) => ({
                  ...prev,
                  selfEvaluation: e.target.value,
                }))
              }
              className={`${inputCls} resize-y leading-relaxed`}
            />
          </div>
        </div>
      </SectionBox>
    </div>
  );
}
