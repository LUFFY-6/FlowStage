"use client";

import React, { useState } from "react";
import { ExternalLink, ShieldCheck, Compass, AlertCircle } from "lucide-react";
import {
  TRUSTED_EXTERNAL_RESOURCES,
  getTrustedResourcesForTrack,
  type ResourceTrustLevel,
} from "@/data/trusted-external-resources";
import {
  WORKFLOW_TRACK_LIST,
  WORKFLOW_TRACK_MAP,
  type WorkflowTrack,
} from "@/lib/flowstage-store";

interface TrustedResourcesSectionProps {
  track: WorkflowTrack;
  allowTrackFilter?: boolean;
  compact?: boolean;
}

const TRUST_BADGE_STYLE: Record<ResourceTrustLevel, string> = {
  官方权威: "border-emerald-400/35 bg-emerald-500/15 text-emerald-200",
  "权威榜单/工具": "border-sky-400/35 bg-sky-500/15 text-sky-200",
  高口碑社区: "border-amber-400/35 bg-amber-500/15 text-amber-200",
};

export function TrustedResourcesSection({
  track,
  allowTrackFilter = false,
  compact = false,
}: TrustedResourcesSectionProps) {
  const [selectedTrack, setSelectedTrack] = useState<WorkflowTrack>(track);
  const effectiveTrack = allowTrackFilter ? selectedTrack : track;
  const items = getTrustedResourcesForTrack(effectiveTrack);
  const trackMeta = WORKFLOW_TRACK_MAP[effectiveTrack];

  return (
    <section className="space-y-3.5 rounded-[22px] border border-white/[0.14] bg-gradient-to-br from-white/[0.08] via-[#131b2e]/42 to-[#070b15]/52 backdrop-blur-2xl backdrop-saturate-150 shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_18px_48px_rgba(0,0,0,0.42)] p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Compass className="h-4 w-4 text-[#e8d5ce]" />
            <h3 className="text-sm font-semibold text-white">
              {allowTrackFilter
                ? "可信外部信源与信息降噪导航"
                : `${trackMeta.shortLabel} · 权威外部信源与信息降噪导航`}
            </h3>
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-2 py-0.5 text-[10.5px] text-emerald-200">
              <ShieldCheck className="h-3 w-3" />
              <span>官方与社区分级标注</span>
            </span>
          </div>
          <p className="text-xs text-fg-muted">
            互联网备考信息鱼龙混杂、营销号真假难辨；FlowStage 专注站内「定位 + 材料 + 演练 + 复盘」闭环，同时为你直连经过分级甄别的一手权威信源，帮你用最短路径消除信息差。
          </p>
        </div>

        {allowTrackFilter && (
          <div className="flex flex-wrap items-center gap-1">
            {WORKFLOW_TRACK_LIST.map((t) => {
              const active = selectedTrack === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSelectedTrack(t.id)}
                  className={`cursor-pointer rounded-full border px-2.5 py-1 text-[11px] transition-colors ${
                    active
                      ? "border-[#e8d5ce] bg-[#e8d5ce] font-semibold text-black"
                      : "border-white/10 bg-white/[0.04] text-fg-secondary hover:text-white"
                  }`}
                >
                  {t.shortLabel}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div
        className={`grid gap-3 ${
          compact
            ? "grid-cols-1 md:grid-cols-2 lg:grid-cols-3"
            : "grid-cols-1 md:grid-cols-2"
        }`}
      >
        {(compact ? items.slice(0, 3) : items).map((res) => (
          <a
            key={res.id}
            href={res.url}
            target="_blank"
            rel="noreferrer"
            className="group flex flex-col justify-between gap-2 rounded-xl border border-white/10 bg-black/30 p-3.5 transition-all hover:border-[#e8d5ce]/40 hover:bg-white/[0.04]"
          >
            <div className="space-y-1.5">
              <div className="flex items-start justify-between gap-2">
                <span className="text-xs font-semibold text-white group-hover:text-[#e8d5ce] transition-colors">
                  {res.name}
                </span>
                <div className="flex shrink-0 items-center gap-1.5">
                  <span
                    className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${TRUST_BADGE_STYLE[res.trustLevel]}`}
                  >
                    {res.trustLevel}
                  </span>
                  <ExternalLink className="h-3.5 w-3.5 text-fg-muted group-hover:text-[#e8d5ce]" />
                </div>
              </div>
              <p className="text-[11.5px] leading-relaxed text-fg-secondary">
                {res.purpose}
              </p>
            </div>
            <div className="flex items-start gap-1.5 rounded-lg bg-white/[0.03] px-2.5 py-1.5 text-[10.5px] leading-relaxed text-amber-200/85">
              <AlertCircle className="mt-0.5 h-3 w-3 shrink-0" />
              <span>甄别提示：{res.antiPitfallTip}</span>
            </div>
          </a>
        ))}
      </div>

      {allowTrackFilter && (
        <div className="text-[11px] text-fg-muted">
          当前共收录 {TRUSTED_EXTERNAL_RESOURCES.length} 条六赛道权威外部信源 · 建议先用一手官方数据核对硬条件，再回到 FlowStage 完成简历、PPT 与演练压测。
        </div>
      )}
    </section>
  );
}
