"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Search,
  FileText,
  Presentation,
  Radio,
  LineChart,
  BriefcaseBusiness,
  LayoutDashboard,
  Cpu,
  Sparkles,
  ArrowRight,
  Download,
} from "lucide-react";
import type { RealResumeTemplate } from "@/data/real-resume-templates";
import type { RealPptTemplate } from "@/data/real-ppt-templates";
import { useFlowStage } from "@/lib/flowstage-store";

interface CommandItem {
  id: string;
  group: "快速导航" | "快捷动作" | "Word 简历原件 (50)" | "答辩 PPT 原件 (108)";
  title: string;
  subtitle: string;
  icon: React.ElementType;
  action: () => void;
}

export function CommandPalette() {
  const router = useRouter();
  const {
    commandOpen,
    setCommandOpen,
    setAiConfigOpen,
    cycleBackdropStyle,
    triggerToast,
  } = useFlowStage();

  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const [resumeTemplates, setResumeTemplates] = useState<RealResumeTemplate[]>([]);
  const [pptTemplates, setPptTemplates] = useState<RealPptTemplate[]>([]);
  const inputRef = useRef<HTMLInputElement | null>(null);

  // Dynamically load heavy template catalogs (~270 KB) strictly when Command Palette opens
  useEffect(() => {
    if (!commandOpen) return;
    if (resumeTemplates.length > 0 && pptTemplates.length > 0) return;
    let active = true;
    void Promise.all([
      import("@/data/real-resume-templates"),
      import("@/data/real-ppt-templates"),
    ]).then(([rMod, pMod]) => {
      if (!active) return;
      setResumeTemplates(rMod.REAL_RESUME_TEMPLATES);
      setPptTemplates(pMod.REAL_PPT_TEMPLATES);
    });
    return () => {
      active = false;
    };
  }, [commandOpen, resumeTemplates.length, pptTemplates.length]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandOpen(!commandOpen);
      } else if (e.key === "Escape" && commandOpen) {
        setCommandOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [commandOpen, setCommandOpen]);

  useEffect(() => {
    if (commandOpen) {
      setQuery("");
      setActiveIndex(0);
      window.setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [commandOpen]);

  const allItems = useMemo<CommandItem[]>(() => {
    const navItems: CommandItem[] = [
      {
        id: "nav-workspace",
        group: "快速导航",
        title: "进入心流工作台",
        subtitle: "查看全链路作品库、AI 神经拓扑与排练档案",
        icon: LayoutDashboard,
        action: () => router.push("/workspace"),
      },
      {
        id: "nav-resume",
        group: "快速导航",
        title: "打开简历工坊（A4 编辑 + AI 精修 + 50套模板）",
        subtitle: "三栏实时体检、拖拽分屏精修对比与防穿帮押题",
        icon: FileText,
        action: () => router.push("/resume"),
      },
      {
        id: "nav-ppt",
        group: "快速导航",
        title: "打开 PPT 模板工坊（108 套真机原件）",
        subtitle: "10 大专题分类 · 3D 封面画廊 + 在线 16:9 编辑",
        icon: Presentation,
        action: () => router.push("/ppt"),
      },
      {
        id: "nav-studio",
        group: "快速导航",
        title: "进入演练舞台（男女声真人神经语音考官）",
        subtitle: "支持原版 PDF 课件直投、视线追踪与实时语速监控",
        icon: Radio,
        action: () => router.push("/studio"),
      },
      {
        id: "nav-replay",
        group: "快速导航",
        title: "查看复盘档案与成长对比",
        subtitle: "多轨时间轴异常定位、六维雷达与 Markdown 报告导出",
        icon: LineChart,
        action: () => router.push("/replay"),
      },
      {
        id: "nav-career",
        group: "快速导航",
        title: "打开求职百宝箱（投递看板 / 保研套磁信 / 3D 闪卡）",
        subtitle: "一站式管理校招进度与高频核心题库",
        icon: BriefcaseBusiness,
        action: () => router.push("/career"),
      },
    ];

    const quickActions: CommandItem[] = [
      {
        id: "act-ai",
        group: "快捷动作",
        title: "配置全局 AI 推理大模型（支持系统代理与直连）",
        subtitle: "切换 DeepSeek / 通义千问 / 自定义 OpenAI 兼容接口",
        icon: Cpu,
        action: () => setAiConfigOpen(true),
      },
      {
        id: "act-bg",
        group: "快捷动作",
        title: "切换全局动态背景引擎（丝滑随动流光 / 经典原版）",
        subtitle: "在 WebGL 随路由丝绸着色器与经典暖曜视频之间自由切换",
        icon: Sparkles,
        action: () => {
          cycleBackdropStyle();
          triggerToast("已切换全局背景视觉模式");
        },
      },
    ];

    const resumeItems: CommandItem[] = resumeTemplates.map((r) => ({
      id: `res-${r.id}`,
      group: "Word 简历原件 (50)",
      title: `${r.title}（.docx 原件）`,
      subtitle: `${r.category} · ${r.styleTag} · ${r.fileSize} · 点击直接下载原件`,
      icon: Download,
      action: () => {
        const a = document.createElement("a");
        a.href = r.downloadUrl;
        a.download = r.originalFileName;
        document.body.appendChild(a);
        a.click();
        a.remove();
        triggerToast(`正在下载简历原件：${r.originalFileName}`);
      },
    }));

    const pptItems: CommandItem[] = pptTemplates.map((p) => ({
      id: `ppt-${p.id}`,
      group: "答辩 PPT 原件 (108)",
      title: `${p.title}（.pptx 原件）`,
      subtitle: `${p.category} · ${p.slideCount} 页 · ${p.fileSize} · 点击直接下载`,
      icon: Download,
      action: () => {
        const a = document.createElement("a");
        a.href = p.downloadUrl;
        a.download = p.originalFileName;
        document.body.appendChild(a);
        a.click();
        a.remove();
        triggerToast(`正在下载 PPT 原件：${p.originalFileName}`);
      },
    }));

    return [...navItems, ...quickActions, ...resumeItems, ...pptItems];
  }, [
    router,
    setAiConfigOpen,
    cycleBackdropStyle,
    triggerToast,
    resumeTemplates,
    pptTemplates,
  ]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return [
        ...allItems.filter((i) => i.group === "快速导航" || i.group === "快捷动作"),
        ...allItems.filter((i) => i.group === "Word 简历原件 (50)").slice(0, 4),
        ...allItems.filter((i) => i.group === "答辩 PPT 原件 (108)").slice(0, 4),
      ];
    }
    return allItems
      .filter(
        (i) =>
          i.title.toLowerCase().includes(q) ||
          i.subtitle.toLowerCase().includes(q) ||
          i.group.toLowerCase().includes(q)
      )
      .slice(0, 24);
  }, [allItems, query]);

  const runItem = (item: CommandItem) => {
    setCommandOpen(false);
    item.action();
  };

  return (
    <AnimatePresence>
      {commandOpen && (
        <div className="fixed inset-0 z-[95] flex items-start justify-center pt-[11vh] px-4 no-print">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => setCommandOpen(false)}
            className="fixed inset-0 bg-black/70 backdrop-blur-md"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -8 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 w-full max-w-[660px] overflow-hidden rounded-[26px] bg-[#16131b]/95 border border-white/18 shadow-[0_32px_90px_rgba(0,0,0,0.85)] backdrop-blur-2xl"
          >
            <div className="flex items-center gap-3 border-b border-white/10 px-5 py-4">
              <Search className="w-4 h-4 text-[#e8d5ce] shrink-0" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActiveIndex(0);
                }}
                onKeyDown={(e) => {
                  if (e.key === "ArrowDown") {
                    e.preventDefault();
                    setActiveIndex((i) => Math.min(filtered.length - 1, i + 1));
                  } else if (e.key === "ArrowUp") {
                    e.preventDefault();
                    setActiveIndex((i) => Math.max(0, i - 1));
                  } else if (e.key === "Enter" && filtered[activeIndex]) {
                    e.preventDefault();
                    runItem(filtered[activeIndex]);
                  }
                }}
                placeholder="输入关键词秒搜 50 份简历、108 份毕业/竞选/职规 PPT 或站内功能..."
                className="w-full bg-transparent text-sm text-white placeholder:text-fg-muted outline-none"
              />
              <kbd className="rounded-md bg-white/10 px-2 py-0.5 font-mono text-[10px] text-fg-muted shrink-0">
                ESC
              </kbd>
            </div>

            <div className="max-h-[410px] overflow-y-auto p-2.5 space-y-1">
              {filtered.length === 0 ? (
                <div className="py-12 text-center text-xs text-fg-muted">
                  未找到匹配的模板或指令，试试搜索「毕业答辩」「单页」「职规赛」或「演练」
                </div>
              ) : (
                filtered.map((item, idx) => {
                  const Icon = item.icon;
                  const active = idx === activeIndex;
                  const prevGroup = idx > 0 ? filtered[idx - 1].group : null;
                  return (
                    <React.Fragment key={item.id}>
                      {item.group !== prevGroup && (
                        <div className="px-3 pt-2.5 pb-1 text-[10.5px] font-semibold uppercase tracking-wider text-[#e8d5ce]/75">
                          {item.group}
                        </div>
                      )}
                      <button
                        type="button"
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={() => runItem(item)}
                        className={`w-full flex items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
                          active
                            ? "bg-white text-black"
                            : "text-fg hover:bg-white/[0.06]"
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`grid h-8 w-8 shrink-0 place-items-center rounded-xl ${
                              active
                                ? "bg-black/10 text-black"
                                : "bg-white/[0.06] text-[#e8d5ce]"
                            }`}
                          >
                            <Icon className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-semibold truncate">
                              {item.title}
                            </div>
                            <div
                              className={`text-[11px] truncate ${
                                active ? "text-zinc-700" : "text-fg-muted"
                              }`}
                            >
                              {item.subtitle}
                            </div>
                          </div>
                        </div>
                        <ArrowRight
                          className={`w-3.5 h-3.5 shrink-0 ${
                            active ? "text-black" : "text-fg-muted"
                          }`}
                        />
                      </button>
                    </React.Fragment>
                  );
                })
              )}
            </div>

            <div className="flex items-center justify-between border-t border-white/10 bg-black/30 px-5 py-2.5 text-[11px] text-fg-muted">
              <span>↑↓ 方向键选择 · Enter 立即执行或下载原件</span>
              <span className="font-mono text-[#e8d5ce]">FlowStage Command · 158 原件直连</span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
