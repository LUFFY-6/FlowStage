"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, ExternalLink, Loader2, Newspaper, RefreshCw } from "lucide-react";
import { SpotlightCard } from "@/components/ui/spotlight-card";
import { Badge } from "@/components/ui/badge";
import { useFlowStage } from "@/lib/flowstage-store";
import {
  isValidNewsTrack,
  type LiveNewsItem,
  type NewsTrackId,
} from "@/lib/live-news-fetcher";

export function TrackNewsWidget() {
  const { workflowTrack } = useFlowStage();
  const track: NewsTrackId = isValidNewsTrack(workflowTrack) ? workflowTrack : "career";

  const [items, setItems] = useState<LiveNewsItem[]>([]);
  const [trackLabel, setTrackLabel] = useState<string>("");
  const [fetchedAt, setFetchedAt] = useState<string>("");
  const [loading, setLoading] = useState(true);

  const load = async (forceRefresh = false) => {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/news?track=${encodeURIComponent(track)}&limit=3&refresh=${forceRefresh ? "1" : "0"}`
      );
      const json = await res.json();
      if (res.ok && Array.isArray(json?.items)) {
        setItems(json.items.slice(0, 3));
        setTrackLabel(json.trackLabel || "");
        setFetchedAt(json.fetchedAt || "");
      }
    } catch {
      // silent degrade on widget
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [track]);

  return (
    <SpotlightCard className="p-5 sm:p-6 space-y-4 border border-white/12">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#e8d5ce]/15 border border-[#e8d5ce]/30 text-[#e8d5ce]">
            <Newspaper className="w-4 h-4" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm sm:text-base font-bold text-white">
                {trackLabel || "本方向最新实时资讯速览"}
              </h3>
              <Badge variant="emerald" className="text-[10px]">
                实时直连
              </Badge>
            </div>
            <p className="text-[11px] text-fg-muted">
              {fetchedAt ? `更新于 ${fetchedAt} · 点击原文精读或进入频道一键生成 AI 晨报与模拟考题` : "正在同步该方向最新权威动态…"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={loading}
            onClick={() => void load(true)}
            className="inline-flex items-center gap-1 rounded-full border border-white/12 bg-white/[0.04] hover:bg-white/[0.1] px-2.5 py-1 text-[11px] text-white/80 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3 h-3 ${loading ? "animate-spin" : ""}`} />
            <span>刷新</span>
          </button>
          <Link
            href={`/news?track=${encodeURIComponent(track)}`}
            className="inline-flex items-center gap-1 rounded-full bg-[#e8d5ce] text-black hover:bg-[#f2e3dd] px-3 py-1 text-[11px] font-semibold transition-colors"
          >
            <span>进入完整资讯频道</span>
            <ArrowRight className="w-3 h-3" />
          </Link>
        </div>
      </div>

      {loading && items.length === 0 ? (
        <div className="py-6 flex items-center justify-center gap-2 text-xs text-fg-muted">
          <Loader2 className="w-4 h-4 animate-spin text-[#e8d5ce]" />
          <span>正在实时拉取最新 3 条动态…</span>
        </div>
      ) : items.length === 0 ? (
        <div className="py-4 text-center text-xs text-fg-muted">
          暂时未能拉取到最新消息，点击右上角刷新或进入完整频道重试。
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {items.map((item) => (
            <a
              key={item.id}
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group rounded-xl border border-white/10 bg-white/[0.03] hover:bg-white/[0.07] hover:border-[#e8d5ce]/40 p-3.5 flex flex-col justify-between gap-2.5 transition-all"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-[10px]">
                  <span className="rounded bg-sky-500/15 border border-sky-400/25 px-1.5 py-0.5 text-sky-200 truncate">
                    {item.sourceName}
                  </span>
                  <span className="font-mono text-fg-muted shrink-0">
                    {item.publishedAt.slice(5, 16)}
                  </span>
                </div>
                <div className="text-xs font-semibold text-white group-hover:text-[#e8d5ce] leading-snug line-clamp-2 transition-colors">
                  {item.title}
                </div>
                <p className="text-[11px] text-fg-muted leading-relaxed line-clamp-2">
                  {item.summary}
                </p>
              </div>
              <div className="flex items-center justify-end gap-1 text-[10.5px] text-sky-300/90">
                <span>阅读原文</span>
                <ExternalLink className="w-2.5 h-2.5" />
              </div>
            </a>
          ))}
        </div>
      )}
    </SpotlightCard>
  );
}
