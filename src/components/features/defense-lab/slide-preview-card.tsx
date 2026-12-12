"use client";

import React from "react";
import { AlertTriangle, CheckCircle2, FileText, Sparkles } from "lucide-react";
import type { Claim, PracticeSlide } from "@/lib/practice-case/types";
import { cn } from "@/lib/utils";

interface SlidePreviewCardProps {
  slide: PracticeSlide;
  totalSlides: number;
  highlightedClaim?: Claim | null;
  compact?: boolean;
  isDemoSample?: boolean;
  className?: string;
}

/**
 * Renders the slide in its authentic light presentation palette so original slide content
 * remains crisp and readable against the low-distraction dark workbench shell.
 * In `compact` mode (e.g. 3-column audit / tri-linked replay), stacks the metric badge
 * above/below the title with flexible height so titles never wrap vertically or clip bullets.
 */
export function SlidePreviewCard({
  slide,
  totalSlides,
  highlightedClaim,
  compact = false,
  isDemoSample = false,
  className,
}: SlidePreviewCardProps) {
  const accent = slide.accentColor || "#2563eb";
  const highlightText = highlightedClaim?.originalText || "";

  return (
    <div
      className={cn(
        "relative w-full rounded-2xl overflow-hidden border border-slate-200/80 bg-gradient-to-br from-[#f8fafc] via-[#ffffff] to-[#f1f5f9] text-slate-900 shadow-[0_18px_48px_rgba(0,0,0,0.45)] flex flex-col justify-between gap-3 select-text",
        compact ? "min-h-[260px] p-4" : "aspect-[16/9] p-5 sm:p-8",
        className
      )}
    >
      {/* Top accent bar */}
      <div
        className="absolute inset-x-0 top-0 h-1.5"
        style={{
          background: `linear-gradient(90deg, #1d4ed8, ${accent}, #0f172a)`,
        }}
      />

      {/* Slide header: stacked in compact cards to prevent horizontal title crushing */}
      <div
        className={cn(
          "pt-1",
          compact
            ? "flex flex-col gap-2"
            : "flex items-start justify-between gap-3"
        )}
      >
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-slate-500">
            <span className="inline-flex items-center gap-1 rounded-md bg-slate-900 text-white px-2 py-0.5 font-mono text-[10px]">
              Slide {slide.page} / {totalSlides}
            </span>
            {isDemoSample && (
              <span className="inline-flex items-center gap-1 rounded-md bg-amber-100 text-amber-900 border border-amber-300 px-2 py-0.5 text-[10px] font-semibold">
                示例课件
              </span>
            )}
            {slide.subtitle && (
              <span className="truncate max-w-[260px]">{slide.subtitle}</span>
            )}
          </div>
          <h3
            className={cn(
              "mt-1.5 font-bold tracking-tight text-slate-900 leading-snug break-words",
              compact ? "text-[15px]" : "text-lg sm:text-2xl"
            )}
          >
            {slide.title}
          </h3>
        </div>

        {slide.highlightMetric && (
          <div
            className={cn(
              "rounded-xl border border-amber-300/90 bg-amber-50 px-2.5 py-1.5 shadow-sm",
              compact
                ? "w-full flex flex-wrap items-center justify-between gap-1.5 text-left"
                : "shrink-0 max-w-[44%] text-right"
            )}
          >
            <div className="text-[10px] font-semibold uppercase tracking-wider text-amber-700 flex items-center gap-1">
              <Sparkles className="w-3 h-3 shrink-0" />
              <span>核心指标主张</span>
            </div>
            <div
              className={cn(
                "font-bold text-slate-900",
                compact ? "text-xs" : "text-xs sm:text-sm mt-0.5"
              )}
            >
              {slide.highlightMetric}
            </div>
          </div>
        )}
      </div>

      {/* Slide bullets */}
      <ul
        className={cn(
          "my-auto space-y-2",
          compact ? "text-xs" : "text-xs sm:text-[15px] sm:space-y-2.5"
        )}
      >
        {slide.bullets.map((bullet, idx) => {
          const isHighlighted =
            Boolean(highlightText) &&
            (bullet.includes(highlightText.slice(0, 12)) ||
              highlightText.includes(bullet.slice(0, 12)));
          return (
            <li
              key={`${slide.page}-b-${idx}`}
              className={cn(
                "flex items-start gap-2 rounded-xl px-2.5 py-1.5 transition-all",
                isHighlighted
                  ? "bg-amber-100/90 border border-amber-400 text-slate-950 font-semibold shadow-sm"
                  : "bg-slate-100/75 border border-slate-200/70 text-slate-800"
              )}
            >
              <span
                className={cn(
                  "mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full",
                  isHighlighted ? "bg-amber-600" : "bg-blue-600"
                )}
              />
              <span className="leading-relaxed break-words">{bullet}</span>
            </li>
          );
        })}
      </ul>

      {/* Footer provenance / status strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/80 text-[11px] text-slate-500">
        <span className="inline-flex items-center gap-1.5">
          <FileText className="w-3.5 h-3.5 text-slate-400" />
          <span>原始课件视图 · 保留原件配色</span>
        </span>
        {highlightedClaim && (
          <span
            className={cn(
              "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-semibold text-[11px]",
              highlightedClaim.supportStatus === "supported"
                ? "bg-emerald-100 text-emerald-800"
                : highlightedClaim.supportStatus === "conflict"
                ? "bg-rose-100 text-rose-800"
                : "bg-amber-100 text-amber-900"
            )}
          >
            {highlightedClaim.supportStatus === "supported" ? (
              <CheckCircle2 className="w-3.5 h-3.5" />
            ) : (
              <AlertTriangle className="w-3.5 h-3.5" />
            )}
            <span>
              {highlightedClaim.supportStatus === "supported"
                ? "原文支撑完整"
                : highlightedClaim.supportStatus === "conflict"
                ? "数值存在冲突"
                : highlightedClaim.supportStatus === "uncovered"
                ? "材料未覆盖"
                : "部分支持 · 指标缺基线/条件"}
            </span>
          </span>
        )}
      </div>
    </div>
  );
}
