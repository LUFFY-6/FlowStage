"use client";

import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  FileText,
  Presentation,
  Radio,
  BriefcaseBusiness,
  CheckCircle2,
  MousePointerClick,
} from "lucide-react";

interface ShowcaseCardItem {
  id: string;
  tag: string;
  title: string;
  subtitle: string;
  accent: string;
  icon: React.ElementType;
  metrics: { label: string; value: string }[];
  previewImage?: string;
}

const SHOWCASE_CARDS: ShowcaseCardItem[] = [
  {
    id: "card-ppt",
    tag: "108 份真实 PowerPoint 原件",
    title: "十大专题答辩与路演 PPT 工坊",
    subtitle: "毕业答辩 · 职规赛 · 学术风 · 学生会竞选，支持一键下载 .pptx 与在线 16:9 精修",
    accent: "#e8d5ce",
    icon: Presentation,
    previewImage: "/ppt-templates/thumbs/grad-15.png",
    metrics: [
      { label: "原件分类", value: "10 大专题" },
      { label: "画幅比例", value: "16:9 原生" },
    ],
  },
  {
    id: "card-resume",
    tag: "50 份可编辑 Word 简历原件",
    title: "实时 A4 简历体检与 STAR 精修舱",
    subtitle: "单页 / 双页 / 含自荐信 / 四页完整版全收录，支持拖拽滑块对比修改前后差异",
    accent: "#d4969e",
    icon: FileText,
    previewImage: "/resume-templates/previews/two-031.png",
    metrics: [
      { label: "Word 原件", value: "50 份" },
      { label: "JD 狙击雷达", value: "实时打分" },
    ],
  },
  {
    id: "card-studio",
    tag: "微软神经男女声考官 · 0帧上传",
    title: "端侧隐私演练舞台与视线控时仪",
    subtitle: "直接投屏原版 PDF 课件，4 款真人男女声考官围绕你的真实项目连环追问",
    accent: "#c5b3e6",
    icon: Radio,
    metrics: [
      { label: "考官声线", value: "4 款真人声" },
      { label: "视频帧上传", value: "0 Bytes" },
    ],
  },
  {
    id: "card-career",
    tag: "校招看板 + 保研套磁 + 3D 闪卡",
    title: "大学生求职与升学全流程百宝箱",
    subtitle: "从投递漏斗追踪、简历同步生成导师套磁信，到高频面试题 3D 翻转闪卡记忆",
    accent: "#f5d7a1",
    icon: BriefcaseBusiness,
    metrics: [
      { label: "投递阶段", value: "4 栏看板" },
      { label: "高频闪卡", value: "3D 翻转" },
    ],
  },
];

export function CardSwapShowcase({
  onSelectCard,
}: {
  onSelectCard?: (route: string) => void;
}) {
  const [order, setOrder] = useState<number[]>([0, 1, 2, 3]);
  const [paused, setPaused] = useState(false);

  const cycleFrontToBack = () => {
    setOrder((prev) => [...prev.slice(1), prev[0]]);
  };

  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(cycleFrontToBack, 4200);
    return () => window.clearInterval(timer);
  }, [paused]);

  const routeMap: Record<string, string> = {
    "card-ppt": "/ppt",
    "card-resume": "/resume",
    "card-studio": "/studio",
    "card-career": "/career",
  };

  return (
    <div
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className="relative w-full max-w-[490px] h-[390px] sm:h-[420px] mx-auto select-none"
    >
      {order.map((cardIdx, stackPos) => {
        const card = SHOWCASE_CARDS[cardIdx];
        const Icon = card.icon;
        const isFront = stackPos === 0;

        return (
          <motion.div
            key={card.id}
            layout
            initial={false}
            animate={{
              y: stackPos * -18,
              x: stackPos * 14,
              scale: 1 - stackPos * 0.055,
              rotateZ: stackPos * 2.2,
              opacity: 1 - stackPos * 0.2,
              zIndex: 40 - stackPos * 10,
            }}
            transition={{
              type: "spring",
              stiffness: 290,
              damping: 26,
            }}
            onClick={() => {
              if (isFront) {
                cycleFrontToBack();
              } else {
                setOrder((prev) => [
                  cardIdx,
                  ...prev.filter((idx) => idx !== cardIdx),
                ]);
              }
            }}
            className="absolute inset-x-0 bottom-0 h-[350px] sm:h-[372px] rounded-[28px] bg-[#16131c]/95 border border-white/18 p-5 sm:p-6 shadow-[0_28px_70px_rgba(0,0,0,0.72)] backdrop-blur-2xl cursor-pointer flex flex-col justify-between overflow-hidden"
          >
            {/* Ambient Top Corner Glow */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-20 -right-20 h-48 w-48 rounded-full blur-3xl opacity-30"
              style={{ background: card.accent }}
            />

            <div className="space-y-3 relative z-10">
              <div className="flex items-center justify-between gap-2">
                <span
                  className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold text-black"
                  style={{ backgroundColor: card.accent }}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{card.tag}</span>
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] text-white/60">
                  <MousePointerClick className="w-3.5 h-3.5" />
                  <span>点击切牌</span>
                </span>
              </div>

              <div>
                <h3 className="text-lg sm:text-xl font-bold text-white tracking-tight">
                  {card.title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-white/70 line-clamp-2">
                  {card.subtitle}
                </p>
              </div>

              {card.previewImage ? (
                <div className="relative h-36 sm:h-40 w-full overflow-hidden rounded-2xl border border-white/12 bg-black/50">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={card.previewImage}
                    alt={card.title}
                    className="h-full w-full object-cover object-top opacity-95"
                  />
                  <div className="absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-[#16131c] to-transparent" />
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2.5 pt-2">
                  {[
                    "实时眼神接触率追踪",
                    "卡壳 5 秒自动破冰提示",
                    "每页 PPT 控时预算预警",
                    "多轨时间轴复盘归档",
                  ].map((feat) => (
                    <div
                      key={feat}
                      className="flex items-center gap-2 rounded-xl bg-white/[0.05] border border-white/10 px-3 py-2.5 text-xs text-white/90"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#e8d5ce] shrink-0" />
                      <span className="truncate">{feat}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="relative z-10 flex items-center justify-between border-t border-white/10 pt-3">
              <div className="flex items-center gap-4">
                {card.metrics.map((m) => (
                  <div key={m.label}>
                    <div className="text-[10px] text-white/50">{m.label}</div>
                    <div className="font-mono text-xs font-semibold text-white">
                      {m.value}
                    </div>
                  </div>
                ))}
              </div>

              {onSelectCard && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectCard(routeMap[card.id] || "/workspace");
                  }}
                  className="rounded-full bg-white/12 hover:bg-white hover:text-black px-3.5 py-1.5 text-xs font-semibold text-white transition-colors cursor-pointer"
                >
                  立即体验 →
                </button>
              )}
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}
