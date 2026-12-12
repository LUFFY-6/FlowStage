"use client";

import React from "react";
import Link from "next/link";
import {
  FileText,
  Presentation,
  Target,
  Radio,
  LineChart,
  BriefcaseBusiness,
} from "lucide-react";
import { FlowStageMark } from "@/components/ui/flowstage-mark";

export function AnimatedBeamHub() {
  return (
    <div className="relative w-full overflow-hidden rounded-2xl bg-[#120f17]/80 border border-white/10 p-5">
      {/* Animated SVG Energy Beams */}
      <svg
        viewBox="0 0 520 230"
        className="pointer-events-none absolute inset-0 h-full w-full"
        fill="none"
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id="beam-left-1" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="rgba(232,213,206,0.08)" />
            <stop offset="50%" stopColor="rgba(232,213,206,0.85)" />
            <stop offset="100%" stopColor="rgba(212,150,158,0.15)" />
          </linearGradient>
          <linearGradient id="beam-right-1" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="rgba(212,150,158,0.2)" />
            <stop offset="55%" stopColor="rgba(255,255,255,0.9)" />
            <stop offset="100%" stopColor="rgba(232,213,206,0.1)" />
          </linearGradient>
        </defs>

        {/* Base Subtle Tracks */}
        <path d="M 96 42 C 175 42, 185 115, 260 115" stroke="rgba(255,255,255,0.1)" strokeWidth="1.5" />
        <path d="M 96 115 L 260 115" stroke="rgba(255,255,255,0.1)" strokeWidth="1.5" />
        <path d="M 96 188 C 175 188, 185 115, 260 115" stroke="rgba(255,255,255,0.1)" strokeWidth="1.5" />

        <path d="M 260 115 C 335 115, 345 42, 424 42" stroke="rgba(255,255,255,0.1)" strokeWidth="1.5" />
        <path d="M 260 115 L 424 115" stroke="rgba(255,255,255,0.1)" strokeWidth="1.5" />
        <path d="M 260 115 C 335 115, 345 188, 424 188" stroke="rgba(255,255,255,0.1)" strokeWidth="1.5" />

        {/* Flowing Energy Pulses */}
        <path
          d="M 96 42 C 175 42, 185 115, 260 115"
          stroke="url(#beam-left-1)"
          strokeWidth="2.2"
          strokeDasharray="48 160"
        >
          <animate attributeName="stroke-dashoffset" from="208" to="0" dur="2.8s" repeatCount="indefinite" />
        </path>
        <path
          d="M 96 115 L 260 115"
          stroke="url(#beam-left-1)"
          strokeWidth="2.2"
          strokeDasharray="44 150"
        >
          <animate attributeName="stroke-dashoffset" from="194" to="0" dur="2.3s" repeatCount="indefinite" />
        </path>
        <path
          d="M 96 188 C 175 188, 185 115, 260 115"
          stroke="url(#beam-left-1)"
          strokeWidth="2.2"
          strokeDasharray="48 160"
        >
          <animate attributeName="stroke-dashoffset" from="208" to="0" dur="3.1s" repeatCount="indefinite" />
        </path>

        <path
          d="M 260 115 C 335 115, 345 42, 424 42"
          stroke="url(#beam-right-1)"
          strokeWidth="2.2"
          strokeDasharray="48 160"
        >
          <animate attributeName="stroke-dashoffset" from="208" to="0" dur="2.6s" repeatCount="indefinite" />
        </path>
        <path
          d="M 260 115 L 424 115"
          stroke="url(#beam-right-1)"
          strokeWidth="2.2"
          strokeDasharray="44 150"
        >
          <animate attributeName="stroke-dashoffset" from="194" to="0" dur="2.2s" repeatCount="indefinite" />
        </path>
        <path
          d="M 260 115 C 335 115, 345 188, 424 188"
          stroke="url(#beam-right-1)"
          strokeWidth="2.2"
          strokeDasharray="48 160"
        >
          <animate attributeName="stroke-dashoffset" from="208" to="0" dur="2.9s" repeatCount="indefinite" />
        </path>
      </svg>

      {/* Interactive 3-Column Node Topology */}
      <div className="relative z-10 grid grid-cols-3 items-center gap-2 min-h-[196px]">
        {/* Left Inputs */}
        <div className="flex flex-col justify-between h-full gap-3">
          <Link
            href="/resume?tab=templates"
            className="inline-flex items-center gap-2 rounded-xl bg-white/[0.06] hover:bg-white hover:text-black border border-white/15 px-3 py-2 text-[11.5px] font-medium text-white transition-all shadow-md"
          >
            <FileText className="w-3.5 h-3.5 text-[#e8d5ce] shrink-0" />
            <span className="truncate">50份 Word 简历</span>
          </Link>
          <Link
            href="/ppt"
            className="inline-flex items-center gap-2 rounded-xl bg-white/[0.06] hover:bg-white hover:text-black border border-white/15 px-3 py-2 text-[11.5px] font-medium text-white transition-all shadow-md"
          >
            <Presentation className="w-3.5 h-3.5 text-[#e8d5ce] shrink-0" />
            <span className="truncate">108份 答辩 PPT</span>
          </Link>
          <Link
            href="/resume?tab=refine-jd"
            className="inline-flex items-center gap-2 rounded-xl bg-white/[0.06] hover:bg-white hover:text-black border border-white/15 px-3 py-2 text-[11.5px] font-medium text-white transition-all shadow-md"
          >
            <Target className="w-3.5 h-3.5 text-[#d4969e] shrink-0" />
            <span className="truncate">目标岗位 JD</span>
          </Link>
        </div>

        {/* Center AI Core */}
        <div className="flex flex-col items-center justify-center text-center">
          <div className="relative grid h-16 w-16 place-items-center rounded-2xl bg-white text-black shadow-[0_0_38px_rgba(232,213,206,0.45)]">
            <FlowStageMark />
            <span className="absolute -bottom-1.5 rounded-full bg-[#18141c] border border-white/25 px-2 py-0.5 font-mono text-[9px] text-[#e8d5ce]">
              AI CORE
            </span>
          </div>
        </div>

        {/* Right Outputs */}
        <div className="flex flex-col justify-between h-full gap-3 items-end">
          <Link
            href="/studio"
            className="w-full inline-flex items-center justify-end gap-2 rounded-xl bg-white/[0.06] hover:bg-white hover:text-black border border-white/15 px-3 py-2 text-[11.5px] font-medium text-white transition-all shadow-md"
          >
            <span className="truncate">真人考官演练</span>
            <Radio className="w-3.5 h-3.5 text-[#e8d5ce] shrink-0" />
          </Link>
          <Link
            href="/replay"
            className="w-full inline-flex items-center justify-end gap-2 rounded-xl bg-white/[0.06] hover:bg-white hover:text-black border border-white/15 px-3 py-2 text-[11.5px] font-medium text-white transition-all shadow-md"
          >
            <span className="truncate">多轨量化复盘</span>
            <LineChart className="w-3.5 h-3.5 text-[#e8d5ce] shrink-0" />
          </Link>
          <Link
            href="/career"
            className="w-full inline-flex items-center justify-end gap-2 rounded-xl bg-white/[0.06] hover:bg-white hover:text-black border border-white/15 px-3 py-2 text-[11.5px] font-medium text-white transition-all shadow-md"
          >
            <span className="truncate">Offer 投递闭环</span>
            <BriefcaseBusiness className="w-3.5 h-3.5 text-[#d4969e] shrink-0" />
          </Link>
        </div>
      </div>
    </div>
  );
}
