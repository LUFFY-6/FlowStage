"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Radar,
  FileText,
  Presentation,
  Radio,
  LineChart,
  ArrowRight,
  Target,
  Briefcase,
  GraduationCap,
} from "lucide-react";
import { useFlowStage, type WorkflowTrack } from "@/lib/flowstage-store";
import { analyzeJdMatch } from "@/lib/resume-intelligence";

const CAREER_STEPS = [
  { href: "/career", step: "01", label: "选定目标岗位", icon: Radar },
  { href: "/resume", step: "02", label: "简历对齐精修", icon: FileText },
  { href: "/studio", step: "03", label: "AI 模拟面试", icon: Radio },
  { href: "/replay", step: "04", label: "量化复盘", icon: LineChart },
];

const DEFENSE_STEPS = [
  { href: "/ppt", step: "01", label: "原版 PPT 制作", icon: Presentation },
  { href: "/studio", step: "02", label: "控时答辩演练", icon: Radio },
  { href: "/replay", step: "03", label: "量化复盘", icon: LineChart },
];

export function WorkflowRibbon() {
  const pathname = usePathname();
  const router = useRouter();
  const {
    workflowTrack,
    setWorkflowTrack,
    activeTargetJob,
    resume,
    jdText,
    pptDeck,
    triggerToast,
  } = useFlowStage();

  const jdScore = useMemo(
    () => analyzeJdMatch(resume, jdText).matchScore,
    [resume, jdText]
  );

  if (pathname === "/" || pathname === "/login") {
    return null;
  }

  const steps = workflowTrack === "career" ? CAREER_STEPS : DEFENSE_STEPS;
  const activeStepIdx = steps.findIndex(
    (s) => pathname === s.href || pathname.startsWith(`${s.href}/`)
  );

  const nextStep =
    activeStepIdx >= 0 && activeStepIdx < steps.length - 1
      ? steps[activeStepIdx + 1]
      : activeStepIdx === -1
      ? steps[0]
      : { href: "/studio", step: "↺", label: "再练一次", icon: Radio };

  const handleSwitchTrack = (next: WorkflowTrack) => {
    if (next === workflowTrack) return;
    setWorkflowTrack(next);
    if (next === "career") {
      triggerToast("已切换至「求职面试冲刺」流程（岗位雷达 → 简历精修 → 模拟面试 → 复盘）");
      if (pathname.startsWith("/ppt")) {
        router.push("/career");
      }
    } else {
      triggerToast("已切换至「竞赛 / 论文答辩」流程（原版 PPT → 控时演练 → 复盘）");
      if (pathname.startsWith("/career") || pathname.startsWith("/resume")) {
        router.push("/ppt");
      }
    }
  };

  return (
    <div className="w-full px-4 sm:px-6 no-print">
      <div className="mx-auto max-w-[1820px] rounded-2xl bg-[#14111a]/75 backdrop-blur-xl border border-white/10 px-4 py-2 flex flex-wrap items-center justify-between gap-3">
        {/* Left: Dual-Track Switcher + Context Pill */}
        <div className="flex flex-wrap items-center gap-2.5 text-xs min-w-0">
          <div className="inline-flex items-center rounded-full bg-white/[0.06] border border-white/12 p-0.5 shrink-0">
            <button
              type="button"
              onClick={() => handleSwitchTrack("career")}
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium transition-all cursor-pointer ${
                workflowTrack === "career"
                  ? "bg-white text-black font-semibold shadow-sm"
                  : "text-fg-muted hover:text-white"
              }`}
            >
              <Briefcase className="w-3 h-3" />
              <span>求职冲刺</span>
            </button>
            <button
              type="button"
              onClick={() => handleSwitchTrack("defense")}
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium transition-all cursor-pointer ${
                workflowTrack === "defense"
                  ? "bg-white text-black font-semibold shadow-sm"
                  : "text-fg-muted hover:text-white"
              }`}
            >
              <GraduationCap className="w-3 h-3" />
              <span>竞赛答辩</span>
            </button>
          </div>

          {workflowTrack === "career" ? (
            <>
              <Link
                href="/career"
                className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/12 px-3 py-1 text-[#e8d5ce] transition-colors max-w-[300px]"
              >
                <Target className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">
                  {activeTargetJob
                    ? `${activeTargetJob.company} · ${activeTargetJob.title}`
                    : "未锁定岗位 · 点此挑选"}
                </span>
              </Link>
              <span className="hidden md:inline-flex items-center gap-1 text-[11px] text-fg-muted font-mono">
                契合度 {jdScore}%
              </span>
            </>
          ) : (
            <Link
              href="/ppt"
              className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.06] hover:bg-white/[0.12] border border-white/12 px-3 py-1 text-[#e8d5ce] transition-colors max-w-[320px]"
            >
              <Presentation className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">
                答辩课件：{pptDeck.name}（{pptDeck.slides.length} 页）
              </span>
            </Link>
          )}
        </div>

        {/* Center: Active Track Chronological Flow Breadcrumb */}
        <div className="hidden xl:flex items-center gap-1">
          {steps.map((s, idx) => {
            const Icon = s.icon;
            const active = idx === activeStepIdx;
            const passed = activeStepIdx > idx;
            return (
              <React.Fragment key={s.href}>
                <Link
                  href={s.href}
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] transition-colors ${
                    active
                      ? "bg-white text-black font-semibold"
                      : passed
                      ? "text-[#e8d5ce] hover:bg-white/[0.06]"
                      : "text-fg-muted hover:text-white hover:bg-white/[0.05]"
                  }`}
                >
                  <Icon className="w-3 h-3" />
                  <span>{s.label}</span>
                </Link>
                {idx < steps.length - 1 && (
                  <span className="text-white/20 text-[10px]">→</span>
                )}
              </React.Fragment>
            );
          })}
        </div>

        {/* Right: Contextual Next-Step CTA */}
        <Link
          href={nextStep.href}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#e8d5ce]/15 hover:bg-white hover:text-black border border-[#e8d5ce]/30 px-3.5 py-1 text-xs font-medium text-[#e8d5ce] transition-colors shrink-0"
        >
          <span>下一步：{nextStep.label}</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </div>
  );
}
