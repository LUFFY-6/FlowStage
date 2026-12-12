"use client";

import React from "react";
import type {
  PptSlideItem,
  PptThemeStyle,
  SlideChartDatum,
  SlideChartType,
  SlideDiagramType,
  SlideQuadrantConfig,
} from "@/data/mocks/ppt-mock";
import { resolveSlideVisual } from "@/data/ppt-visual-library";
import { cn } from "@/lib/utils";

interface DiagramProps {
  diagramType: SlideDiagramType;
  theme: PptThemeStyle;
  labels?: string[];
  compact?: boolean;
}

/**
 * Theme-adaptive crisp SVG conceptual infographics (always sharp at any zoom or print DPI).
 */
export function SlideVectorDiagram({
  diagramType,
  theme,
  labels = [],
  compact = false,
}: DiagramProps) {
  const accent = `#${theme.hex.accent}`;
  const surface = `#${theme.hex.surface}`;
  const titleColor = `#${theme.hex.title}`;
  const muted = `#${theme.hex.muted}`;
  const border = `#${theme.hex.border}`;
  const isLight = Boolean(theme.isLight);
  const softFill = isLight ? `${accent}18` : `${accent}26`;

  const n = (idx: number, fallback: string) =>
    (labels[idx] || fallback).slice(0, compact ? 8 : 12);

  switch (diagramType) {
    case "flywheel-loop": {
      const nodes = [
        { x: 200, y: 52, text: n(0, "数据采集") },
        { x: 332, y: 150, text: n(1, "AI 诊断") },
        { x: 200, y: 248, text: n(2, "实战演练") },
        { x: 68, y: 150, text: n(3, "量化复盘") },
      ];
      return (
        <svg viewBox="0 0 400 300" className="w-full h-full">
          <defs>
            <linearGradient id="fw-ring" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={accent} stopOpacity="0.9" />
              <stop offset="100%" stopColor={accent} stopOpacity="0.2" />
            </linearGradient>
          </defs>
          <circle
            cx="200"
            cy="150"
            r="96"
            fill="none"
            stroke="url(#fw-ring)"
            strokeWidth="12"
            strokeDasharray="115 24"
          />
          <circle
            cx="200"
            cy="150"
            r="52"
            fill={softFill}
            stroke={accent}
            strokeOpacity="0.55"
            strokeWidth="1.5"
          />
          <text
            x="200"
            y="146"
            textAnchor="middle"
            fill={titleColor}
            fontSize="13"
            fontWeight="700"
          >
            闭环飞轮
          </text>
          <text
            x="200"
            y="165"
            textAnchor="middle"
            fill={muted}
            fontSize="9.5"
          >
            CLOSED LOOP
          </text>
          {nodes.map((nd, i) => (
            <g key={i}>
              <rect
                x={nd.x - 54}
                y={nd.y - 20}
                width="108"
                height="40"
                rx="12"
                fill={surface}
                stroke={accent}
                strokeOpacity="0.65"
                strokeWidth="1.5"
              />
              <text
                x={nd.x}
                y={nd.y + 4}
                textAnchor="middle"
                fill={titleColor}
                fontSize="11.5"
                fontWeight="600"
              >
                {nd.text}
              </text>
            </g>
          ))}
        </svg>
      );
    }

    case "workflow-pipeline": {
      const steps = [
        { x: 24, t: n(0, "多源输入"), sub: "01" },
        { x: 118, t: n(1, "混合检索"), sub: "02" },
        { x: 212, t: n(2, "多角色推理"), sub: "03" },
        { x: 306, t: n(3, "可信输出"), sub: "04" },
      ];
      return (
        <svg viewBox="0 0 400 280" className="w-full h-full">
          <line
            x1="60"
            y1="140"
            x2="345"
            y2="140"
            stroke={accent}
            strokeWidth="2.5"
            strokeDasharray="6 5"
            strokeOpacity="0.65"
          />
          {steps.map((st, idx) => (
            <g key={idx}>
              <rect
                x={st.x}
                y="76"
                width="76"
                height="128"
                rx="14"
                fill={idx === 2 ? softFill : surface}
                stroke={idx === 2 ? accent : border}
                strokeWidth={idx === 2 ? "2" : "1.3"}
              />
              <circle cx={st.x + 38} cy="106" r="14" fill={accent} fillOpacity="0.22" />
              <text
                x={st.x + 38}
                y="110"
                textAnchor="middle"
                fill={accent}
                fontSize="11"
                fontWeight="700"
              >
                {st.sub}
              </text>
              <text
                x={st.x + 38}
                y="148"
                textAnchor="middle"
                fill={titleColor}
                fontSize="10.5"
                fontWeight="600"
              >
                {st.t.slice(0, 6)}
              </text>
              {st.t.length > 6 && (
                <text
                  x={st.x + 38}
                  y="165"
                  textAnchor="middle"
                  fill={muted}
                  fontSize="9.5"
                >
                  {st.t.slice(6, 12)}
                </text>
              )}
              <rect
                x={st.x + 14}
                y="182"
                width="48"
                height="5"
                rx="2.5"
                fill={accent}
                fillOpacity={0.25 + idx * 0.22}
              />
            </g>
          ))}
        </svg>
      );
    }

    case "neural-network": {
      const leftNodes = [70, 140, 210];
      const midNodes = [52, 110, 168, 226];
      const rightNodes = [102, 178];
      return (
        <svg viewBox="0 0 400 280" className="w-full h-full">
          {leftNodes.map((ly, i) =>
            midNodes.map((my, j) => (
              <line
                key={`lm-${i}-${j}`}
                x1="78"
                y1={ly}
                x2="196"
                y2={my}
                stroke={accent}
                strokeOpacity="0.28"
                strokeWidth="1.2"
              />
            ))
          )}
          {midNodes.map((my, i) =>
            rightNodes.map((ry, j) => (
              <line
                key={`mr-${i}-${j}`}
                x1="196"
                y1={my}
                x2="318"
                y2={ry}
                stroke={accent}
                strokeOpacity="0.45"
                strokeWidth="1.4"
              />
            ))
          )}
          {leftNodes.map((y, i) => (
            <g key={`l-${i}`}>
              <circle cx="78" cy={y} r="18" fill={surface} stroke={border} strokeWidth="1.5" />
              <text x="78" y={y + 3.5} textAnchor="middle" fill={titleColor} fontSize="8.5" fontWeight="600">
                {["文本", "视觉", "声学"][i]}
              </text>
            </g>
          ))}
          {midNodes.map((y, i) => (
            <circle
              key={`m-${i}`}
              cx="196"
              cy={y}
              r="14"
              fill={softFill}
              stroke={accent}
              strokeWidth="1.8"
            />
          ))}
          {rightNodes.map((y, i) => (
            <g key={`r-${i}`}>
              <circle cx="318" cy={y} r="22" fill={accent} fillOpacity="0.22" stroke={accent} strokeWidth="2" />
              <text x="318" y={y + 4} textAnchor="middle" fill={titleColor} fontSize="9.5" fontWeight="700">
                {i === 0 ? "推理" : "评分"}
              </text>
            </g>
          ))}
        </svg>
      );
    }

    case "shield-security":
      return (
        <svg viewBox="0 0 400 280" className="w-full h-full">
          <circle cx="200" cy="140" r="112" fill="none" stroke={accent} strokeOpacity="0.2" strokeDasharray="6 6" />
          <circle cx="200" cy="140" r="84" fill={softFill} stroke={accent} strokeOpacity="0.45" strokeWidth="1.5" />
          <path
            d="M200 62 L262 88 L254 156 C248 194 224 218 200 230 C176 218 152 194 146 156 L138 88 Z"
            fill={surface}
            stroke={accent}
            strokeWidth="2.4"
          />
          <path
            d="M174 144 L193 163 L228 122"
            fill="none"
            stroke={accent}
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {[
            { x: 64, y: 74, t: n(0, "PII 脱敏") },
            { x: 336, y: 74, t: n(1, "防注入") },
            { x: 64, y: 212, t: n(2, "权限隔离") },
            { x: 336, y: 212, t: n(3, "输出审计") },
          ].map((tag, i) => (
            <g key={i}>
              <rect x={tag.x - 46} y={tag.y - 16} width="92" height="32" rx="10" fill={surface} stroke={border} strokeWidth="1.2" />
              <text x={tag.x} y={tag.y + 4} textAnchor="middle" fill={titleColor} fontSize="10.5" fontWeight="600">
                {tag.t}
              </text>
            </g>
          ))}
        </svg>
      );

    case "growth-rocket":
      return (
        <svg viewBox="0 0 400 280" className="w-full h-full">
          {[220, 175, 130, 85].map((y, idx) => (
            <line key={idx} x1="36" y1={y} x2="368" y2={y} stroke={border} strokeOpacity="0.45" strokeDasharray="3 4" />
          ))}
          {[
            { x: 60, h: 48, t: n(0, "验证期") },
            { x: 142, h: 92, t: n(1, "试点期") },
            { x: 224, h: 144, t: n(2, "推广期") },
            { x: 306, h: 186, t: n(3, "生态化") },
          ].map((b, i) => (
            <g key={i}>
              <rect
                x={b.x}
                y={236 - b.h}
                width="52"
                height={b.h}
                rx="8"
                fill={accent}
                fillOpacity={0.22 + i * 0.22}
                stroke={accent}
                strokeOpacity="0.7"
              />
              <text x={b.x + 26} y="256" textAnchor="middle" fill={muted} fontSize="10">
                {b.t}
              </text>
            </g>
          ))}
          <path
            d="M72 192 Q190 156 336 42"
            fill="none"
            stroke={accent}
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <polygon points="338,34 322,42 334,54" fill={accent} />
        </svg>
      );

    case "architecture-layers":
    default: {
      const layerNames = [
        n(0, "多端交互与展示层"),
        n(1, "智能编排与安全护栏"),
        n(2, "核心算法与引擎底座"),
        n(3, "知识库与数据持久化"),
      ];
      return (
        <svg viewBox="0 0 400 280" className="w-full h-full">
          {layerNames.map((label, idx) => {
            const y = 26 + idx * 60;
            const highlight = idx === 1 || idx === 2;
            return (
              <g key={idx}>
                <rect
                  x="28"
                  y={y}
                  width="344"
                  height="46"
                  rx="12"
                  fill={highlight ? softFill : surface}
                  stroke={highlight ? accent : border}
                  strokeWidth={highlight ? "1.8" : "1.2"}
                />
                <rect x="42" y={y + 13} width="26" height="20" rx="6" fill={accent} fillOpacity="0.28" />
                <text x="55" y={y + 27} textAnchor="middle" fill={accent} fontSize="10.5" fontWeight="700">
                  L{idx + 1}
                </text>
                <text x="80" y={y + 27} fill={titleColor} fontSize="12" fontWeight="600">
                  {label}
                </text>
                {idx < 3 && (
                  <path
                    d={`M200 ${y + 46} L200 ${y + 60}`}
                    stroke={accent}
                    strokeWidth="2"
                    strokeOpacity="0.6"
                  />
                )}
              </g>
            );
          })}
        </svg>
      );
    }
  }
}

/**
 * Multi-type responsive SVG Data Chart Engine (bar / line / radar / donut).
 */
export function SlideAdvancedChart({
  data,
  chartType = "line",
  theme,
  compact = false,
}: {
  data: SlideChartDatum[];
  chartType?: SlideChartType;
  theme: PptThemeStyle;
  compact?: boolean;
}) {
  const safeData =
    data.length > 0
      ? data.slice(0, 6)
      : [
          { label: "基线方案", value: 62, unit: "%" },
          { label: "优化 v1", value: 78, unit: "%" },
          { label: "优化 v2", value: 87, unit: "%" },
          { label: "本方案", value: 94, unit: "%" },
        ];

  const accent = `#${theme.hex.accent}`;
  const titleColor = `#${theme.hex.title}`;
  const muted = `#${theme.hex.muted}`;
  const border = `#${theme.hex.border}`;
  const surface = `#${theme.hex.surface}`;
  const maxVal = Math.max(...safeData.map((d) => Math.abs(d.value)), 1);

  if (chartType === "radar") {
    const cx = 190;
    const cy = 132;
    const radius = 84;
    const count = Math.max(3, safeData.length);
    const pointAt = (i: number, ratio: number) => {
      const angle = (Math.PI * 2 * i) / count - Math.PI / 2;
      return {
        x: cx + Math.cos(angle) * radius * ratio,
        y: cy + Math.sin(angle) * radius * ratio,
      };
    };
    const polyPts = safeData
      .map((d, i) => {
        const pt = pointAt(i, Math.max(0.18, d.value / maxVal));
        return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
      })
      .join(" ");

    return (
      <svg viewBox="0 0 380 264" className="w-full h-full">
        {[0.25, 0.5, 0.75, 1].map((r) => (
          <polygon
            key={r}
            points={safeData
              .map((_, i) => {
                const p = pointAt(i, r);
                return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
              })
              .join(" ")}
            fill="none"
            stroke={border}
            strokeOpacity="0.65"
            strokeWidth="1"
          />
        ))}
        {safeData.map((d, i) => {
          const edge = pointAt(i, 1);
          const lbl = pointAt(i, 1.24);
          return (
            <g key={i}>
              <line x1={cx} y1={cy} x2={edge.x} y2={edge.y} stroke={border} strokeOpacity="0.55" />
              {!compact && (
                <text
                  x={lbl.x}
                  y={lbl.y + 3}
                  textAnchor="middle"
                  fill={titleColor}
                  fontSize="10"
                  fontWeight="600"
                >
                  {d.label.slice(0, 8)}
                </text>
              )}
            </g>
          );
        })}
        <polygon
          points={polyPts}
          fill={accent}
          fillOpacity="0.28"
          stroke={accent}
          strokeWidth="2.5"
        />
        {safeData.map((d, i) => {
          const pt = pointAt(i, Math.max(0.18, d.value / maxVal));
          return (
            <circle key={i} cx={pt.x} cy={pt.y} r="4.5" fill={surface} stroke={accent} strokeWidth="2.2" />
          );
        })}
      </svg>
    );
  }

  if (chartType === "donut") {
    const total = safeData.reduce((s, d) => s + Math.max(0, d.value), 0) || 1;
    const cx = 120;
    const cy = 128;
    const r = 74;
    const circ = 2 * Math.PI * r;
    const palette = [accent, "#38bdf8", "#34d399", "#a78bfa", "#fb923c", "#f472b6"];
    let accOffset = 0;

    return (
      <svg viewBox="0 0 380 256" className="w-full h-full">
        <circle cx={cx} cy={cy} r={r} fill="none" stroke={border} strokeWidth="26" strokeOpacity="0.3" />
        {safeData.map((d, i) => {
          const frac = Math.max(0, d.value) / total;
          const dash = frac * circ;
          const offset = -accOffset;
          accOffset += dash;
          return (
            <circle
              key={i}
              cx={cx}
              cy={cy}
              r={r}
              fill="none"
              stroke={palette[i % palette.length]}
              strokeWidth="26"
              strokeDasharray={`${dash} ${circ - dash}`}
              strokeDashoffset={offset}
              transform={`rotate(-90 ${cx} ${cy})`}
            />
          );
        })}
        <text x={cx} y={cy - 4} textAnchor="middle" fill={titleColor} fontSize="20" fontWeight="800">
          {safeData[0]?.value}
          {safeData[0]?.unit || "%"}
        </text>
        <text x={cx} y={cy + 16} textAnchor="middle" fill={muted} fontSize="10">
          {safeData[0]?.label.slice(0, 8)}
        </text>
        {!compact &&
          safeData.map((d, i) => {
            const ly = 54 + i * 32;
            const pct = Math.round((Math.max(0, d.value) / total) * 100);
            return (
              <g key={i}>
                <rect x="224" y={ly - 9} width="10" height="10" rx="3" fill={palette[i % palette.length]} />
                <text x="242" y={ly} fill={titleColor} fontSize="11" fontWeight="600">
                  {d.label.slice(0, 10)}
                </text>
                <text x="366" y={ly} textAnchor="end" fill={muted} fontSize="11" fontWeight="700">
                  {d.value}{d.unit || ""} ({pct}%)
                </text>
              </g>
            );
          })}
      </svg>
    );
  }

  if (chartType === "bar") {
    return (
      <svg viewBox="0 0 380 250" className="w-full h-full">
        {[40, 95, 150, 205].map((y) => (
          <line key={y} x1="32" y1={y} x2="356" y2={y} stroke={border} strokeOpacity="0.45" strokeDasharray="3 4" />
        ))}
        {safeData.map((d, i) => {
          const slotW = 312 / safeData.length;
          const bw = Math.min(44, slotW * 0.56);
          const x = 40 + i * slotW + (slotW - bw) / 2;
          const bh = Math.max(12, (Math.max(0, d.value) / maxVal) * 155);
          const y = 205 - bh;
          const isPeak = d.value === maxVal;
          return (
            <g key={i}>
              <rect
                x={x}
                y={y}
                width={bw}
                height={bh}
                rx="7"
                fill={accent}
                fillOpacity={isPeak ? 0.95 : 0.48}
              />
              {!compact && (
                <>
                  <text x={x + bw / 2} y={y - 7} textAnchor="middle" fill={isPeak ? accent : titleColor} fontSize="10.5" fontWeight="700">
                    {d.value}{d.unit || ""}
                  </text>
                  <text x={x + bw / 2} y="226" textAnchor="middle" fill={muted} fontSize="9.5">
                    {d.label.slice(0, 7)}
                  </text>
                </>
              )}
            </g>
          );
        })}
      </svg>
    );
  }

  // Default: smooth line / area trend chart
  const coords = safeData.map((d, i) => {
    const x =
      safeData.length === 1 ? 190 : 44 + (i * 304) / (safeData.length - 1);
    const y = 200 - (Math.max(0, d.value) / maxVal) * 145;
    return { x, y, d };
  });
  const linePath = coords
    .map((pt, i) => (i === 0 ? `M${pt.x} ${pt.y}` : `L${pt.x} ${pt.y}`))
    .join(" ");
  const areaPath = `${linePath} L${coords[coords.length - 1].x} 204 L${coords[0].x} 204 Z`;

  return (
    <svg viewBox="0 0 380 250" className="w-full h-full">
      <defs>
        <linearGradient id="fs-line-area" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={accent} stopOpacity="0.42" />
          <stop offset="100%" stopColor={accent} stopOpacity="0.02" />
        </linearGradient>
      </defs>
      {[52, 102, 152, 204].map((y) => (
        <line key={y} x1="36" y1={y} x2="354" y2={y} stroke={border} strokeOpacity="0.45" strokeDasharray="3 4" />
      ))}
      <path d={areaPath} fill="url(#fs-line-area)" />
      <path d={linePath} fill="none" stroke={accent} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
      {coords.map((pt, i) => (
        <g key={i}>
          <circle cx={pt.x} cy={pt.y} r="5.5" fill={surface} stroke={accent} strokeWidth="2.6" />
          {!compact && (
            <>
              <text x={pt.x} y={pt.y - 11} textAnchor="middle" fill={titleColor} fontSize="10.5" fontWeight="700">
                {pt.d.value}{pt.d.unit || ""}
              </text>
              <text x={pt.x} y="226" textAnchor="middle" fill={muted} fontSize="9.5">
                {pt.d.label.slice(0, 7)}
              </text>
            </>
          )}
        </g>
      ))}
    </svg>
  );
}

/**
 * 2x2 Quadrant Matrix SVG Chart (competitive positioning / priority mapping).
 */
export function SlideQuadrantMatrix({
  quadrant,
  theme,
  compact = false,
}: {
  quadrant: SlideQuadrantConfig;
  theme: PptThemeStyle;
  compact?: boolean;
}) {
  const accent = `#${theme.hex.accent}`;
  const titleColor = `#${theme.hex.title}`;
  const muted = `#${theme.hex.muted}`;
  const border = `#${theme.hex.border}`;
  const surface = `#${theme.hex.surface}`;
  const qLabels = quadrant.quadrantLabels || [
    "高价值领跑区",
    "潜力追赶区",
    "基础覆盖区",
    "单点效率区",
  ];

  return (
    <svg viewBox="0 0 420 264" className="w-full h-full">
      {/* Top-right target quadrant subtle highlight */}
      <rect x="210" y="24" width="184" height="106" rx="8" fill={accent} fillOpacity="0.12" />
      {/* Outer frame */}
      <rect x="26" y="24" width="368" height="212" rx="10" fill="none" stroke={border} strokeWidth="1.3" />
      {/* Axes */}
      <line x1="210" y1="24" x2="210" y2="236" stroke={border} strokeWidth="1.4" strokeDasharray="4 4" />
      <line x1="26" y1="130" x2="394" y2="130" stroke={border} strokeWidth="1.4" strokeDasharray="4 4" />
      {!compact && (
        <>
          <text x="384" y="40" textAnchor="end" fill={accent} fontSize="9.5" fontWeight="700">{qLabels[0]}</text>
          <text x="36" y="40" fill={muted} fontSize="9">{qLabels[1]}</text>
          <text x="36" y="226" fill={muted} fontSize="9">{qLabels[2]}</text>
          <text x="384" y="226" textAnchor="end" fill={muted} fontSize="9">{qLabels[3]}</text>
          <text x="210" y="254" textAnchor="middle" fill={muted} fontSize="10" fontWeight="600">
            {quadrant.xAxisLabel} →
          </text>
          <text x="14" y="130" textAnchor="middle" fill={muted} fontSize="10" fontWeight="600" transform="rotate(-90 14 130)">
            {quadrant.yAxisLabel} →
          </text>
        </>
      )}
      {quadrant.points.map((pt, i) => {
        const px = 38 + (Math.max(4, Math.min(96, pt.x)) / 100) * 344;
        const py = 224 - (Math.max(4, Math.min(96, pt.y)) / 100) * 188;
        const isHi = Boolean(pt.highlight);
        return (
          <g key={i}>
            {isHi && <circle cx={px} cy={py} r="17" fill={accent} fillOpacity="0.22" />}
            <circle
              cx={px}
              cy={py}
              r={isHi ? 9 : 6.5}
              fill={isHi ? accent : surface}
              stroke={isHi ? titleColor : muted}
              strokeWidth={isHi ? 2 : 1.5}
            />
            {!compact && (
              <text
                x={px}
                y={py - (isHi ? 14 : 11)}
                textAnchor="middle"
                fill={isHi ? accent : titleColor}
                fontSize={isHi ? "10.5" : "9.5"}
                fontWeight={isHi ? "700" : "500"}
              >
                {pt.label.slice(0, 12)}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

/**
 * Unified visual frame renderer (handles stock high-DPI PNG, user uploaded screenshot, or themed vector diagram).
 */
export function SlideVisualGraphic({
  slide,
  theme,
  compact = false,
  className,
}: {
  slide: PptSlideItem;
  theme: PptThemeStyle;
  compact?: boolean;
  className?: string;
}) {
  const resolved = resolveSlideVisual(slide);
  if (resolved.kind === "none") return null;

  if (resolved.kind === "diagram" && resolved.diagramType) {
    return (
      <div
        className={cn(
          "relative w-full h-full flex flex-col items-center justify-center overflow-hidden rounded-xl border",
          theme.cardBg,
          compact ? "p-1" : "p-3",
          className
        )}
      >
        <SlideVectorDiagram
          diagramType={resolved.diagramType}
          theme={theme}
          labels={slide.archNodes || slide.bullets.map((b) => b.split(/：|:/)[0])}
          compact={compact}
        />
        {!compact && resolved.caption && (
          <div className={cn("mt-1 text-[10px] font-mono truncate max-w-full", theme.mutedColor)}>
            {resolved.caption}
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      className={cn(
        "relative w-full h-full overflow-hidden rounded-xl border border-white/15 shadow-[0_14px_36px_rgba(0,0,0,0.32)]",
        className
      )}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={resolved.imageUrl}
        alt={resolved.caption || slide.title}
        className="w-full h-full object-cover"
      />
      {!compact && resolved.caption && (
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/45 to-transparent px-3 py-2 text-[10.5px] text-white/90 truncate">
          {resolved.caption}
        </div>
      )}
    </div>
  );
}
