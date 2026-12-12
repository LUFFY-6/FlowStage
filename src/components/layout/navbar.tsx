"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  ShieldCheck,
  LogOut,
  Sparkles,
  SlidersHorizontal,
  Cpu,
  Search,
  Briefcase,
  GraduationCap,
  Award,
  BookOpenCheck,
  Landmark,
  Globe2,
  ChevronDown,
  Check,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  useFlowStage,
  BACKDROP_STYLE_LABELS,
  WORKFLOW_TRACK_LIST,
  WORKFLOW_TRACK_MAP,
  type WorkflowTrack,
} from "@/lib/flowstage-store";

const TRACK_NAV_MAP: Record<WorkflowTrack, { href: string; label: string }[]> = {
  career: [
    { href: "/workspace", label: "工作台" },
    { href: "/career", label: "岗位雷达" },
    { href: "/defense-lab?scenario=interview", label: "证据面试" },
    { href: "/resume", label: "简历" },
    { href: "/studio", label: "演练" },
    { href: "/replay", label: "复盘" },
    { href: "/news", label: "实时资讯" },
  ],
  defense: [
    { href: "/defense-lab?scenario=defense", label: "答辩演练" },
    { href: "/ppt", label: "PPT 工坊" },
    { href: "/studio", label: "舞台" },
    { href: "/replay", label: "复盘" },
    { href: "/news", label: "实时资讯" },
    { href: "/workspace", label: "工作台" },
  ],
  baoyan: [
    { href: "/workspace", label: "工作台" },
    { href: "/baoyan", label: "保研定位" },
    { href: "/resume", label: "简历" },
    { href: "/ppt", label: "PPT" },
    { href: "/studio", label: "演练" },
    { href: "/replay", label: "复盘" },
    { href: "/news", label: "实时资讯" },
    { href: "/resources", label: "资源导航" },
  ],
  kaoyan: [
    { href: "/workspace", label: "工作台" },
    { href: "/kaoyan", label: "考研择校" },
    { href: "/resume", label: "简历" },
    { href: "/studio", label: "演练" },
    { href: "/replay", label: "复盘" },
    { href: "/news", label: "实时资讯" },
    { href: "/resources", label: "资源导航" },
  ],
  kaogong: [
    { href: "/workspace", label: "工作台" },
    { href: "/kaogong", label: "公考选岗" },
    { href: "/news", label: "实时资讯" },
    { href: "/studio", label: "演练" },
    { href: "/replay", label: "复盘" },
    { href: "/resources", label: "资源导航" },
  ],
  abroad: [
    { href: "/workspace", label: "工作台" },
    { href: "/abroad", label: "留学指南" },
    { href: "/resume", label: "简历" },
    { href: "/studio", label: "演练" },
    { href: "/replay", label: "复盘" },
    { href: "/news", label: "实时资讯" },
    { href: "/resources", label: "资源导航" },
  ],
};

function getTrackIcon(track: WorkflowTrack) {
  switch (track) {
    case "career":
      return Briefcase;
    case "defense":
      return GraduationCap;
    case "baoyan":
      return Award;
    case "kaoyan":
      return BookOpenCheck;
    case "kaogong":
      return Landmark;
    case "abroad":
      return Globe2;
  }
}

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const {
    workflowTrack,
    setWorkflowTrack,
    backdropStyle,
    cycleBackdropStyle,
    user,
    aiConfig,
    serverAiReady,
    hasAiAccess,
    setAiConfigOpen,
    setCommandOpen,
    setCopilotOpen,
    logout,
    setPrivacyDrawerOpen,
    triggerToast,
  } = useFlowStage();
  const [menuOpen, setMenuOpen] = useState(false);
  const [trackMenuOpen, setTrackMenuOpen] = useState(false);

  const navItems = TRACK_NAV_MAP[workflowTrack] ?? TRACK_NAV_MAP.career;
  const activeTrackMeta = WORKFLOW_TRACK_MAP[workflowTrack] ?? WORKFLOW_TRACK_MAP.career;
  const ActiveTrackIcon = getTrackIcon(workflowTrack);

  if (pathname === "/" || pathname === "/login") {
    return null;
  }

  const handleSwitchTrack = (next: WorkflowTrack) => {
    setTrackMenuOpen(false);
    const meta = WORKFLOW_TRACK_MAP[next];
    if (next === workflowTrack) return;
    setWorkflowTrack(next);
    triggerToast(`已切换至「${meta.label}」目标赛道`);
    const nextNavHrefs = new Set((TRACK_NAV_MAP[next] ?? []).map((n) => n.href));
    if (pathname !== "/workspace" && !nextNavHrefs.has(pathname)) {
      router.push(meta.primaryHref);
    }
  };

  const hasApiKey = hasAiAccess;

  return (
    <header className="sticky top-0 z-40 w-full py-3 px-4 sm:px-6 no-print">
      <div className="mx-auto flex max-w-[1820px] flex-wrap items-center justify-between gap-2 lg:flex-nowrap lg:gap-3">
        {/* Left: Brand Mark (Homepage-matched silver-glass badge) + Sleek 6-Track Dropdown Switcher */}
        <div className="relative flex items-center gap-2 shrink-0 sm:gap-2.5">
          <Link
            href="/"
            title="返回星核首页"
            aria-label="返回星核首页"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white/[0.08] hover:bg-white/[0.14] border border-white/[0.18] sm:h-10 sm:w-10 shadow-[0_4px_18px_rgba(0,0,0,0.35)] backdrop-blur-xl transition-all hover:border-[#e6cf98]/45"
          >
            <svg width="20" height="20" viewBox="0 0 64 64" fill="none">
              <path
                d="M16 19L32 46L48 19"
                stroke="#ecece9"
                strokeWidth="5.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx="32" cy="23" r="5" fill="#e6cf98" />
            </svg>
          </Link>

          <button
            type="button"
            onClick={() => setTrackMenuOpen((o) => !o)}
            aria-expanded={trackMenuOpen}
            className="inline-flex h-10 items-center gap-2 rounded-full bg-[#10141f]/78 hover:bg-[#171c2b]/90 border border-white/[0.12] hover:border-[#e6cf98]/35 px-3 text-xs font-medium text-[#ecece9] backdrop-blur-xl sm:px-3.5 transition-all cursor-pointer shadow-[0_6px_20px_rgba(0,0,0,0.32)]"
          >
            <ActiveTrackIcon className="hidden h-3.5 w-3.5 text-[#e6cf98] min-[360px]:block" />
            <span className="font-semibold">{activeTrackMeta.shortLabel}</span>
            <span className="hidden xl:inline text-[11px] text-[#a5a6a1]">赛道</span>
            <ChevronDown
              className={cn(
                "w-3.5 h-3.5 text-[#a5a6a1] transition-transform",
                trackMenuOpen && "rotate-180"
              )}
            />
          </button>

          {trackMenuOpen && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setTrackMenuOpen(false)}
              />
              <div className="absolute left-0 top-12 z-50 w-[calc(100vw_-_2rem)] max-w-[360px] sm:w-[440px] sm:max-w-none rounded-3xl bg-gradient-to-br from-white/[0.1] via-[#131b2e]/65 to-[#070b15]/78 border border-white/[0.16] p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_28px_72px_rgba(0,0,0,0.75)] backdrop-blur-2xl backdrop-saturate-150">
                <div className="px-2 pb-2 mb-2 border-b border-white/10 flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#ecece9]">
                    切换备战赛道
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {WORKFLOW_TRACK_LIST.map((item) => {
                    const Icon = getTrackIcon(item.id);
                    const active = workflowTrack === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleSwitchTrack(item.id)}
                        className={cn(
                          "group flex flex-col items-start rounded-2xl border p-3 text-left transition-all cursor-pointer",
                          active
                            ? "border-[#e6cf98]/50 bg-[#e6cf98]/12"
                            : "border-white/[0.09] bg-white/[0.025] hover:border-white/22 hover:bg-white/[0.06]"
                        )}
                      >
                        <div className="flex w-full items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span
                              className={cn(
                                "grid h-7 w-7 place-items-center rounded-xl border",
                                active
                                  ? "bg-[#e6cf98] text-[#141516] border-[#e6cf98]"
                                  : "bg-white/[0.06] text-[#e6cf98] border-white/10"
                              )}
                            >
                              <Icon className="w-3.5 h-3.5" />
                            </span>
                            <span className="text-xs font-semibold text-[#ecece9]">
                              {item.label}
                            </span>
                          </div>
                          {active && <Check className="w-3.5 h-3.5 text-[#e6cf98]" />}
                        </div>
                        <span className="mt-1.5 text-[10.5px] text-[#a5a6a1] line-clamp-1">
                          {item.tagline}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Center: VisionOS Refractive Frosted-Glass Capsule Navigation */}
        <nav
          aria-label="主导航"
          className="order-last flex h-10 w-full min-w-0 items-center gap-1 overflow-x-auto rounded-full bg-white/[0.06] border border-white/[0.14] p-1 shadow-[0_12px_36px_rgba(0,0,0,0.42),inset_0_1px_0_rgba(255,255,255,0.16)] backdrop-blur-2xl backdrop-saturate-150 no-scrollbar lg:order-none lg:h-11 lg:w-auto"
        >
          {navItems.map((item) => {
            const baseHref = item.href.split("?")[0];
            const isActive =
              pathname === baseHref ||
              (baseHref !== "/" && pathname.startsWith(`${baseHref}/`));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "relative inline-flex h-full flex-1 items-center justify-center gap-1.5 rounded-full px-2.5 text-xs font-medium sm:px-4 sm:text-[13px] tracking-[-0.01em] transition-colors whitespace-nowrap",
                  isActive
                    ? "text-[#ecece9] font-semibold"
                    : "text-[#a5a6a1] hover:text-[#ecece9]"
                )}
              >
                {isActive && (
                  <motion.span
                    layoutId="navbar-spring-pill"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-gradient-to-b from-white/[0.15] to-white/[0.05] shadow-[inset_0_0_0_1px_rgba(236,236,232,0.24),0_0_20px_rgba(230,207,152,0.12)]"
                  />
                )}
                {isActive && (
                  <span className="relative z-10 h-1.5 w-1.5 rounded-full bg-[#e6cf98] shadow-[0_0_8px_#e6cf98]" />
                )}
                <span className="relative z-10">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Right: Unified Deep-Space Glass Controls */}
        <div className="flex items-center gap-2 shrink-0">
          {user?.role === "reviewer" && (
            <Link
              href="/judge"
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-emerald-500/[0.14] hover:bg-emerald-500/[0.22] border border-emerald-400/35 px-3 text-xs font-medium text-emerald-200 sm:px-3.5 backdrop-blur-xl transition-all"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>评审工作台</span>
            </Link>
          )}

          <button
            type="button"
            onClick={() => setCopilotOpen(true)}
            title="呼出 AI 领航官 (Ctrl+J)"
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#e6cf98]/[0.11] hover:bg-[#e6cf98]/[0.18] border border-[#e6cf98]/32 px-3 text-xs font-medium text-[#f2e4bd] sm:px-3.5 backdrop-blur-xl transition-all cursor-pointer shadow-[0_4px_18px_rgba(0,0,0,0.28)]"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#e6cf98]" />
            <span>AI 领航</span>
          </button>

          <div className="relative flex items-center gap-2">
            {user ? (
              <button
                type="button"
                onClick={() => setMenuOpen((v) => !v)}
                aria-label="账号与快捷设置菜单"
                aria-expanded={menuOpen}
                title={`${user.name} · ${
                  aiConfig.apiKey.trim()
                    ? aiConfig.model
                    : serverAiReady
                    ? "评委专线已就绪"
                    : "本地引擎"
                }`}
                className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#10141f]/82 border border-white/[0.14] pl-1.5 pr-2.5 text-xs font-medium text-[#ecece9] transition-all hover:bg-[#171c2b]/95 hover:border-[#e6cf98]/35 cursor-pointer backdrop-blur-xl"
              >
                <span className="relative grid h-7 w-7 place-items-center rounded-full bg-gradient-to-br from-[#f4f4f1] to-[#c6c7c2] text-xs font-bold text-[#141516]">
                  {user.name.slice(0, 1).toUpperCase()}
                  <span
                    className={cn(
                      "absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full ring-2 ring-[#10141f]",
                      hasApiKey ? "bg-emerald-400" : "bg-[#e6cf98]"
                    )}
                  />
                </span>
                <ChevronDown
                  className={cn(
                    "w-3.5 h-3.5 text-[#a5a6a1] transition-transform",
                    menuOpen && "rotate-180"
                  )}
                />
              </button>
            ) : (
              <>
                <Link
                  href={`/login?redirect=${encodeURIComponent(pathname || "/workspace")}`}
                  aria-label="登录 / 注册"
                  className="inline-flex h-10 items-center justify-center rounded-full bg-[#24222a]/90 border border-white/20 px-3 text-xs font-medium text-[#e2dfe5] transition-all sm:px-4 hover:bg-[#302d37] hover:text-white cursor-pointer"
                >
                  <span className="sm:hidden">登录</span>
                  <span className="hidden sm:inline">登录 / 注册</span>
                </Link>
                <button
                  type="button"
                  onClick={() => setMenuOpen((v) => !v)}
                  aria-label="快捷设置菜单"
                  aria-expanded={menuOpen}
                  title="AI 引擎、全局搜索与显示设置"
                  className="relative inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#10141f]/82 border border-white/[0.14] text-[#d6d7d2] transition-all hover:bg-[#171c2b]/95 hover:border-[#e6cf98]/35 hover:text-white cursor-pointer backdrop-blur-xl"
                >
                  <SlidersHorizontal className="w-4 h-4 text-[#e6cf98]" />
                  <span
                    className={cn(
                      "absolute top-2 right-2 h-2 w-2 rounded-full",
                      hasApiKey ? "bg-emerald-400" : "bg-[#e6cf98]"
                    )}
                  />
                </button>
              </>
            )}

            {menuOpen && (
              <>
                <div
                  className="fixed inset-0 z-30"
                  onClick={() => setMenuOpen(false)}
                />
                <div className="absolute right-0 top-12 z-40 w-64 rounded-3xl bg-gradient-to-br from-white/[0.1] via-[#131b2e]/70 to-[#070b15]/82 backdrop-blur-2xl backdrop-saturate-150 border border-white/[0.16] p-2 text-xs text-[#d6d7d2] shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_24px_60px_rgba(0,0,0,0.72)]">
                  {user && (
                    <div className="px-3 py-2.5 border-b border-white/10">
                      <div className="font-semibold text-white truncate">
                        {user.name}
                      </div>
                      <div className="mt-0.5 font-mono text-[11px] text-[#8e8e8e] truncate">
                        {user.identifier}
                      </div>
                    </div>
                  )}

                  <div className="py-1 space-y-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        setAiConfigOpen(true);
                        setMenuOpen(false);
                      }}
                      className="flex w-full items-center justify-between gap-2 rounded-2xl px-3 py-2 hover:bg-white/[0.08] hover:text-white cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-2 shrink-0">
                        <Cpu className="w-3.5 h-3.5 text-[#e8d5ce]" strokeWidth={1.75} />
                        <span>AI 引擎与界面字号</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5 min-w-0 text-[11px] text-[#a5a6a1]">
                        <span
                          className={cn(
                            "h-1.5 w-1.5 shrink-0 rounded-full",
                            hasApiKey ? "bg-emerald-400" : "bg-[#e6cf98]"
                          )}
                        />
                        <span className="truncate max-w-[84px]">
                          {aiConfig.apiKey.trim()
                            ? aiConfig.model
                            : serverAiReady
                            ? "云端就绪"
                            : "本地引擎"}
                        </span>
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setCommandOpen(true);
                        setMenuOpen(false);
                      }}
                      className="flex w-full items-center justify-between rounded-2xl px-3 py-2 hover:bg-white/[0.08] hover:text-white cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-2">
                        <Search className="w-3.5 h-3.5 text-[#e8d5ce]" />
                        <span>全局快捷搜索</span>
                      </span>
                      <span className="font-mono text-[10px] text-[#8e8e8e]">
                        Ctrl+K
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        cycleBackdropStyle();
                        setMenuOpen(false);
                      }}
                      className="flex w-full items-center justify-between rounded-2xl px-3 py-2 hover:bg-white/[0.08] hover:text-white cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-2">
                        <Sparkles className="w-3.5 h-3.5" strokeWidth={1.75} />
                        <span>背景模式</span>
                      </span>
                      <span className="text-[11px] text-[#e8d5ce]">
                        {BACKDROP_STYLE_LABELS[backdropStyle]}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setPrivacyDrawerOpen(true);
                        setMenuOpen(false);
                      }}
                      className="flex w-full items-center gap-2 rounded-2xl px-3 py-2 hover:bg-white/[0.08] hover:text-white cursor-pointer"
                    >
                      <ShieldCheck className="w-3.5 h-3.5" strokeWidth={1.75} />
                      <span>端侧隐私沙箱</span>
                    </button>
                  </div>

                  {user && (
                    <div className="pt-1 border-t border-white/10">
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          logout();
                          router.push("/");
                        }}
                        className="flex w-full items-center gap-2 rounded-2xl px-3 py-2 text-rose-300 hover:bg-rose-500/15 cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5" strokeWidth={1.75} />
                        <span>退出登录</span>
                      </button>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
