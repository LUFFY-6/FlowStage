"use client";

import React from "react";
import { motion } from "framer-motion";
import {
  Briefcase,
  GraduationCap,
  Award,
  BookOpenCheck,
  Landmark,
  Globe2,
  ArrowRight,
  Sparkles,
} from "lucide-react";
import { SpotlightCard } from "@/components/ui/spotlight-card";
import {
  WORKFLOW_TRACK_LIST,
  type WorkflowTrack,
} from "@/lib/flowstage-store";

interface TrackOnboardingGateProps {
  userName?: string;
  onSelectTrack: (track: WorkflowTrack) => void;
}

const TRACK_DETAILS: Record<
  WorkflowTrack,
  {
    badge: string;
    highlights: string[];
    accent: "champagne" | "emerald" | "amber" | "sky" | "rose";
    Icon: React.ComponentType<{ className?: string }>;
  }
> = {
  career: {
    badge: "秋招 / 春招 / 实习",
    highlights: ["岗位雷达精准锁岗", "高定简历 + JD 契合度", "大厂模拟面试压测"],
    accent: "champagne",
    Icon: Briefcase,
  },
  defense: {
    badge: "竞赛路演 / 毕业答辩",
    highlights: ["15 页高定 PPT 共创", "评委 3 秒 X 光体检", "控时答辩与追问彩排"],
    accent: "amber",
    Icon: GraduationCap,
  },
  baoyan: {
    badge: "夏令营 / 预推免",
    highlights: ["64 所 985/211 生源库", "主简历四维差距诊断", "学术简历 & 教授复试"],
    accent: "emerald",
    Icon: Award,
  },
  kaoyan: {
    badge: "初试择校 / 复试备战",
    highlights: ["64 所院校 5 年复试线", "估分一键冲稳保匹配", "复试专业课模拟面试"],
    accent: "sky",
    Icon: BookOpenCheck,
  },
  kaogong: {
    badge: "国考 / 省考 / 选调 / 事业编",
    highlights: ["条件过滤避开千人坑", "行测申论高频公式库", "结构化 5 大题型压测"],
    accent: "rose",
    Icon: Landmark,
  },
  abroad: {
    badge: "美 / 英 / 欧 / 港澳 / 新西兰",
    highlights: ["6 大地区花销学制对比", "29 所 QS 名校智能定校", "国际英文 CV & 英文面"],
    accent: "sky",
    Icon: Globe2,
  },
};

export function TrackOnboardingGate({
  userName,
  onSelectTrack,
}: TrackOnboardingGateProps) {
  return (
    <div className="mx-auto max-w-[1220px] px-4 py-10 sm:px-6 sm:py-14">
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="space-y-8"
      >
        <div className="text-center space-y-3 max-w-2xl mx-auto">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/[0.05] border border-[#e8d5ce]/30 px-4 py-1.5 text-xs text-[#e8d5ce]">
            <Sparkles className="w-3.5 h-3.5" />
            <span>
              {userName ? `欢迎回来，${userName}` : "开启你的专属备战空间"} · 第一步
            </span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
            选择备战方向
          </h1>
          <p className="text-xs sm:text-sm text-fg-secondary leading-relaxed">
            选择一个备战方向，随时可在左上角切换。
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {WORKFLOW_TRACK_LIST.map((track) => {
            const detail = TRACK_DETAILS[track.id];
            const Icon = detail.Icon;
            return (
              <SpotlightCard
                key={track.id}
                interactive
                accent={detail.accent}
                onClick={() => onSelectTrack(track.id)}
                className="p-6 flex flex-col justify-between gap-5 group"
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="grid h-11 w-11 place-items-center rounded-2xl bg-white/[0.06] border border-white/10 text-[#e8d5ce] group-hover:scale-105 transition-transform">
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="rounded-full bg-white/[0.05] border border-white/10 px-2.5 py-1 text-[10.5px] text-fg-secondary">
                      {detail.badge}
                    </span>
                  </div>

                  <div>
                    <h2 className="text-lg font-bold text-white group-hover:text-[#e8d5ce] transition-colors">
                      {track.label}
                    </h2>
                    <p className="mt-1 text-xs text-fg-muted">{track.tagline}</p>
                  </div>

                  <ul className="space-y-1.5 text-xs text-white/80">
                    {detail.highlights.map((h) => (
                      <li key={h} className="flex items-center gap-2">
                        <span className="h-1 w-1 rounded-full bg-[#e8d5ce]" />
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-white/[0.08] text-xs font-medium text-[#e8d5ce]">
                  <span>进入{track.shortLabel}工作台</span>
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </div>
              </SpotlightCard>
            );
          })}
        </div>
      </motion.div>
    </div>
  );
}
