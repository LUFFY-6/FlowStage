"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Quote,
  Sparkles,
  Wand2,
} from "lucide-react";
import {
  DECK_VISUAL_STYLES,
  PPT_THEMES,
  coerceSlideText,
  sanitizePptSlide,
  type DeckVisualStyle,
  type PptSlideItem,
  type PptThemeId,
} from "@/data/mocks/ppt-mock";
import type { JudgeXrayPin } from "@/lib/algorithms/ppt-defense-companion";
import {
  SlideAdvancedChart,
  SlideQuadrantMatrix,
  SlideVisualGraphic,
} from "@/components/features/ppt/ppt-visual-renderer";
import {
  PPT_ASSET_BY_ID,
  PPT_VISUAL_ASSETS,
  resolveSlideVisual,
} from "@/data/ppt-visual-library";
import { cn } from "@/lib/utils";

interface PptSlideCanvasProps {
  slide: PptSlideItem;
  themeId: PptThemeId;
  visualStyle?: DeckVisualStyle;
  slideIndex?: number;
  totalSlides?: number;
  pageIndex?: number;
  totalPages?: number;
  compact?: boolean;
  usePolished?: boolean;
  deckTitle?: string;
  /** Enable direct click-to-edit right on the 16:9 slide */
  editable?: boolean;
  onPatchSlide?: (updater: (slide: PptSlideItem) => PptSlideItem) => void;
  /** Enable Judge 3-Second X-Ray Audit Overlay */
  xrayMode?: boolean;
  xrayPins?: JudgeXrayPin[];
  onFixXrayPin?: (hint: string) => void;
}

function InlineText({
  value,
  onChange,
  editable,
  multiline = false,
  className,
  placeholder,
}: {
  value: string;
  onChange?: (val: string) => void;
  editable?: boolean;
  multiline?: boolean;
  className?: string;
  placeholder?: string;
}) {
  const safeValue = coerceSlideText(value, "");
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(safeValue);

  if (!editable || !onChange) {
    return <span className={className}>{safeValue}</span>;
  }

  if (editing) {
    const commit = () => {
      setEditing(false);
      if (draft !== safeValue) onChange(draft);
    };
    if (multiline) {
      return (
        <textarea
          autoFocus
          rows={2}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              setDraft(safeValue);
              setEditing(false);
            }
          }}
          className={cn(
            "w-full rounded bg-black/25 px-1.5 py-0.5 outline-none ring-1 ring-amber-300/70 resize-none",
            className
          )}
        />
      );
    }
    return (
      <input
        autoFocus
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") commit();
          if (e.key === "Escape") {
            setDraft(safeValue);
            setEditing(false);
          }
        }}
        placeholder={placeholder}
        className={cn(
          "w-full rounded bg-black/25 px-1.5 py-0.5 outline-none ring-1 ring-amber-300/70",
          className
        )}
      />
    );
  }

  return (
    <span
      role="button"
      tabIndex={0}
      title="点击直接在画布上修改文字"
      onClick={(e) => {
        e.stopPropagation();
        setDraft(safeValue);
        setEditing(true);
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          setDraft(safeValue);
          setEditing(true);
        }
      }}
      className={cn(
        "cursor-text rounded px-0.5 -mx-0.5 transition-colors hover:bg-amber-300/15 hover:outline hover:outline-1 hover:outline-dashed hover:outline-amber-300/60",
        className
      )}
    >
      {safeValue || placeholder || "点击编辑"}
    </span>
  );
}

function deriveTableRows(slide: PptSlideItem) {
  if (slide.tableRows && slide.tableRows.length > 0) return slide.tableRows;
  const bullets = slide.bullets || [];
  return bullets.slice(0, 4).map((b, idx) => {
    const parts = b.split(/→|->|vs|VS|：|:/);
    if (parts.length >= 3) {
      return {
        dimension: parts[0].trim().slice(0, 14),
        before: parts[1].trim(),
        after: parts.slice(2).join(" ").trim(),
      };
    }
    return {
      dimension: `核心维度 0${idx + 1}`,
      before: "传统人工/旧方案效率偏低",
      after: b,
    };
  });
}

function deriveChartData(slide: PptSlideItem) {
  if (slide.chartData && slide.chartData.length > 0) return slide.chartData;
  if (slide.metrics && slide.metrics.length > 0) {
    return slide.metrics.map((m, idx) => {
      const num = parseFloat(m.value.replace(/[^\d.]/g, ""));
      return {
        label: m.label.slice(0, 12),
        value: Number.isFinite(num) && num > 0 ? num : 65 + idx * 10,
        unit: m.value.replace(/[\d.\s]/g, "") || "%",
      };
    });
  }
  return [
    { label: "基线方案", value: 62, unit: "分" },
    { label: "优化阶段", value: 81, unit: "分" },
    { label: "本方案实测", value: 94, unit: "分" },
  ];
}

function deriveTimelineSteps(slide: PptSlideItem) {
  if (slide.timelineSteps && slide.timelineSteps.length > 0) {
    return slide.timelineSteps;
  }
  const bullets = slide.bullets || [];
  return (
    bullets.length > 0
      ? bullets
      : ["阶段一启动", "阶段二攻坚", "阶段三验证", "阶段四上线"]
  )
    .slice(0, 4)
    .map((b, idx) => {
      const [head, ...rest] = b.split(/：|:/);
      return {
        phase: `阶段 0${idx + 1}`,
        title: head.trim().slice(0, 16),
        detail: rest.join("：").trim() || head.trim(),
      };
    });
}

function deriveArchNodes(slide: PptSlideItem) {
  if (slide.archNodes && slide.archNodes.length > 0) return slide.archNodes;
  return ["接入与交互层", "安全与编排层", "核心算法引擎", "持久化与输出层"];
}

export function PptSlideCanvas({
  slide: rawSlide,
  themeId,
  visualStyle = "bento-tech",
  slideIndex: slideIndexProp,
  totalSlides: totalSlidesProp,
  pageIndex,
  totalPages,
  compact = false,
  usePolished = false,
  deckTitle = "FlowStage Deck",
  editable = false,
  onPatchSlide,
  xrayMode = false,
  xrayPins = [],
  onFixXrayPin,
}: PptSlideCanvasProps) {
  const slide = sanitizePptSlide(rawSlide);
  const slideIndex = slideIndexProp ?? pageIndex ?? 0;
  const totalSlides = totalSlidesProp ?? totalPages ?? 1;
  const canEdit = Boolean(editable && onPatchSlide && !compact);
  const [activePinId, setActivePinId] = useState<string | null>(null);

  const theme = PPT_THEMES[themeId] ?? PPT_THEMES["ceramic-minimal"];
  const styleMeta =
    DECK_VISUAL_STYLES[visualStyle] ?? DECK_VISUAL_STYLES["bento-tech"];
  const isLight = Boolean(theme.isLight);
  const bullets =
    usePolished && slide.polishedBullets && slide.polishedBullets.length > 0
      ? slide.polishedBullets
      : slide.bullets;

  const totalChars =
    slide.title.length +
    slide.subtitle.length +
    bullets.reduce((acc, b) => acc + b.length, 0);
  const dense = totalChars > 240;

  // Distinct structural flags per visual grammar
  const isEditorial = visualStyle === "editorial-magazine";
  const isAcademic = visualStyle === "academic-twocol";
  const isKeynote = visualStyle === "apple-keynote";
  const isMcKinsey = visualStyle === "mckinsey-data";
  const isBlueprint = visualStyle === "engineering-blueprint";
  const isSwiss = visualStyle === "swiss-grid";
  const isBauhaus = visualStyle === "bauhaus-cards";
  const isGallery = visualStyle === "gallery-spotlight";
  const isTimelineStyle = visualStyle === "timeline-narrative";

  const pad = compact
    ? isAcademic
      ? "pt-3 px-2.5 pb-2"
      : isEditorial
      ? "p-0"
      : "p-2.5"
    : isAcademic
    ? "pt-12 px-7 pb-5"
    : isEditorial
    ? "p-0"
    : isGallery
    ? "p-8 sm:p-10"
    : isKeynote
    ? "p-7 sm:p-10"
    : "p-6 sm:p-8";

  // Distinct card styling per visual skeleton!
  const cardClass = cn(
    compact ? "rounded-md" : styleMeta.cardRadius,
    isKeynote
      ? isLight
        ? "bg-black/[0.03] border border-black/[0.06]"
        : "bg-white/[0.03] border border-white/[0.06]"
      : isBauhaus
      ? cn(
          theme.cardBg,
          isLight
            ? "border-2 border-zinc-900 shadow-[4px_4px_0_rgba(24,24,27,0.85)]"
            : "border-2 border-white/60 shadow-[4px_4px_0_rgba(255,255,255,0.25)]"
        )
      : isSwiss
      ? cn(
          "bg-transparent border-2",
          isLight ? "border-zinc-900" : "border-white/35"
        )
      : isBlueprint
      ? cn(
          theme.cardBg,
          "border border-dashed",
          isLight ? "border-slate-400" : "border-cyan-300/35"
        )
      : isGallery
      ? cn(
          isLight
            ? "bg-white/75 border border-stone-300/80"
            : "bg-white/[0.04] border border-white/15"
        )
      : theme.cardBg
  );

  const titleSize = compact
    ? "text-[8.5px] leading-tight"
    : slide.layout === "cover"
    ? isKeynote
      ? "text-2xl sm:text-[36px] leading-[1.12]"
      : "text-xl sm:text-[30px] leading-[1.18]"
    : slide.layout === "section-divider"
    ? "text-2xl sm:text-[34px] leading-[1.18]"
    : dense
    ? "text-base sm:text-[20px] leading-snug"
    : "text-lg sm:text-[24px] leading-snug";

  const bodySize = compact
    ? "text-[5.5px] leading-tight"
    : dense
    ? "text-[11px] sm:text-[12px] leading-relaxed"
    : "text-xs sm:text-[13px] leading-relaxed";

  const subtitleSize = compact
    ? "text-[6px] leading-tight"
    : "text-xs sm:text-[13px] leading-relaxed";

  const patternStyle: React.CSSProperties | undefined = isBlueprint
    ? {
        backgroundImage: isLight
          ? "linear-gradient(rgba(30,58,138,0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(30,58,138,0.08) 1px, transparent 1px)"
          : "linear-gradient(rgba(34,211,238,0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(34,211,238,0.08) 1px, transparent 1px)",
        backgroundSize: compact ? "8px 8px" : "24px 24px",
      }
    : styleMeta.pattern === "dots"
    ? {
        backgroundImage: isLight
          ? "radial-gradient(rgba(15,23,42,0.10) 1px, transparent 1px)"
          : "radial-gradient(rgba(255,255,255,0.09) 1px, transparent 1px)",
        backgroundSize: compact ? "8px 8px" : "20px 20px",
      }
    : styleMeta.pattern === "diagonal"
    ? {
        backgroundImage: isLight
          ? "repeating-linear-gradient(135deg, rgba(15,23,42,0.03) 0px, rgba(15,23,42,0.03) 1px, transparent 1px, transparent 14px)"
          : "repeating-linear-gradient(135deg, rgba(255,255,255,0.035) 0px, rgba(255,255,255,0.035) 1px, transparent 1px, transparent 14px)",
      }
    : undefined;

  const patchBullet = (idx: number, val: string) => {
    if (!onPatchSlide) return;
    onPatchSlide((s) => ({
      ...s,
      bullets: s.bullets.map((b, i) => (i === idx ? val : b)),
    }));
  };

  const patchMetric = (idx: number, field: "value" | "label", val: string) => {
    if (!onPatchSlide) return;
    onPatchSlide((s) => ({
      ...s,
      metrics: s.metrics.map((m, i) => (i === idx ? { ...m, [field]: val } : m)),
    }));
  };

  const renderHeader = () => {
    if (isEditorial) return null; // Editorial puts header in left full-bleed column
    return (
      <div
        className={cn(
          "relative z-10 flex items-start justify-between gap-3 shrink-0",
          compact ? "mb-1.5" : "mb-3.5",
          isMcKinsey &&
            !compact &&
            cn("pl-3.5 border-l-4 pb-2 border-b", theme.dividerColor),
          isSwiss &&
            !compact &&
            cn(
              "pb-2.5 border-b-2",
              isLight ? "border-zinc-900" : "border-white/40"
            ),
          isKeynote && !compact && "flex-col items-center text-center"
        )}
        style={
          isMcKinsey && !compact
            ? { borderLeftColor: `#${theme.hex.accent}` }
            : undefined
        }
      >
        <div className={cn("min-w-0", isKeynote ? "max-w-2xl" : "flex-1")}>
          <div
            className={cn(
              "flex items-center gap-2",
              isKeynote && "justify-center"
            )}
          >
            <span
              className={cn(
                "inline-flex items-center font-mono uppercase tracking-widest",
                compact
                  ? "text-[5px] px-1 py-0.5 rounded"
                  : "text-[10px] px-2.5 py-0.5 rounded-full",
                theme.pillBg,
                theme.pillText
              )}
            >
              <InlineText
                value={slide.eyebrow}
                editable={canEdit}
                onChange={(v) => onPatchSlide?.((s) => ({ ...s, eyebrow: v }))}
              />
            </span>
            {!compact && isBlueprint && (
              <span className={cn("font-mono text-[10px]", theme.mutedColor)}>
                [SYS.NODE // 0{slideIndex + 1}]
              </span>
            )}
          </div>
          <h3
            className={cn(
              "font-bold mt-1.5",
              styleMeta.headingTracking,
              titleSize,
              theme.titleColor
            )}
          >
            <InlineText
              value={slide.title}
              editable={canEdit}
              onChange={(v) => onPatchSlide?.((s) => ({ ...s, title: v }))}
            />
          </h3>
          {slide.subtitle && !compact && (
            <p className={cn("mt-1 line-clamp-2", subtitleSize, theme.mutedColor)}>
              <InlineText
                value={slide.subtitle}
                editable={canEdit}
                onChange={(v) => onPatchSlide?.((s) => ({ ...s, subtitle: v }))}
              />
            </p>
          )}
        </div>
        {!compact && !isKeynote && (
          <div className="shrink-0 text-right">
            <div className={cn("font-mono text-xs font-semibold", theme.accentText)}>
              {String(slideIndex + 1).padStart(2, "0")}
              <span className={cn("font-normal", theme.mutedColor)}>
                /{String(totalSlides).padStart(2, "0")}
              </span>
            </div>
            <div className={cn("text-[9px] font-mono mt-0.5", theme.mutedColor)}>
              {styleMeta.badge}
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderBody = () => {
    switch (slide.layout) {
      case "cover": {
        const hasCoverVisual = Boolean(slide.visual && slide.visual.kind !== "none");
        const resolvedCover = hasCoverVisual ? resolveSlideVisual(slide) : null;
        const coverVisualIsBg =
          hasCoverVisual && resolvedCover?.position === "background" && resolvedCover.imageUrl;
        const coverVisualIsSide = hasCoverVisual && !coverVisualIsBg;

        return (
          <div
            className={cn(
              "relative z-10 flex-1 flex flex-col justify-between",
              isKeynote && !coverVisualIsSide && "items-center text-center justify-center gap-5"
            )}
          >
            {coverVisualIsBg && resolvedCover?.imageUrl && (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={resolvedCover.imageUrl}
                  alt=""
                  className="pointer-events-none absolute -inset-10 w-[calc(100%+5rem)] h-[calc(100%+5rem)] object-cover opacity-35 -z-10"
                />
                <div
                  className={cn(
                    "pointer-events-none absolute -inset-10 -z-10",
                    isLight
                      ? "bg-gradient-to-r from-white/92 via-white/75 to-white/45"
                      : "bg-gradient-to-r from-black/80 via-black/55 to-black/30"
                  )}
                />
              </>
            )}

            <div className={cn(coverVisualIsSide ? "grid grid-cols-12 gap-4 items-center flex-1 min-h-0" : "")}>
              <div
                className={cn(
                  coverVisualIsSide
                    ? "col-span-7 flex flex-col justify-center"
                    : isKeynote
                    ? "max-w-3xl"
                    : "max-w-[90%]"
                )}
              >
                <div className={cn("flex items-center gap-2", isKeynote && !coverVisualIsSide && "justify-center")}>
                  <span
                    className={cn(
                      "inline-flex items-center font-mono uppercase tracking-widest",
                      compact
                        ? "text-[5px] px-1 py-0.5 rounded"
                        : "text-[10.5px] px-3 py-1 rounded-full",
                      theme.pillBg,
                      theme.pillText
                    )}
                  >
                    <InlineText
                      value={slide.eyebrow}
                      editable={canEdit}
                      onChange={(v) => onPatchSlide?.((s) => ({ ...s, eyebrow: v }))}
                    />
                  </span>
                  {!compact && (
                    <span className={cn("text-[10px] font-mono", theme.mutedColor)}>
                      {styleMeta.label}
                    </span>
                  )}
                </div>
                <h2
                  className={cn(
                    "font-bold mt-3",
                    styleMeta.headingTracking,
                    titleSize,
                    theme.titleColor
                  )}
                >
                  <InlineText
                    value={slide.title}
                    editable={canEdit}
                    onChange={(v) => onPatchSlide?.((s) => ({ ...s, title: v }))}
                  />
                </h2>
                <p className={cn("mt-2.5", subtitleSize, theme.mutedColor)}>
                  <InlineText
                    value={slide.subtitle}
                    editable={canEdit}
                    onChange={(v) => onPatchSlide?.((s) => ({ ...s, subtitle: v }))}
                  />
                </p>
                {!compact && bullets.length > 0 && !isKeynote && (
                  <div className="mt-4 space-y-1.5">
                    {bullets.slice(0, 3).map((b, i) => (
                      <div
                        key={i}
                        className={cn("flex items-center gap-2", bodySize, theme.bodyColor)}
                      >
                        <span
                          className={cn("h-1.5 w-1.5 rounded-full shrink-0", theme.accentBar)}
                        />
                        <InlineText
                          value={b}
                          editable={canEdit}
                          onChange={(v) => patchBullet(i, v)}
                          className="line-clamp-1"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {coverVisualIsSide && (
                <div className="col-span-5 h-full max-h-[260px] min-h-0">
                  <SlideVisualGraphic slide={slide} theme={theme} compact={compact} />
                </div>
              )}
            </div>

            {slide.metrics.length > 0 && (
              <div
                className={cn(
                  "grid grid-cols-3 gap-2.5 sm:gap-3 mt-3",
                  isKeynote && "w-full max-w-2xl"
                )}
              >
                {slide.metrics.slice(0, 3).map((m, i) => (
                  <div
                    key={i}
                    className={cn(
                      cardClass,
                      compact ? "p-1" : "px-4 py-3",
                      isKeynote && "text-center"
                    )}
                  >
                    <div
                      className={cn(
                        "font-bold tabular-nums",
                        compact ? "text-[7px]" : "text-lg sm:text-2xl",
                        theme.accentText
                      )}
                    >
                      <InlineText
                        value={m.value}
                        editable={canEdit}
                        onChange={(v) => patchMetric(i, "value", v)}
                      />
                    </div>
                    <div
                      className={cn(
                        "mt-0.5 truncate",
                        compact ? "text-[5px]" : "text-[11px]",
                        theme.mutedColor
                      )}
                    >
                      <InlineText
                        value={m.label}
                        editable={canEdit}
                        onChange={(v) => patchMetric(i, "label", v)}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      }

      case "section-divider": {
        const chapterNum =
          slide.metrics[0]?.value || String(slideIndex + 1).padStart(2, "0");
        return (
          <div className="relative z-10 flex-1 flex flex-col justify-center">
            <div className="grid grid-cols-12 items-center gap-4">
              <div className="col-span-3 flex flex-col items-start">
                <div
                  className={cn(
                    "font-black tabular-nums leading-none opacity-25 select-none",
                    compact ? "text-xl" : "text-6xl sm:text-8xl",
                    theme.accentText
                  )}
                >
                  {chapterNum}
                </div>
              </div>
              <div className="col-span-9 space-y-2.5">
                <span
                  className={cn(
                    "inline-flex items-center font-mono uppercase tracking-widest",
                    compact
                      ? "text-[5px] px-1 py-0.5 rounded"
                      : "text-[10.5px] px-3 py-1 rounded-full",
                    theme.pillBg,
                    theme.pillText
                  )}
                >
                  <InlineText
                    value={slide.eyebrow}
                    editable={canEdit}
                    onChange={(v) => onPatchSlide?.((s) => ({ ...s, eyebrow: v }))}
                  />
                </span>
                <h2
                  className={cn(
                    "font-bold",
                    styleMeta.headingTracking,
                    titleSize,
                    theme.titleColor
                  )}
                >
                  <InlineText
                    value={slide.title}
                    editable={canEdit}
                    onChange={(v) => onPatchSlide?.((s) => ({ ...s, title: v }))}
                  />
                </h2>
                <div className={cn("h-1 w-14 rounded-full", theme.accentBar)} />
                {!compact && (
                  <p className={cn("max-w-xl", subtitleSize, theme.mutedColor)}>
                    <InlineText
                      value={slide.subtitle}
                      editable={canEdit}
                      onChange={(v) => onPatchSlide?.((s) => ({ ...s, subtitle: v }))}
                    />
                  </p>
                )}
              </div>
            </div>
          </div>
        );
      }

      case "toc-roadmap":
        return (
          <>
            {renderHeader()}
            <div
              className={cn(
                "relative z-10 flex-1 grid grid-cols-2",
                compact ? "gap-1" : "gap-3"
              )}
            >
              {bullets.slice(0, 4).map((b, i) => (
                <div
                  key={i}
                  className={cn(
                    cardClass,
                    "flex items-start gap-2.5",
                    compact ? "p-1" : "p-4"
                  )}
                >
                  <div
                    className={cn(
                      "shrink-0 grid place-items-center font-mono font-bold",
                      compact
                        ? "h-3 w-3 text-[5px] rounded"
                        : "h-8 w-8 text-xs rounded-xl",
                      theme.accentBar,
                      isLight ? "text-white" : "text-black"
                    )}
                  >
                    0{i + 1}
                  </div>
                  <div className={cn("flex-1", bodySize, theme.bodyColor)}>
                    <InlineText
                      value={b}
                      multiline
                      editable={canEdit}
                      onChange={(v) => patchBullet(i, v)}
                    />
                  </div>
                </div>
              ))}
            </div>
          </>
        );

      case "bento-grid":
        return (
          <>
            {renderHeader()}
            <div
              className={cn(
                "relative z-10 flex-1 grid grid-cols-12",
                compact ? "gap-1" : "gap-3"
              )}
            >
              <div className={cn("col-span-7 flex flex-col", compact ? "gap-1" : "gap-2.5")}>
                {bullets.slice(0, 4).map((b, i) => (
                  <div
                    key={i}
                    className={cn(
                      cardClass,
                      "flex-1 flex items-center gap-2.5",
                      compact ? "p-1" : "px-3.5 py-2.5"
                    )}
                  >
                    <span
                      className={cn(
                        "shrink-0 font-mono font-bold",
                        compact ? "text-[5px]" : "text-xs",
                        theme.accentText
                      )}
                    >
                      0{i + 1}
                    </span>
                    <div className={cn("flex-1", bodySize, theme.bodyColor)}>
                      <InlineText
                        value={b}
                        multiline
                        editable={canEdit}
                        onChange={(v) => patchBullet(i, v)}
                      />
                    </div>
                  </div>
                ))}
              </div>
              <div className={cn("col-span-5 grid grid-cols-2", compact ? "gap-1" : "gap-2.5")}>
                {(slide.metrics.length > 0
                  ? slide.metrics
                  : [
                      { value: "4 维", label: "核心能力" },
                      { value: "100%", label: "闭环落地" },
                    ]
                )
                  .slice(0, 4)
                  .map((m, i) => (
                    <div
                      key={i}
                      className={cn(
                        cardClass,
                        "flex flex-col justify-between",
                        compact ? "p-1" : "p-3.5"
                      )}
                    >
                      <div
                        className={cn(
                          "font-bold tabular-nums",
                          compact ? "text-[7px]" : "text-lg sm:text-xl",
                          theme.accentText
                        )}
                      >
                        <InlineText
                          value={m.value}
                          editable={canEdit}
                          onChange={(v) => patchMetric(i, "value", v)}
                        />
                      </div>
                      <div
                        className={cn(
                          "mt-1",
                          compact ? "text-[5px]" : "text-[11px]",
                          theme.mutedColor
                        )}
                      >
                        <InlineText
                          value={m.label}
                          editable={canEdit}
                          onChange={(v) => patchMetric(i, "label", v)}
                        />
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          </>
        );

      case "timeline": {
        const steps = deriveTimelineSteps(slide).slice(0, 4);
        return (
          <>
            {renderHeader()}
            <div className="relative z-10 flex-1 flex flex-col justify-center">
              <div
                className={cn(
                  "grid",
                  steps.length <= 3 ? "grid-cols-3" : "grid-cols-4",
                  compact ? "gap-1" : "gap-3"
                )}
              >
                {steps.map((step, idx) => (
                  <div key={idx} className="relative flex flex-col">
                    <div className="flex items-center gap-1.5 mb-2">
                      <span
                        className={cn(
                          "inline-flex items-center font-mono font-bold",
                          compact
                            ? "text-[5px] px-1 rounded"
                            : "text-[10.5px] px-2.5 py-0.5 rounded-full",
                          theme.accentBar,
                          isLight ? "text-white" : "text-black"
                        )}
                      >
                        <InlineText
                          value={step.phase}
                          editable={canEdit}
                          onChange={(v) =>
                            onPatchSlide?.((s) => ({
                              ...s,
                              timelineSteps: deriveTimelineSteps(s).map((x, i) =>
                                i === idx ? { ...x, phase: v } : x
                              ),
                            }))
                          }
                        />
                      </span>
                      {idx < steps.length - 1 && !compact && (
                        <div className={cn("h-[1.5px] flex-1 opacity-35", theme.accentBar)} />
                      )}
                    </div>
                    <div
                      className={cn(
                        "flex-1",
                        cardClass,
                        compact ? "p-1" : "p-3.5"
                      )}
                    >
                      <div
                        className={cn(
                          "font-semibold",
                          compact ? "text-[6px]" : "text-xs sm:text-sm",
                          theme.titleColor
                        )}
                      >
                        <InlineText
                          value={step.title}
                          editable={canEdit}
                          onChange={(v) =>
                            onPatchSlide?.((s) => ({
                              ...s,
                              timelineSteps: deriveTimelineSteps(s).map((x, i) =>
                                i === idx ? { ...x, title: v } : x
                              ),
                            }))
                          }
                        />
                      </div>
                      {!compact && (
                        <div className={cn("mt-1.5", bodySize, theme.mutedColor)}>
                          <InlineText
                            value={step.detail}
                            multiline
                            editable={canEdit}
                            onChange={(v) =>
                              onPatchSlide?.((s) => ({
                                ...s,
                                timelineSteps: deriveTimelineSteps(s).map((x, i) =>
                                  i === idx ? { ...x, detail: v } : x
                                ),
                              }))
                            }
                          />
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </>
        );
      }

      case "chart-bar": {
        const chartData = deriveChartData(slide).slice(0, 6);
        const maxVal = Math.max(...chartData.map((d) => d.value), 1);
        return (
          <>
            {renderHeader()}
            <div
              className={cn(
                "relative z-10 flex-1 grid grid-cols-12 items-stretch",
                compact ? "gap-1" : "gap-4"
              )}
            >
              <div
                className={cn(
                  "col-span-7 flex flex-col justify-center",
                  cardClass,
                  compact ? "p-1.5 gap-1" : "p-4 gap-3"
                )}
              >
                {chartData.map((d, i) => {
                  const pct = Math.max(8, Math.round((d.value / maxVal) * 100));
                  const isTop = d.value === maxVal;
                  return (
                    <div key={i} className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={cn(
                            "font-medium truncate",
                            compact ? "text-[5.5px]" : "text-xs",
                            theme.bodyColor
                          )}
                        >
                          <InlineText
                            value={d.label}
                            editable={canEdit}
                            onChange={(v) =>
                              onPatchSlide?.((s) => ({
                                ...s,
                                chartData: deriveChartData(s).map((x, idx) =>
                                  idx === i ? { ...x, label: v } : x
                                ),
                              }))
                            }
                          />
                        </span>
                        <span
                          className={cn(
                            "font-mono font-bold tabular-nums shrink-0",
                            compact ? "text-[5.5px]" : "text-xs",
                            isTop ? theme.accentText : theme.titleColor
                          )}
                        >
                          <InlineText
                            value={`${d.value}${d.unit || ""}`}
                            editable={canEdit}
                            onChange={(v) => {
                              const num = parseFloat(v.replace(/[^\d.]/g, ""));
                              const unit = v.replace(/[\d.\s]/g, "");
                              onPatchSlide?.((s) => ({
                                ...s,
                                chartData: deriveChartData(s).map((x, idx) =>
                                  idx === i
                                    ? {
                                        ...x,
                                        value: Number.isFinite(num) ? num : x.value,
                                        unit: unit || x.unit,
                                      }
                                    : x
                                ),
                              }));
                            }}
                          />
                        </span>
                      </div>
                      <div
                        className={cn(
                          "w-full rounded-full overflow-hidden",
                          compact ? "h-1" : "h-2.5",
                          isLight ? "bg-slate-200/80" : "bg-white/10"
                        )}
                      >
                        <div
                          className={cn(
                            "h-full rounded-full transition-all",
                            theme.accentBar,
                            !isTop && "opacity-70"
                          )}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className={cn("col-span-5 flex flex-col justify-between", compact ? "gap-1" : "gap-2.5")}>
                {bullets.slice(0, 3).map((b, i) => (
                  <div
                    key={i}
                    className={cn(
                      "flex-1 flex items-start gap-2",
                      cardClass,
                      compact ? "p-1" : "p-3.5"
                    )}
                  >
                    <Sparkles className={cn("w-3.5 h-3.5 shrink-0 mt-0.5", theme.accentText)} />
                    <div className={cn("flex-1", bodySize, theme.bodyColor)}>
                      <InlineText
                        value={b}
                        multiline
                        editable={canEdit}
                        onChange={(v) => patchBullet(i, v)}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </>
        );
      }

      case "split-arch": {
        const nodes = deriveArchNodes(slide).slice(0, 4);
        return (
          <>
            {renderHeader()}
            <div
              className={cn(
                "relative z-10 flex-1 grid grid-cols-12 items-stretch",
                compact ? "gap-1" : "gap-4"
              )}
            >
              <div className="col-span-5 flex flex-col justify-between gap-1.5">
                {nodes.map((node, i) => (
                  <div key={i} className="flex flex-col items-center">
                    <div
                      className={cn(
                        "w-full flex items-center justify-between gap-2",
                        cardClass,
                        compact ? "px-1.5 py-0.5" : "px-3.5 py-2.5"
                      )}
                    >
                      <span
                        className={cn(
                          "font-mono font-bold",
                          compact ? "text-[5px]" : "text-[11px]",
                          theme.accentText
                        )}
                      >
                        L{i + 1}
                      </span>
                      <div
                        className={cn(
                          "font-semibold flex-1 truncate",
                          compact ? "text-[5.5px]" : "text-xs sm:text-[13px]",
                          theme.titleColor
                        )}
                      >
                        <InlineText
                          value={node}
                          editable={canEdit}
                          onChange={(v) =>
                            onPatchSlide?.((s) => ({
                              ...s,
                              archNodes: deriveArchNodes(s).map((x, idx) =>
                                idx === i ? v : x
                              ),
                            }))
                          }
                        />
                      </div>
                    </div>
                    {i < nodes.length - 1 && !compact && (
                      <div className={cn("h-2.5 w-[2px] opacity-40", theme.accentBar)} />
                    )}
                  </div>
                ))}
              </div>

              <div className="col-span-7 flex flex-col justify-between gap-2.5">
                <div
                  className={cn(
                    "flex-1 flex flex-col justify-center space-y-2.5",
                    cardClass,
                    compact ? "p-1.5" : "p-4"
                  )}
                >
                  {bullets.slice(0, 4).map((b, i) => (
                    <div key={i} className="flex items-start gap-2">
                      <CheckCircle2
                        className={cn(
                          "shrink-0 mt-0.5",
                          compact ? "w-2 h-2" : "w-4 h-4",
                          theme.accentText
                        )}
                      />
                      <div className={cn("flex-1", bodySize, theme.bodyColor)}>
                        <InlineText
                          value={b}
                          multiline
                          editable={canEdit}
                          onChange={(v) => patchBullet(i, v)}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </>
        );
      }

      case "comparison": {
        const rows = deriveTableRows(slide).slice(0, 4);
        return (
          <>
            {renderHeader()}
            <div
              className={cn(
                "relative z-10 flex-1 overflow-hidden flex flex-col",
                cardClass
              )}
            >
              <div
                className={cn(
                  "grid grid-cols-12 border-b font-semibold",
                  theme.dividerColor,
                  compact ? "px-1.5 py-0.5 text-[5px]" : "px-4 py-2.5 text-xs"
                )}
              >
                <div className={cn("col-span-3", theme.mutedColor)}>评估维度</div>
                <div className={cn("col-span-4", theme.mutedColor)}>传统 / 现有方案</div>
                <div className={cn("col-span-5", theme.accentText)}>本方案核心突破</div>
              </div>
              <div className="flex-1 flex flex-col divide-y divide-white/[0.08]">
                {rows.map((r, i) => (
                  <div
                    key={i}
                    className={cn(
                      "flex-1 grid grid-cols-12 items-center gap-2",
                      compact ? "px-1.5 py-0.5" : "px-4 py-2"
                    )}
                  >
                    <div
                      className={cn(
                        "col-span-3 font-semibold",
                        compact ? "text-[5.5px]" : "text-xs",
                        theme.titleColor
                      )}
                    >
                      <InlineText
                        value={r.dimension}
                        editable={canEdit}
                        onChange={(v) =>
                          onPatchSlide?.((s) => ({
                            ...s,
                            tableRows: deriveTableRows(s).map((x, idx) =>
                              idx === i ? { ...x, dimension: v } : x
                            ),
                          }))
                        }
                      />
                    </div>
                    <div
                      className={cn(
                        "col-span-4",
                        compact ? "text-[5px]" : "text-[11.5px]",
                        theme.mutedColor
                      )}
                    >
                      <InlineText
                        value={r.before}
                        editable={canEdit}
                        onChange={(v) =>
                          onPatchSlide?.((s) => ({
                            ...s,
                            tableRows: deriveTableRows(s).map((x, idx) =>
                              idx === i ? { ...x, before: v } : x
                            ),
                          }))
                        }
                      />
                    </div>
                    <div
                      className={cn(
                        "col-span-5 font-medium",
                        compact ? "text-[5px]" : "text-[12px]",
                        theme.bodyColor
                      )}
                    >
                      <InlineText
                        value={r.after}
                        editable={canEdit}
                        onChange={(v) =>
                          onPatchSlide?.((s) => ({
                            ...s,
                            tableRows: deriveTableRows(s).map((x, idx) =>
                              idx === i ? { ...x, after: v } : x
                            ),
                          }))
                        }
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </>
        );
      }

      case "three-cards": {
        const items = bullets.slice(0, 4);
        const colClass =
          items.length <= 2
            ? "grid-cols-2"
            : items.length === 4
            ? "grid-cols-4"
            : "grid-cols-3";
        return (
          <>
            {renderHeader()}
            <div className={cn("relative z-10 flex-1 grid", colClass, compact ? "gap-1" : "gap-3")}>
              {items.map((b, i) => (
                <div
                  key={i}
                  className={cn(
                    cardClass,
                    "flex flex-col justify-between",
                    compact ? "p-1" : "p-4"
                  )}
                >
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span
                        className={cn(
                          "font-mono font-bold",
                          compact ? "text-[5px]" : "text-xs",
                          theme.accentText
                        )}
                      >
                        0{i + 1}
                      </span>
                      <span className={cn("h-1.5 w-6 rounded-full", theme.accentBar)} />
                    </div>
                    <div className={cn(bodySize, theme.bodyColor)}>
                      <InlineText
                        value={b}
                        multiline
                        editable={canEdit}
                        onChange={(v) => patchBullet(i, v)}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        );
      }

      case "funnel-pyramid": {
        const tiers = bullets.slice(0, 4);
        const widths = ["100%", "86%", "72%", "58%"];
        return (
          <>
            {renderHeader()}
            <div className="relative z-10 flex-1 flex flex-col justify-center gap-2">
              {tiers.map((t, i) => (
                <div key={i} className="flex items-center gap-3">
                  <div
                    className={cn(
                      "shrink-0 flex items-center justify-center font-mono font-bold",
                      compact ? "h-3 text-[5px] rounded" : "h-10 text-xs rounded-xl",
                      theme.accentBar,
                      isLight ? "text-white" : "text-black"
                    )}
                    style={{
                      width: compact ? "22%" : `calc(${widths[i] || "58%"} * 0.34)`,
                      opacity: 1 - i * 0.14,
                    }}
                  >
                    L0{i + 1}
                  </div>
                  <div
                    className={cn(
                      "flex-1",
                      cardClass,
                      compact ? "px-1.5 py-0.5" : "px-4 py-2.5"
                    )}
                  >
                    <div className={cn(bodySize, theme.bodyColor)}>
                      <InlineText
                        value={t}
                        multiline
                        editable={canEdit}
                        onChange={(v) => patchBullet(i, v)}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        );
      }

      case "metrics":
        return (
          <>
            {renderHeader()}
            <div className="relative z-10 flex-1 flex flex-col justify-between gap-3">
              <div
                className={cn(
                  "grid",
                  slide.metrics.length >= 4 ? "grid-cols-4" : "grid-cols-3",
                  compact ? "gap-1" : "gap-3"
                )}
              >
                {slide.metrics.slice(0, 4).map((m, i) => (
                  <div
                    key={i}
                    className={cn(
                      cardClass,
                      "flex flex-col justify-between",
                      compact ? "p-1" : "p-4"
                    )}
                  >
                    <div
                      className={cn(
                        "font-bold tabular-nums",
                        compact ? "text-[7.5px]" : "text-xl sm:text-[26px]",
                        theme.accentText
                      )}
                    >
                      <InlineText
                        value={m.value}
                        editable={canEdit}
                        onChange={(v) => patchMetric(i, "value", v)}
                      />
                    </div>
                    <div
                      className={cn(
                        "mt-1",
                        compact ? "text-[5px]" : "text-xs",
                        theme.mutedColor
                      )}
                    >
                      <InlineText
                        value={m.label}
                        editable={canEdit}
                        onChange={(v) => patchMetric(i, "label", v)}
                      />
                    </div>
                  </div>
                ))}
              </div>
              {!compact && bullets.length > 0 && (
                <div
                  className={cn(
                    cardClass,
                    "px-4 py-3 grid grid-cols-1 sm:grid-cols-2 gap-2"
                  )}
                >
                  {bullets.slice(0, 4).map((b, i) => (
                    <div key={i} className="flex items-start gap-2">
                      <span
                        className={cn("mt-1.5 h-1.5 w-1.5 rounded-full shrink-0", theme.accentBar)}
                      />
                      <div className={cn("flex-1", bodySize, theme.bodyColor)}>
                        <InlineText
                          value={b}
                          multiline
                          editable={canEdit}
                          onChange={(v) => patchBullet(i, v)}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        );

      case "split-visual": {
        const visualOnLeft = slide.visual?.position === "left";
        const textPane = (
          <div className="col-span-6 flex flex-col justify-between min-h-0 gap-2">
            <div className={cn("space-y-2 flex-1 flex flex-col justify-center", compact && "space-y-1")}>
              {bullets.slice(0, 4).map((b, i) => (
                <div
                  key={i}
                  className={cn(
                    cardClass,
                    compact ? "p-1" : "px-3.5 py-2.5",
                    "flex items-start gap-2"
                  )}
                >
                  <span
                    className={cn(
                      "shrink-0 rounded-md font-mono font-bold flex items-center justify-center",
                      theme.accentBar,
                      isLight ? "text-white" : "text-black",
                      compact ? "w-2.5 h-2.5 text-[4px]" : "w-5 h-5 text-[10px] mt-0.5"
                    )}
                  >
                    {i + 1}
                  </span>
                  <div className={cn("flex-1 min-w-0", bodySize, theme.bodyColor)}>
                    <InlineText
                      value={b}
                      multiline
                      editable={canEdit}
                      onChange={(v) => patchBullet(i, v)}
                    />
                  </div>
                </div>
              ))}
            </div>
            {slide.metrics.length > 0 && !compact && (
              <div className="grid grid-cols-2 gap-2 shrink-0">
                {slide.metrics.slice(0, 2).map((m, i) => (
                  <div key={i} className={cn(cardClass, "px-3 py-2 flex items-baseline justify-between gap-2")}>
                    <span className={cn("text-sm sm:text-base font-bold tabular-nums", theme.accentText)}>
                      <InlineText value={m.value} editable={canEdit} onChange={(v) => patchMetric(i, "value", v)} />
                    </span>
                    <span className={cn("text-[10.5px] truncate", theme.mutedColor)}>
                      <InlineText value={m.label} editable={canEdit} onChange={(v) => patchMetric(i, "label", v)} />
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
        const visualPane = (
          <div className="col-span-6 h-full min-h-0">
            <SlideVisualGraphic slide={slide} theme={theme} compact={compact} />
          </div>
        );
        return (
          <>
            {renderHeader()}
            <div className={cn("relative z-10 flex-1 grid grid-cols-12 min-h-0", compact ? "gap-1.5 mt-1" : "gap-4 mt-3")}>
              {visualOnLeft ? (
                <>
                  {visualPane}
                  {textPane}
                </>
              ) : (
                <>
                  {textPane}
                  {visualPane}
                </>
              )}
            </div>
          </>
        );
      }

      case "hero-image": {
        const resolvedHero = resolveSlideVisual(slide);
        return (
          <div className="relative z-10 flex-1 flex flex-col justify-between overflow-hidden rounded-xl">
            {resolvedHero.imageUrl && (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={resolvedHero.imageUrl}
                alt={resolvedHero.caption || slide.title}
                className="pointer-events-none absolute -inset-8 w-[calc(100%+4rem)] h-[calc(100%+4rem)] object-cover -z-10"
              />
            )}
            <div
              className="pointer-events-none absolute -inset-8 -z-10"
              style={{
                background:
                  "linear-gradient(105deg, rgba(6,10,20,0.88) 0%, rgba(6,10,20,0.68) 55%, rgba(6,10,20,0.32) 100%)",
              }}
            />
            <div className={cn("flex-1 flex flex-col justify-center max-w-[78%]", compact ? "p-1" : "p-2")}>
              <span className={cn("inline-flex w-fit items-center rounded-full bg-white/15 border border-white/25 text-amber-200 font-mono uppercase tracking-widest", compact ? "text-[4.5px] px-1 py-0.5" : "text-[10px] px-3 py-1")}>
                <InlineText value={slide.eyebrow} editable={canEdit} onChange={(v) => onPatchSlide?.((s) => ({ ...s, eyebrow: v }))} />
              </span>
              <h2 className={cn("font-bold text-white mt-2.5 drop-shadow", styleMeta.headingTracking, titleSize)}>
                <InlineText value={slide.title} editable={canEdit} onChange={(v) => onPatchSlide?.((s) => ({ ...s, title: v }))} />
              </h2>
              {!compact && slide.subtitle && (
                <p className={cn("mt-2 text-white/80", subtitleSize)}>
                  <InlineText value={slide.subtitle} editable={canEdit} onChange={(v) => onPatchSlide?.((s) => ({ ...s, subtitle: v }))} />
                </p>
              )}
              {!compact && bullets.length > 0 && (
                <div className="mt-4 space-y-1.5">
                  {bullets.slice(0, 3).map((b, i) => (
                    <div key={i} className="flex items-center gap-2 text-xs sm:text-[13px] text-white/90">
                      <span className={cn("h-1.5 w-1.5 rounded-full shrink-0", theme.accentBar)} />
                      <InlineText value={b} editable={canEdit} onChange={(v) => patchBullet(i, v)} />
                    </div>
                  ))}
                </div>
              )}
            </div>
            {slide.metrics.length > 0 && (
              <div className={cn("grid grid-cols-3", compact ? "gap-1" : "gap-3 mt-2")}>
                {slide.metrics.slice(0, 3).map((m, i) => (
                  <div key={i} className={cn("rounded-xl bg-black/55 border border-white/20 backdrop-blur-md", compact ? "p-1" : "px-3.5 py-2.5")}>
                    <div className={cn("font-bold text-amber-200 tabular-nums", compact ? "text-[6.5px]" : "text-lg sm:text-xl")}>
                      <InlineText value={m.value} editable={canEdit} onChange={(v) => patchMetric(i, "value", v)} />
                    </div>
                    <div className={cn("text-white/75 truncate", compact ? "text-[4.5px]" : "text-[11px]")}>
                      <InlineText value={m.label} editable={canEdit} onChange={(v) => patchMetric(i, "label", v)} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      }

      case "mockup-showcase": {
        const resolvedMockup = resolveSlideVisual(slide);
        return (
          <>
            {renderHeader()}
            <div className={cn("relative z-10 flex-1 grid grid-cols-12 min-h-0 items-stretch", compact ? "gap-1.5 mt-1" : "gap-4 mt-3")}>
              {/* Left 7 cols: Sleek Browser / Product Device Frame */}
              <div className="col-span-7 flex flex-col rounded-xl border border-white/20 bg-[#0d111a] overflow-hidden shadow-[0_18px_42px_rgba(0,0,0,0.45)]">
                <div className={cn("flex items-center justify-between border-b border-white/10 bg-white/[0.05] shrink-0", compact ? "px-1.5 py-0.5" : "px-3 py-1.5")}>
                  <div className="flex items-center gap-1">
                    <span className={cn("rounded-full bg-rose-400/85", compact ? "w-1 h-1" : "w-2 h-2")} />
                    <span className={cn("rounded-full bg-amber-300/85", compact ? "w-1 h-1" : "w-2 h-2")} />
                    <span className={cn("rounded-full bg-emerald-400/85", compact ? "w-1 h-1" : "w-2 h-2")} />
                  </div>
                  {!compact && (
                    <span className="text-[10px] font-mono text-white/55 truncate max-w-[70%]">
                      {resolvedMockup.caption || "Live Product Preview"}
                    </span>
                  )}
                </div>
                <div className="relative flex-1 min-h-0 overflow-hidden bg-black/30">
                  {resolvedMockup.kind === "diagram" ? (
                    <SlideVisualGraphic slide={slide} theme={theme} compact={compact} className="rounded-none border-0 shadow-none" />
                  ) : (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={resolvedMockup.imageUrl}
                      alt={resolvedMockup.caption || slide.title}
                      className="w-full h-full object-cover"
                    />
                  )}
                </div>
              </div>
              {/* Right 5 cols: Callout Annotations */}
              <div className={cn("col-span-5 flex flex-col justify-between min-h-0", compact ? "gap-1" : "gap-2.5")}>
                <div className={cn("space-y-2 flex-1 flex flex-col justify-center", compact && "space-y-1")}>
                  {bullets.slice(0, 3).map((b, i) => (
                    <div key={i} className={cn(cardClass, compact ? "p-1" : "p-3")}>
                      <div className={cn("font-mono font-bold", compact ? "text-[4.5px]" : "text-[10px]", theme.accentText)}>
                        FEATURE 0{i + 1}
                      </div>
                      <div className={cn("mt-0.5", bodySize, theme.bodyColor)}>
                        <InlineText value={b} multiline editable={canEdit} onChange={(v) => patchBullet(i, v)} />
                      </div>
                    </div>
                  ))}
                </div>
                {slide.metrics[0] && !compact && (
                  <div className={cn(cardClass, "px-3.5 py-2.5 flex items-center justify-between")}>
                    <span className={cn("text-xs font-medium", theme.mutedColor)}>
                      <InlineText value={slide.metrics[0].label} editable={canEdit} onChange={(v) => patchMetric(0, "label", v)} />
                    </span>
                    <span className={cn("text-base font-bold tabular-nums", theme.accentText)}>
                      <InlineText value={slide.metrics[0].value} editable={canEdit} onChange={(v) => patchMetric(0, "value", v)} />
                    </span>
                  </div>
                )}
              </div>
            </div>
          </>
        );
      }

      case "visual-gallery": {
        const galleryItems =
          slide.visual?.gallery && slide.visual.gallery.length >= 2
            ? slide.visual.gallery.slice(0, 3)
            : [
                {
                  assetId: slide.visual?.assetId || PPT_VISUAL_ASSETS[0].id,
                  imageUrl: slide.visual?.imageUrl,
                  caption: bullets[0] || "核心视图 01",
                  tag: "01",
                },
                {
                  assetId: PPT_VISUAL_ASSETS[2].id,
                  caption: bullets[1] || "实验/对比视图 02",
                  tag: "02",
                },
                {
                  assetId: PPT_VISUAL_ASSETS[5].id,
                  caption: bullets[2] || "落地成效视图 03",
                  tag: "03",
                },
              ];
        return (
          <>
            {renderHeader()}
            <div
              className={cn(
                "relative z-10 flex-1 grid min-h-0",
                galleryItems.length === 2 ? "grid-cols-2" : "grid-cols-3",
                compact ? "gap-1.5 mt-1" : "gap-3.5 mt-3"
              )}
            >
              {galleryItems.map((g, i) => {
                const imgSrc =
                  g.imageUrl ||
                  (g.assetId && PPT_ASSET_BY_ID[g.assetId]?.src) ||
                  PPT_VISUAL_ASSETS[i % PPT_VISUAL_ASSETS.length].src;
                return (
                  <div
                    key={i}
                    className={cn(
                      cardClass,
                      "flex flex-col overflow-hidden min-h-0 p-0"
                    )}
                  >
                    <div className="relative flex-1 min-h-0 overflow-hidden bg-black/25">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={imgSrc} alt={g.caption} className="w-full h-full object-cover" />
                      {!compact && (
                        <span className={cn("absolute top-2 left-2 rounded-md px-2 py-0.5 text-[10px] font-mono font-bold bg-black/65 text-white border border-white/15")}>
                          {g.tag || `0${i + 1}`}
                        </span>
                      )}
                    </div>
                    <div className={cn("shrink-0", compact ? "p-1" : "p-3")}>
                      <div className={cn("line-clamp-2 font-medium", bodySize, theme.bodyColor)}>
                        {g.caption}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        );
      }

      case "quadrant-matrix": {
        const quadrant = slide.quadrant || {
          xAxisLabel: "技术深度与工程落地度",
          yAxisLabel: "场景适配与用户价值",
          quadrantLabels: ["高价值领跑区", "潜力追赶区", "基础覆盖区", "单点效率区"],
          points: [
            { label: "本方案", x: 86, y: 88, highlight: true },
            { label: "传统人工方案", x: 24, y: 34 },
            { label: "通用问答工具", x: 56, y: 48 },
            { label: "单点开源工具", x: 46, y: 66 },
          ],
        };
        return (
          <>
            {renderHeader()}
            <div className={cn("relative z-10 flex-1 grid grid-cols-12 min-h-0 items-stretch", compact ? "gap-1.5 mt-1" : "gap-4 mt-3")}>
              <div className={cn("col-span-7 flex items-center justify-center min-h-0", cardClass, compact ? "p-1" : "p-3")}>
                <SlideQuadrantMatrix quadrant={quadrant} theme={theme} compact={compact} />
              </div>
              <div className={cn("col-span-5 flex flex-col justify-between min-h-0", compact ? "gap-1" : "gap-2.5")}>
                <div className={cn("space-y-2 flex-1 flex flex-col justify-center", compact && "space-y-1")}>
                  {bullets.slice(0, 3).map((b, i) => (
                    <div key={i} className={cn(cardClass, compact ? "p-1" : "p-3")}>
                      <div className={cn("flex items-start gap-2", bodySize, theme.bodyColor)}>
                        <span className={cn("mt-1.5 h-1.5 w-1.5 rounded-full shrink-0", theme.accentBar)} />
                        <InlineText value={b} multiline editable={canEdit} onChange={(v) => patchBullet(i, v)} />
                      </div>
                    </div>
                  ))}
                </div>
                {slide.metrics.length > 0 && !compact && (
                  <div className="grid grid-cols-2 gap-2">
                    {slide.metrics.slice(0, 2).map((m, i) => (
                      <div key={i} className={cn(cardClass, "p-2.5 text-center")}>
                        <div className={cn("text-base font-bold tabular-nums", theme.accentText)}>
                          <InlineText value={m.value} editable={canEdit} onChange={(v) => patchMetric(i, "value", v)} />
                        </div>
                        <div className={cn("text-[10px] truncate", theme.mutedColor)}>
                          <InlineText value={m.label} editable={canEdit} onChange={(v) => patchMetric(i, "label", v)} />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </>
        );
      }

      case "chart-advanced": {
        const chartData = deriveChartData(slide);
        const activeChartType = slide.chartType || "line";
        return (
          <>
            {renderHeader()}
            <div className={cn("relative z-10 flex-1 grid grid-cols-12 min-h-0 items-stretch", compact ? "gap-1.5 mt-1" : "gap-4 mt-3")}>
              <div className={cn("col-span-7 flex flex-col justify-center min-h-0", cardClass, compact ? "p-1" : "p-3")}>
                <SlideAdvancedChart
                  data={chartData}
                  chartType={activeChartType}
                  theme={theme}
                  compact={compact}
                />
              </div>
              <div className={cn("col-span-5 flex flex-col justify-between min-h-0", compact ? "gap-1" : "gap-2.5")}>
                <div className={cn("space-y-2 flex-1 flex flex-col justify-center", compact && "space-y-1")}>
                  {bullets.slice(0, 3).map((b, i) => (
                    <div key={i} className={cn(cardClass, compact ? "p-1" : "p-3")}>
                      <div className={cn("flex items-start gap-2", bodySize, theme.bodyColor)}>
                        <span className={cn("mt-1.5 h-1.5 w-1.5 rounded-full shrink-0", theme.accentBar)} />
                        <InlineText value={b} multiline editable={canEdit} onChange={(v) => patchBullet(i, v)} />
                      </div>
                    </div>
                  ))}
                </div>
                {slide.metrics.length > 0 && !compact && (
                  <div className="grid grid-cols-2 gap-2">
                    {slide.metrics.slice(0, 2).map((m, i) => (
                      <div key={i} className={cn(cardClass, "px-3 py-2")}>
                        <div className={cn("text-base font-bold tabular-nums", theme.accentText)}>
                          <InlineText value={m.value} editable={canEdit} onChange={(v) => patchMetric(i, "value", v)} />
                        </div>
                        <div className={cn("text-[10px] truncate", theme.mutedColor)}>
                          <InlineText value={m.label} editable={canEdit} onChange={(v) => patchMetric(i, "label", v)} />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </>
        );
      }

      case "quote-closing":
      default:
        return (
          <div className="relative z-10 flex-1 flex flex-col items-center justify-center text-center px-4">
            <Quote
              className={cn(
                "opacity-35 mb-2",
                compact ? "w-3 h-3" : "w-9 h-9",
                theme.accentText
              )}
            />
            <h2
              className={cn(
                "font-bold max-w-2xl",
                styleMeta.headingTracking,
                compact ? "text-[8px]" : "text-xl sm:text-[28px] leading-snug",
                theme.titleColor
              )}
            >
              <InlineText
                value={slide.title}
                editable={canEdit}
                onChange={(v) => onPatchSlide?.((s) => ({ ...s, title: v }))}
              />
            </h2>
            {slide.quoteAuthor && !compact && (
              <div className={cn("mt-3 text-xs font-mono", theme.accentText)}>
                —{" "}
                <InlineText
                  value={slide.quoteAuthor}
                  editable={canEdit}
                  onChange={(v) => onPatchSlide?.((s) => ({ ...s, quoteAuthor: v }))}
                />
              </div>
            )}
            {!compact && (
              <p className={cn("mt-2 max-w-xl", subtitleSize, theme.mutedColor)}>
                <InlineText
                  value={slide.subtitle}
                  editable={canEdit}
                  onChange={(v) => onPatchSlide?.((s) => ({ ...s, subtitle: v }))}
                />
              </p>
            )}
          </div>
        );
    }
  };

  return (
    <div
      className={cn(
        "relative w-full aspect-[16/9] overflow-hidden flex flex-col",
        theme.slideBg,
        pad
      )}
      style={{ backgroundColor: `#${theme.hex.bg}` }}
    >
      {/* Subtle Pattern Texture Overlay (kept separate from root so it never overrides theme.slideBg gradient) */}
      {patternStyle && (
        <div
          className="pointer-events-none absolute inset-0"
          style={patternStyle}
        />
      )}

      {/* Ambient Orb Glow */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{ backgroundImage: theme.orbGlow }}
      />

      {/* === 10 UNMISTAKABLE STRUCTURAL SKELETON SIGNATURES === */}

      {/* 1. Academic Institutional Header Band */}
      {isAcademic && (
        <div
          className={cn(
            "pointer-events-none absolute top-0 left-0 right-0 flex items-center justify-between px-4",
            theme.accentBar,
            isLight ? "text-white" : "text-black",
            compact ? "h-2 text-[4px]" : "h-9 text-[11px] font-mono font-semibold"
          )}
        >
          <span className="truncate">{deckTitle}</span>
          {!compact && (
            <span>
              ACADEMIC DEFENSE · {String(slideIndex + 1).padStart(2, "0")}/
              {String(totalSlides).padStart(2, "0")}
            </span>
          )}
        </div>
      )}

      {/* 2. Blueprint 4-Corner Crosshairs */}
      {isBlueprint && !compact && (
        <>
          <div className={cn("pointer-events-none absolute top-2.5 left-3 font-mono text-xs opacity-50", theme.accentText)}>+</div>
          <div className={cn("pointer-events-none absolute top-2.5 right-3 font-mono text-xs opacity-50", theme.accentText)}>+</div>
          <div className={cn("pointer-events-none absolute bottom-2.5 left-3 font-mono text-xs opacity-50", theme.accentText)}>+</div>
          <div className={cn("pointer-events-none absolute bottom-2.5 right-3 font-mono text-xs opacity-50", theme.accentText)}>+</div>
        </>
      )}

      {/* 3. Swiss International Giant Watermark + Outer Thick Grid */}
      {isSwiss && (
        <>
          <div
            className={cn(
              "pointer-events-none absolute inset-2 border-2",
              isLight ? "border-zinc-900/80" : "border-white/35"
            )}
          />
          {!compact && (
            <div
              className={cn(
                "pointer-events-none absolute -bottom-5 right-4 font-black tabular-nums leading-none opacity-[0.07] text-[120px] select-none",
                theme.titleColor
              )}
            >
              {String(slideIndex + 1).padStart(2, "0")}
            </div>
          )}
        </>
      )}

      {/* 4. Bauhaus Geometric Accents (Circle + Diagonal Block) */}
      {isBauhaus && (
        <>
          <div
            className={cn(
              "pointer-events-none absolute -top-10 -right-10 rounded-full opacity-20",
              compact ? "w-10 h-10" : "w-36 h-36",
              theme.accentBar
            )}
          />
          <div
            className={cn(
              "pointer-events-none absolute bottom-3 left-3 rotate-45 opacity-25",
              compact ? "w-2 h-2" : "w-7 h-7",
              theme.accentBar
            )}
          />
        </>
      )}

      {/* 5. Gallery Curatorial Double Inset Frame */}
      {isGallery && !compact && (
        <>
          <div className={cn("pointer-events-none absolute inset-3 border", theme.dividerColor)} />
          <div className={cn("pointer-events-none absolute inset-4.5 border opacity-50", theme.dividerColor)} />
        </>
      )}

      {/* 6. Timeline Narrative Continuous Spine Ribbon */}
      {isTimelineStyle && !compact && (
        <div
          className={cn(
            "pointer-events-none absolute left-0 right-0 top-1/2 h-[2px] opacity-15",
            theme.accentBar
          )}
        />
      )}

      {/* 7. Editorial Magazine Split Full-Bleed Layout Wrapper */}
      {isEditorial ? (
        <div className="relative z-10 flex-1 grid grid-cols-12 h-full">
          {/* Left 4 cols: Full-bleed solid accent color editorial anchor */}
          <div
            className={cn(
              "col-span-4 flex flex-col justify-between",
              theme.accentBar,
              isLight ? "text-white" : "text-black",
              compact ? "p-1.5" : "p-6"
            )}
          >
            <div className={cn("font-mono uppercase tracking-widest opacity-80", compact ? "text-[4.5px]" : "text-[10px]")}>
              {slide.eyebrow}
            </div>
            <div>
              <div className={cn("font-black tabular-nums opacity-30 leading-none", compact ? "text-xs" : "text-5xl")}>
                {String(slideIndex + 1).padStart(2, "0")}
              </div>
              <h3 className={cn("font-bold mt-2 leading-snug", compact ? "text-[7px]" : "text-lg sm:text-[21px]")}>
                <InlineText
                  value={slide.title}
                  editable={canEdit}
                  onChange={(v) => onPatchSlide?.((s) => ({ ...s, title: v }))}
                />
              </h3>
              {!compact && slide.subtitle && (
                <p className="mt-2 text-xs opacity-80 line-clamp-3">
                  <InlineText
                    value={slide.subtitle}
                    editable={canEdit}
                    onChange={(v) => onPatchSlide?.((s) => ({ ...s, subtitle: v }))}
                  />
                </p>
              )}
            </div>
            {!compact && (
              <div className="text-[10px] font-mono opacity-75 truncate">
                EDITORIAL · {deckTitle}
              </div>
            )}
          </div>
          {/* Right 8 cols: Clean editorial stage */}
          <div className={cn("col-span-8 flex flex-col justify-center", compact ? "p-1.5" : "p-6")}>
            {renderBody()}
          </div>
        </div>
      ) : (
        <>
          {renderBody()}
          {!compact && (
            <div
              className={cn(
                "relative z-10 mt-3 pt-2 border-t flex items-center justify-between text-[10px] font-mono shrink-0",
                theme.dividerColor,
                theme.mutedColor
              )}
            >
              <span className="truncate max-w-[65%]">
                {isMcKinsey ? `Source: ${deckTitle} · 量化实测` : deckTitle}
              </span>
              <span>
                {String(slideIndex + 1).padStart(2, "0")} /{" "}
                {String(totalSlides).padStart(2, "0")}
              </span>
            </div>
          )}
        </>
      )}

      {/* === KILLER FEATURE: JUDGE 3-SECOND X-RAY AUDIT OVERLAY === */}
      {xrayMode && !compact && xrayPins.length > 0 && (
        <div className="absolute inset-0 z-30 pointer-events-none bg-black/25 backdrop-blur-[0.5px]">
          <div className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-black/80 border border-amber-300/40 px-3 py-1 text-[11px] font-medium text-amber-200 shadow-lg">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span>评委 3 秒视角 X 光体检 · 点击图钉查看批注</span>
          </div>
          {xrayPins.map((pin) => {
            const isOpen = activePinId === pin.id || pin.severity === "critical";
            const badgeColor =
              pin.severity === "critical"
                ? "bg-rose-500 border-rose-300 text-white"
                : pin.severity === "warning"
                ? "bg-amber-500 border-amber-200 text-black"
                : "bg-emerald-500 border-emerald-200 text-black";
            return (
              <div
                key={pin.id}
                style={{ left: `${pin.xPct}%`, top: `${pin.yPct}%` }}
                className="pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2"
              >
                <button
                  type="button"
                  onClick={() =>
                    setActivePinId((prev) => (prev === pin.id ? null : pin.id))
                  }
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold shadow-[0_6px_20px_rgba(0,0,0,0.45)] cursor-pointer transition-transform hover:scale-105",
                    badgeColor
                  )}
                >
                  {pin.severity === "good" ? (
                    <CheckCircle2 className="w-3 h-3" />
                  ) : (
                    <AlertTriangle className="w-3 h-3" />
                  )}
                  <span>{pin.title}</span>
                </button>
                {isOpen && (
                  <div className="mt-1.5 w-60 rounded-xl bg-[#121116]/95 border border-white/20 p-2.5 text-left text-[11px] text-white shadow-2xl backdrop-blur-xl">
                    <p className="text-white/80 leading-relaxed">{pin.detail}</p>
                    {pin.severity !== "good" && onFixXrayPin && (
                      <button
                        type="button"
                        onClick={() => onFixXrayPin(pin.fixHint)}
                        className="mt-2 inline-flex items-center gap-1 rounded-lg bg-[#e8d5ce] px-2.5 py-1 text-[11px] font-semibold text-black hover:opacity-90 cursor-pointer"
                      >
                        <Wand2 className="w-3 h-3" />
                        <span>AI 一键修复此项</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
