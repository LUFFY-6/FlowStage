"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Compass,
  ExternalLink,
  Search,
  ShieldCheck,
  AlertCircle,
  Copy,
  Check,
  Globe,
  Wrench,
  Users,
  Sparkles,
} from "lucide-react";
import {
  TRUSTED_EXTERNAL_RESOURCES,
  RESOURCE_CATEGORY_META,
  TRACK_SEARCH_KEYWORD_GUIDES,
  type ResourceCategory,
} from "@/data/trusted-external-resources";
import {
  useFlowStage,
  WORKFLOW_TRACK_LIST,
  type WorkflowTrack,
} from "@/lib/flowstage-store";
import { cn } from "@/lib/utils";

const CATEGORY_ORDER: ResourceCategory[] = ["official", "tool", "community"];

function CategoryIcon({ category }: { category: ResourceCategory }) {
  if (category === "official") return <ShieldCheck className="w-4 h-4 text-emerald-300" />;
  if (category === "tool") return <Wrench className="w-4 h-4 text-[#e8d5ce]" />;
  return <Users className="w-4 h-4 text-sky-300" />;
}

export function ResourcesHub() {
  const { workflowTrack, triggerToast } = useFlowStage();
  const [selectedTrack, setSelectedTrack] = useState<WorkflowTrack>(workflowTrack);
  const [categoryFilter, setCategoryFilter] = useState<ResourceCategory | "all">("all");
  const [keyword, setKeyword] = useState("");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    setSelectedTrack(workflowTrack);
  }, [workflowTrack]);

  const trackResources = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return TRUSTED_EXTERNAL_RESOURCES.filter((item) => {
      if (item.track !== selectedTrack) return false;
      if (categoryFilter !== "all" && item.category !== categoryFilter) return false;
      if (q) {
        const hay = `${item.name} ${item.purpose} ${item.antiPitfallTip} ${item.tags.join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [selectedTrack, categoryFilter, keyword]);

  const groupedByCategory = useMemo(() => {
    return CATEGORY_ORDER.map((cat) => ({
      category: cat,
      meta: RESOURCE_CATEGORY_META[cat],
      items: trackResources.filter((r) => r.category === cat),
    })).filter((g) => g.items.length > 0);
  }, [trackResources]);

  const searchGuides = TRACK_SEARCH_KEYWORD_GUIDES[selectedTrack] ?? [];
  const activeTrackMeta =
    WORKFLOW_TRACK_LIST.find((t) => t.id === selectedTrack) || WORKFLOW_TRACK_LIST[0];

  const handleCopyKeyword = async (kw: string) => {
    try {
      await navigator.clipboard.writeText(kw);
      setCopiedKey(kw);
      triggerToast(`已复制检索词「${kw}」`);
      setTimeout(() => setCopiedKey(null), 1600);
    } catch {
      triggerToast(`请手动复制：${kw}`);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 pt-6 pb-16 space-y-6">
      {/* Header Glass Hero */}
      <section className="rounded-[24px] bg-gradient-to-br from-white/[0.08] via-[#131b2e]/44 to-[#070b15]/56 border border-white/[0.14] backdrop-blur-2xl backdrop-saturate-150 shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/[0.06] border border-white/12 px-3 py-1 text-[11px] font-medium text-[#e8d5ce]">
              <Compass className="w-3.5 h-3.5" />
              <span>全赛道实测可直连 · 官方入口 + 刷题查分工具 + 高口碑社区</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
              资源导航 · {activeTrackMeta.label}
            </h1>
            <p className="text-xs sm:text-sm text-fg-secondary max-w-2xl leading-relaxed">
              收录各方向经实测可访问的一手官网、查分/DDL 工具与经验社区，并附带抖音/贴吧/知乎/小红书避坑检索词，避免被失效链接和焦虑帖误导。
            </p>
          </div>
          <div className="rounded-2xl bg-black/30 border border-white/10 px-4 py-2.5 text-right shrink-0">
            <div className="text-[11px] text-fg-muted">当前赛道已收录</div>
            <div className="text-xl font-bold font-mono text-white">
              {TRUSTED_EXTERNAL_RESOURCES.filter((r) => r.track === selectedTrack).length}{" "}
              <span className="text-xs font-normal text-[#e8d5ce]">个实测站点</span>
            </div>
          </div>
        </div>

        {/* Track Switcher Pills */}
        <div className="flex flex-wrap items-center gap-2">
          {WORKFLOW_TRACK_LIST.map((t) => {
            const active = selectedTrack === t.id;
            const count = TRUSTED_EXTERNAL_RESOURCES.filter((r) => r.track === t.id).length;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setSelectedTrack(t.id);
                  setCategoryFilter("all");
                }}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-all cursor-pointer border",
                  active
                    ? "bg-white text-black border-white shadow-[0_6px_20px_rgba(255,255,255,0.16)]"
                    : "bg-white/[0.04] text-white/85 border-white/10 hover:bg-white/[0.1] hover:border-white/20"
                )}
              >
                <span>{t.label}</span>
                <span
                  className={cn(
                    "font-mono text-[10px] rounded-full px-1.5 py-0.5",
                    active ? "bg-black/10 text-black/80" : "bg-white/[0.08] text-fg-muted"
                  )}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Search & Category Filter */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-fg-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder={`搜索${activeTrackMeta.shortLabel}网站名称、用途或标签（如：星刻、真题、调剂、认证）...`}
              className="w-full rounded-xl bg-black/35 border border-white/12 pl-10 pr-3.5 py-2 text-xs text-white placeholder:text-fg-muted focus:outline-none focus:border-[#e8d5ce]/45"
            />
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {(["all", ...CATEGORY_ORDER] as const).map((cat) => {
              const active = categoryFilter === cat;
              const label =
                cat === "all" ? "全部分类" : RESOURCE_CATEGORY_META[cat].label;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={cn(
                    "rounded-full px-3 py-1.5 text-[11px] font-medium border transition-colors cursor-pointer",
                    active
                      ? "bg-[#e8d5ce]/18 border-[#e8d5ce]/45 text-[#e8d5ce]"
                      : "bg-white/[0.04] border-white/10 text-fg-secondary hover:text-white"
                  )}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Categorized Resource Cards */}
      {groupedByCategory.length === 0 ? (
        <div className="rounded-[22px] bg-white/[0.04] border border-white/10 p-10 text-center space-y-2">
          <Globe className="w-6 h-6 text-fg-muted mx-auto" />
          <div className="text-sm font-medium text-white">未找到匹配的站点</div>
          <p className="text-xs text-fg-muted">试试清空搜索关键词或切换到「全部分类」查看。</p>
        </div>
      ) : (
        <div className="space-y-6">
          {groupedByCategory.map((group) => (
            <section key={group.category} className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                <div className="flex items-center gap-2">
                  <CategoryIcon category={group.category} />
                  <h2 className="text-sm sm:text-base font-semibold text-white">
                    {group.meta.label}
                  </h2>
                  <span className="rounded-full bg-white/[0.06] border border-white/10 px-2 py-0.5 font-mono text-[10px] text-[#e8d5ce]">
                    {group.items.length}
                  </span>
                </div>
                <span className="text-xs text-fg-muted">{group.meta.description}</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {group.items.map((item) => (
                  <a
                    key={item.id}
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group rounded-[20px] bg-gradient-to-br from-white/[0.075] via-[#131b2e]/40 to-[#070b15]/52 border border-white/[0.12] hover:border-[#e8d5ce]/40 backdrop-blur-2xl p-4 sm:p-5 flex flex-col justify-between gap-3.5 transition-all hover:-translate-y-0.5"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="text-sm font-semibold text-white group-hover:text-[#e8d5ce] transition-colors">
                              {item.name}
                            </h3>
                          </div>
                          <div className="text-[11px] font-mono text-fg-muted truncate">
                            {item.url}
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span
                            className={cn(
                              "rounded-full px-2.5 py-0.5 text-[10px] font-medium border",
                              item.trustLevel === "官方权威"
                                ? "bg-emerald-500/15 border-emerald-400/30 text-emerald-200"
                                : item.trustLevel === "权威榜单/工具"
                                ? "bg-[#e8d5ce]/15 border-[#e8d5ce]/35 text-[#e8d5ce]"
                                : "bg-sky-500/15 border-sky-400/30 text-sky-200"
                            )}
                          >
                            {item.trustLevel}
                          </span>
                          <ExternalLink className="w-4 h-4 text-fg-muted group-hover:text-[#e8d5ce] transition-colors" />
                        </div>
                      </div>

                      <p className="text-xs text-white/88 leading-relaxed">
                        {item.purpose}
                      </p>

                      {item.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {item.tags.map((tag) => (
                            <span
                              key={`${item.id}-${tag}`}
                              className="rounded-md bg-white/[0.05] border border-white/[0.08] px-2 py-0.5 text-[10px] text-fg-secondary"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="rounded-xl bg-black/30 border border-white/[0.07] px-3 py-2 flex items-start gap-2 text-[11px] text-fg-secondary leading-relaxed">
                      <AlertCircle className="w-3.5 h-3.5 text-[#e8d5ce] shrink-0 mt-0.5" />
                      <span>
                        <strong className="text-white/90 font-medium">甄别提示：</strong>
                        {item.antiPitfallTip}
                      </span>
                    </div>
                  </a>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* Social Media & Tieba High-Signal Search Keyword Guides */}
      {searchGuides.length > 0 && (
        <section className="rounded-[22px] bg-gradient-to-br from-white/[0.07] via-[#131b2e]/38 to-[#070b15]/52 border border-white/[0.12] backdrop-blur-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#e8d5ce]" />
              <h2 className="text-sm sm:text-base font-semibold text-white">
                {activeTrackMeta.shortLabel} · 贴吧 / 抖音 / 小红书 / 知乎高频检索词指南
              </h2>
            </div>
            <span className="text-[11px] text-fg-muted">
              点击关键词即可一键复制，去对应平台直搜真经验、少踩信息差坑
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {searchGuides.map((guide) => (
              <div
                key={`${selectedTrack}-${guide.platform}`}
                className="rounded-2xl bg-black/30 border border-white/[0.08] p-3.5 space-y-2.5"
              >
                <div className="text-xs font-semibold text-[#e8d5ce]">
                  {guide.platform}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {guide.keywords.map((kw) => (
                    <button
                      key={kw}
                      type="button"
                      onClick={() => void handleCopyKeyword(kw)}
                      className="inline-flex items-center gap-1 rounded-full bg-white/[0.06] hover:bg-white/[0.14] border border-white/12 px-2.5 py-1 text-[11px] text-white/90 transition-colors cursor-pointer"
                    >
                      <span>{kw}</span>
                      {copiedKey === kw ? (
                        <Check className="w-3 h-3 text-emerald-400" />
                      ) : (
                        <Copy className="w-3 h-3 text-fg-muted" />
                      )}
                    </button>
                  ))}
                </div>
                <p className="text-[11px] text-fg-secondary leading-relaxed">
                  {guide.usageTip}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
