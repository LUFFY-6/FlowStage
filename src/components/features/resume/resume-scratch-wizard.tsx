"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Compass,
  UserCheck,
  Layers,
  CheckCircle2,
  ChevronRight,
  ChevronLeft,
  RotateCcw,
  Printer,
  Plus,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useFlowStage } from "@/lib/flowstage-store";
import { RESUME_SKINS } from "@/data/mocks/templates-mock";
import type { ResumeProject } from "@/data/mocks/resume-mock";

interface TrackPreset {
  id: string;
  label: string;
  targetRole: string;
  suggestedSkills: string[];
  projectTemplates: Omit<ResumeProject, "id">[];
}

const TRACK_PRESETS: TrackPreset[] = [
  {
    id: "fe",
    label: "前端开发",
    targetRole: "前端开发实习生（2027届）",
    suggestedSkills: [
      "熟练掌握 TypeScript、React 19、Next.js App Router 与现代工程化体系",
      "掌握 Web Vitals 首屏性能调优、虚拟列表与 Canvas 交互渲染",
      "熟悉 Vite 分包构建、Playwright 自动化测试与 Git 协作规范",
    ],
    projectTemplates: [
      {
        name: "在线协同文档与知识库前端工作台",
        role: "前端核心负责人",
        period: "2025.10 - 2026.03",
        techStack: ["Next.js", "TypeScript", "WebSocket"],
        summary: "",
        highlights: [
          "基于 React 与 TypeScript 搭建模块化富文本工作台，封装 10+ 高复用交互组件。",
          "引入路由懒加载与动态高度虚拟列表，将万字长文首屏耗时由 1.9s 优化至 430ms。",
        ],
      },
      {
        name: "传智杯参赛作品 · 端侧智能交互系统",
        role: "队长 / 前端架构",
        period: "2026.02 - 2026.05",
        techStack: ["React 19", "Tailwind CSS", "Canvas"],
        summary: "",
        highlights: [
          "主导全站响应式视觉与实时数据看板开发，实现 60 FPS 低延迟端侧遥测可视化。",
        ],
      },
    ],
  },
  {
    id: "be",
    label: "后端与算法",
    targetRole: "后端研发 / 大模型应用实习生（2027届）",
    suggestedSkills: [
      "熟练掌握 Go / Java 并发编程，深入理解协程调度、JVM 内存模型与网络 I/O",
      "熟悉 MySQL 索引调优、Redis 分布式锁缓存一致性与 Kafka 异步削峰",
      "掌握 RAG 检索增强生成、向量数据库检索与 Docker 容器化部署",
    ],
    projectTemplates: [
      {
        name: "高并发校园秒杀与订单网关系统",
        role: "后端负责人",
        period: "2025.09 - 2026.01",
        techStack: ["Go", "Redis", "Kafka", "MySQL"],
        summary: "",
        highlights: [
          "基于 Redis Lua 原子预扣减库存与 Kafka 异步落库，单节点压测稳定承载 6,800 QPS。",
          "设计令牌桶限流与幂等防重表，实现高并发抢购零超卖与 P99 延迟 < 35ms。",
        ],
      },
      {
        name: "企业私有知识库 RAG 智能问答服务",
        role: "算法工程核心成员",
        period: "2026.01 - 2026.04",
        techStack: ["Python", "FastAPI", "Milvus"],
        summary: "",
        highlights: [
          "构建 BM25 + 向量混合检索与重排序管线，知识问答准确率由 68% 提升至 89%。",
        ],
      },
    ],
  },
  {
    id: "pm",
    label: "AI 产品经理",
    targetRole: "AI 产品经理实习生（2027届）",
    suggestedSkills: [
      "熟悉 AI 产品从需求洞察、PRD 撰写、原型设计（Figma）到 AB 实验增长闭环",
      "掌握 Prompt 调优评测集构建、Badcase 归因分析与 SQL 数据漏斗拆解",
      "具备良好的跨团队研发协同推进与用户深度访谈能力",
    ],
    projectTemplates: [
      {
        name: "高校 AI 论文阅读与文献综述助手（0 到 1）",
        role: "产品负责人",
        period: "2025.10 - 2026.03",
        techStack: ["Figma", "SQL", "Prompt 评测"],
        summary: "",
        highlights: [
          "深度访谈 45 位本硕用户定位文献精读痛点，独立输出完整 PRD 与交互高保真原型。",
          "构建 200 条黄金评测集迭代摘要准确率，内测次周留存率达 44.6%。",
        ],
      },
    ],
  },
  {
    id: "baoyan",
    label: "学术保研",
    targetRole: "计算机科学与技术 · 推免直博/学硕申请",
    suggestedSkills: [
      "扎实的数理与算法功底，熟练使用 PyTorch、CUDA 与 Linux 多卡分布式训练",
      "熟悉多模态大模型微调、计算机视觉轻量化网络设计与 LaTeX 学术论文写作",
      "英语 CET-6 610+，能够流畅阅读顶会英文文献并进行全英文学术汇报",
    ],
    projectTemplates: [
      {
        name: "国创重点项目 · 轻量化多模态视觉感知网络",
        role: "第一学生负责人",
        period: "2025.05 - 2026.03",
        techStack: ["PyTorch", "Vision Transformer"],
        summary: "",
        highlights: [
          "提出动态稀疏跨模态注意力模块，在公开基准数据集上模型参数量降低 38%，推理提速 1.7x。",
          "以第一作者撰写学术论文在投 CCF-B 类会议，申请国家发明专利 1 项。",
        ],
      },
    ],
  },
];

const WIZARD_STEPS = [
  { num: 1, label: "选择方向", icon: Compass },
  { num: 2, label: "个人与教育", icon: UserCheck },
  { num: 3, label: "经历积木", icon: Layers },
  { num: 4, label: "技能与生成", icon: CheckCircle2 },
];

interface ResumeScratchWizardProps {
  onFinishToEditor: () => void;
}

export function ResumeScratchWizard({
  onFinishToEditor,
}: ResumeScratchWizardProps) {
  const { resume, setResume, activeSkin, setActiveSkin, triggerToast } =
    useFlowStage();
  const [step, setStep] = useState(1);
  const [selectedTrackId, setSelectedTrackId] = useState("fe");

  const currentTrack =
    TRACK_PRESETS.find((t) => t.id === selectedTrackId) ?? TRACK_PRESETS[0];

  const handleResetBlank = () => {
    setResume({
      name: "",
      targetRole: currentTrack.targetRole,
      phone: "",
      email: "",
      github: "",
      city: "",
      education: {
        school: "",
        degree: "本科 · 2027届",
        major: "",
        period: "2023.09 - 2027.06",
        gpa: "",
        honors: "",
      },
      projects: [],
      skills: [],
    });
    triggerToast("已清空画布，开始从零构建专属 A4 简历");
  };

  const handleSelectTrack = (track: TrackPreset) => {
    setSelectedTrackId(track.id);
    setResume((prev) => ({
      ...prev,
      targetRole: track.targetRole,
    }));
  };

  const handleAddTemplateProject = (tpl: Omit<ResumeProject, "id">) => {
    const exists = resume.projects.some((p) => p.name === tpl.name);
    if (exists) {
      triggerToast("该经历模块已在右侧简历中");
      return;
    }
    setResume((prev) => ({
      ...prev,
      projects: [
        ...prev.projects,
        {
          ...tpl,
          id: `scratch-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        },
      ],
    }));
    triggerToast(`已装入经历模块：${tpl.name}`);
  };

  const handleToggleSkill = (skillLine: string) => {
    setResume((prev) => {
      const has = prev.skills.includes(skillLine);
      return {
        ...prev,
        skills: has
          ? prev.skills.filter((s) => s !== skillLine)
          : [...prev.skills, skillLine],
      };
    });
  };

  const inputClass =
    "w-full rounded-2xl bg-black/[0.04] dark:bg-white/[0.05] px-4 py-2.5 text-sm text-fg outline-none shadow-[inset_0_0_0_1px_var(--border-hairline)] focus:shadow-[inset_0_0_0_1.5px_rgba(16,185,129,0.55)] transition-all";

  const isTwoCol = activeSkin === "dense-two-col";
  const isAcademic = activeSkin === "academic-clean";

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left 6 Cols: 4-Step Zero-to-One Guided Builder */}
      <div className="lg:col-span-6 double-bezel">
        <Card className="p-6 sm:p-7 space-y-6">
          <div className="flex items-center justify-between gap-2">
            <div className="grid grid-cols-4 gap-1.5 flex-1 rounded-full bg-black/[0.04] dark:bg-white/[0.05] p-1">
              {WIZARD_STEPS.map((s) => {
                const Icon = s.icon;
                const active = step === s.num;
                return (
                  <button
                    key={s.num}
                    type="button"
                    onClick={() => setStep(s.num)}
                    className={`relative flex items-center justify-center gap-1.5 rounded-full py-2 text-xs font-medium transition-colors cursor-pointer ${
                      active ? "text-fg" : "text-fg-secondary hover:text-fg"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="scratch-step-pill"
                        transition={{
                          type: "spring",
                          stiffness: 400,
                          damping: 32,
                        }}
                        className="absolute inset-0 rounded-full bg-white shadow-sm dark:bg-white/[0.14]"
                      />
                    )}
                    <Icon className="relative z-10 w-3.5 h-3.5" strokeWidth={1.75} />
                    <span className="relative z-10 hidden sm:inline">
                      {s.label}
                    </span>
                    <span className="relative z-10 sm:hidden font-mono">
                      0{s.num}
                    </span>
                  </button>
                );
              })}
            </div>

            <Button
              variant="ghost"
              size="sm"
              onClick={handleResetBlank}
              title="清空所有字段从空白页开始"
            >
              <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>清空空白</span>
            </Button>
          </div>

          <AnimatePresence mode="wait">
            {step === 1 && (
              <motion.div
                key="step1"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="space-y-4"
              >
                <h3 className="text-lg font-semibold text-fg">
                  选择你的目标赛道
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  {TRACK_PRESETS.map((track) => {
                    const active = selectedTrackId === track.id;
                    return (
                      <button
                        key={track.id}
                        type="button"
                        onClick={() => handleSelectTrack(track)}
                        className={`rounded-2xl p-4 text-left transition-all cursor-pointer ${
                          active
                            ? "bg-emerald-500/14 text-fg shadow-[inset_0_0_0_1.5px_rgba(16,185,129,0.5)]"
                            : "bg-black/[0.03] dark:bg-white/[0.04] text-fg-secondary hover:text-fg shadow-[inset_0_0_0_1px_var(--border-hairline)]"
                        }`}
                      >
                        <div className="text-sm font-semibold text-fg">
                          {track.label}
                        </div>
                        <div className="mt-1 text-xs text-fg-secondary truncate">
                          {track.targetRole}
                        </div>
                      </button>
                    );
                  })}
                </div>

                <label className="block space-y-1.5 pt-2">
                  <span className="text-xs font-medium text-fg-secondary">
                    自定义求职意向标题
                  </span>
                  <input
                    type="text"
                    placeholder="例如：前端开发实习生（可实习 6 个月）"
                    value={resume.targetRole}
                    onChange={(e) =>
                      setResume((prev) => ({
                        ...prev,
                        targetRole: e.target.value,
                      }))
                    }
                    className={inputClass}
                  />
                </label>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div
                key="step2"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="space-y-4"
              >
                <h3 className="text-lg font-semibold text-fg">
                  填写个人信息与学校背景
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <input
                    type="text"
                    placeholder="你的姓名"
                    value={resume.name}
                    onChange={(e) =>
                      setResume((p) => ({ ...p, name: e.target.value }))
                    }
                    className={inputClass}
                  />
                  <input
                    type="text"
                    placeholder="意向城市（如：上海 / 杭州）"
                    value={resume.city}
                    onChange={(e) =>
                      setResume((p) => ({ ...p, city: e.target.value }))
                    }
                    className={inputClass}
                  />
                  <input
                    type="text"
                    placeholder="手机号码"
                    value={resume.phone}
                    onChange={(e) =>
                      setResume((p) => ({ ...p, phone: e.target.value }))
                    }
                    className={inputClass}
                  />
                  <input
                    type="text"
                    placeholder="联系邮箱"
                    value={resume.email}
                    onChange={(e) =>
                      setResume((p) => ({ ...p, email: e.target.value }))
                    }
                    className={inputClass}
                  />
                  <input
                    type="text"
                    placeholder="学校名称"
                    value={resume.education.school}
                    onChange={(e) =>
                      setResume((p) => ({
                        ...p,
                        education: { ...p.education, school: e.target.value },
                      }))
                    }
                    className={inputClass}
                  />
                  <input
                    type="text"
                    placeholder="专业名称"
                    value={resume.education.major}
                    onChange={(e) =>
                      setResume((p) => ({
                        ...p,
                        education: { ...p.education, major: e.target.value },
                      }))
                    }
                    className={inputClass}
                  />
                  <input
                    type="text"
                    placeholder="GPA / 专业排名 / 英语四六级"
                    value={resume.education.gpa}
                    onChange={(e) =>
                      setResume((p) => ({
                        ...p,
                        education: { ...p.education, gpa: e.target.value },
                      }))
                    }
                    className={`${inputClass} sm:col-span-2`}
                  />
                  <input
                    type="text"
                    placeholder="奖学金与竞赛荣誉"
                    value={resume.education.honors}
                    onChange={(e) =>
                      setResume((p) => ({
                        ...p,
                        education: { ...p.education, honors: e.target.value },
                      }))
                    }
                    className={`${inputClass} sm:col-span-2`}
                  />
                </div>
              </motion.div>
            )}

            {step === 3 && (
              <motion.div
                key="step3"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="space-y-4"
              >
                <h3 className="text-lg font-semibold text-fg">
                  点击装入 STAR 经历积木
                </h3>
                <div className="space-y-2.5">
                  {currentTrack.projectTemplates.map((tpl) => (
                    <button
                      key={tpl.name}
                      type="button"
                      onClick={() => handleAddTemplateProject(tpl)}
                      className="w-full rounded-2xl bg-black/[0.03] dark:bg-white/[0.04] p-4 text-left transition-all hover:bg-emerald-500/10 shadow-[inset_0_0_0_1px_var(--border-hairline)] cursor-pointer flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-fg truncate">
                          {tpl.name}
                        </div>
                        <div className="text-xs text-fg-secondary mt-0.5 truncate">
                          {tpl.highlights[0]}
                        </div>
                      </div>
                      <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-300">
                        <Plus className="w-4 h-4" strokeWidth={1.75} />
                      </span>
                    </button>
                  ))}

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      handleAddTemplateProject({
                        name: "自定义项目 / 课程实践经历",
                        role: "项目负责人",
                        period: "2026.01 - 2026.05",
                        techStack: [],
                        summary: "",
                        highlights: [
                          "针对具体业务痛点设计核心方案，取得可量化的性能或效率提升。",
                        ],
                      })
                    }
                    className="w-full"
                  >
                    <Plus className="w-4 h-4" strokeWidth={1.75} />
                    <span>添加空白自定义经历</span>
                  </Button>
                </div>
              </motion.div>
            )}

            {step === 4 && (
              <motion.div
                key="step4"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="space-y-4"
              >
                <h3 className="text-lg font-semibold text-fg">
                  点选专业技能并完成创建
                </h3>
                <div className="space-y-2">
                  {currentTrack.suggestedSkills.map((sk) => {
                    const selected = resume.skills.includes(sk);
                    return (
                      <button
                        key={sk}
                        type="button"
                        onClick={() => handleToggleSkill(sk)}
                        className={`w-full rounded-2xl p-3.5 text-left text-xs leading-relaxed transition-all cursor-pointer ${
                          selected
                            ? "bg-emerald-500/14 text-fg shadow-[inset_0_0_0_1.5px_rgba(16,185,129,0.45)]"
                            : "bg-black/[0.03] dark:bg-white/[0.04] text-fg-secondary hover:text-fg shadow-[inset_0_0_0_1px_var(--border-hairline)]"
                        }`}
                      >
                        {sk}
                      </button>
                    );
                  })}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Wizard Footer Controls */}
          <div className="flex items-center justify-between pt-2 border-t border-black/[0.06] dark:border-white/[0.07]">
            <Button
              variant="outline"
              size="sm"
              disabled={step === 1}
              onClick={() => setStep((s) => Math.max(1, s - 1))}
            >
              <ChevronLeft className="w-4 h-4" strokeWidth={1.75} />
              <span>上一步</span>
            </Button>

            {step < 4 ? (
              <Button
                variant="default"
                size="sm"
                onClick={() => setStep((s) => Math.min(4, s + 1))}
              >
                <span>下一步</span>
                <ChevronRight className="w-4 h-4" strokeWidth={1.75} />
              </Button>
            ) : (
              <Button
                variant="emerald-solid"
                size="sm"
                onClick={() => {
                  triggerToast("简历初稿构建完成，已进入完整细节编辑器");
                  onFinishToEditor();
                }}
              >
                <CheckCircle2 className="w-4 h-4" strokeWidth={1.75} />
                <span>完成并精细编辑</span>
              </Button>
            )}
          </div>
        </Card>
      </div>

      {/* Right 6 Cols: Real-time Pure White A4 Paper Sheet */}
      <div className="lg:col-span-6 double-bezel">
        <Card className="p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex rounded-full bg-black/[0.04] dark:bg-white/[0.05] p-1">
              {RESUME_SKINS.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setActiveSkin(s.id)}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                    activeSkin === s.id
                      ? "bg-white text-fg shadow-sm dark:bg-white/[0.14]"
                      : "text-fg-secondary hover:text-fg"
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
            <Button
              size="sm"
              variant="emerald"
              onClick={() => window.print()}
            >
              <Printer className="w-4 h-4" strokeWidth={1.75} />
              <span>导出 PDF</span>
            </Button>
          </div>

          <div className="rounded-2xl bg-white text-zinc-800 p-6 sm:p-7 shadow-[0_20px_50px_-15px_rgba(0,0,0,0.35),0_0_0_1px_rgba(0,0,0,0.06)] space-y-3.5 min-h-[460px]">
            <div
              className={`pb-3 border-b-[1.5px] ${
                isAcademic
                  ? "border-zinc-900 text-center"
                  : "border-zinc-900 flex items-start justify-between gap-3"
              }`}
            >
              <div>
                <h3 className="text-xl font-bold tracking-tight text-zinc-950">
                  {resume.name || "你的姓名"}
                </h3>
                <p className="text-xs font-medium text-zinc-700 mt-1">
                  求职意向：{resume.targetRole || "待填写目标岗位"}
                  {resume.city ? ` · ${resume.city}` : ""}
                </p>
                <p className="text-[11px] font-mono text-zinc-500 mt-1">
                  {resume.phone || "138-xxxx-xxxx"} |{" "}
                  {resume.email || "you@edu.cn"}
                </p>
              </div>
              {!isAcademic && (
                <div className="flex h-14 w-11 shrink-0 items-center justify-center rounded border border-zinc-200 bg-zinc-50 text-xs font-bold text-zinc-600">
                  {(resume.name || "简").slice(0, 1)}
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
                    <span>{resume.education.school || "待填写学校名称"}</span>
                    <span className="font-mono text-[10.5px] font-normal text-zinc-600">
                      {resume.education.period}
                    </span>
                  </div>
                  <div className="text-[11px] text-zinc-700 mt-0.5">
                    {resume.education.degree}{" "}
                    {resume.education.major ? `· ${resume.education.major}` : ""}
                  </div>
                  {(resume.education.gpa || resume.education.honors) && (
                    <div className="text-[11px] text-zinc-600 mt-0.5">
                      {[resume.education.gpa, resume.education.honors]
                        .filter(Boolean)
                        .join(" | ")}
                    </div>
                  )}
                </div>

                <div>
                  <div className="mb-1 flex items-center gap-1.5 border-b border-zinc-200 pb-0.5 text-[11px] font-bold uppercase tracking-wider text-zinc-900">
                    <span className="h-3 w-1 rounded-full bg-zinc-900" />
                    <span>专业技能</span>
                  </div>
                  {resume.skills.length > 0 ? (
                    <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-zinc-700 leading-relaxed">
                      {resume.skills.map((s, idx) => (
                        <li key={idx}>{s}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-[11px] text-zinc-400">
                      在第 4 步点选技能后将自动填入此处...
                    </p>
                  )}
                </div>
              </div>

              <div className={isTwoCol ? "col-span-8 space-y-3" : "space-y-3"}>
                <div className="mb-1 flex items-center gap-1.5 border-b border-zinc-200 pb-0.5 text-[11px] font-bold uppercase tracking-wider text-zinc-900">
                  <span className="h-3 w-1 rounded-full bg-zinc-900" />
                  <span>项目与实践经历</span>
                </div>
                {resume.projects.length > 0 ? (
                  resume.projects.map((proj) => (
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
                  ))
                ) : (
                  <p className="text-[11px] text-zinc-400">
                    在第 3 步点击装入经历积木后将实时呈现在此处...
                  </p>
                )}
              </div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
