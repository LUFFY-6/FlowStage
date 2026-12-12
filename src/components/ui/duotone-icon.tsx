"use client";

import React from "react";
import { cn } from "@/lib/utils";

export type DuotoneTone =
  | "champagne"
  | "sky"
  | "emerald"
  | "amber"
  | "violet"
  | "obsidian";

interface DuotoneIconProps {
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  tone?: DuotoneTone;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const TONE_MAP: Record<
  DuotoneTone,
  { wrap: string; glow: string; icon: string }
> = {
  champagne: {
    wrap: "bg-gradient-to-br from-[#e8d5ce]/20 via-[#d4969e]/10 to-white/[0.03] border-[#e8d5ce]/28",
    glow: "bg-[#e8d5ce]/25",
    icon: "text-[#f2e2dc]",
  },
  sky: {
    wrap: "bg-gradient-to-br from-sky-400/20 via-sky-500/8 to-white/[0.03] border-sky-300/28",
    glow: "bg-sky-400/25",
    icon: "text-sky-200",
  },
  emerald: {
    wrap: "bg-gradient-to-br from-emerald-400/20 via-emerald-500/8 to-white/[0.03] border-emerald-300/28",
    glow: "bg-emerald-400/25",
    icon: "text-emerald-200",
  },
  amber: {
    wrap: "bg-gradient-to-br from-amber-300/20 via-amber-500/8 to-white/[0.03] border-amber-300/28",
    glow: "bg-amber-300/25",
    icon: "text-amber-200",
  },
  violet: {
    wrap: "bg-gradient-to-br from-violet-400/22 via-fuchsia-500/8 to-white/[0.03] border-violet-300/28",
    glow: "bg-violet-400/25",
    icon: "text-violet-200",
  },
  obsidian: {
    wrap: "bg-gradient-to-br from-white/14 via-white/5 to-transparent border-white/15",
    glow: "bg-white/15",
    icon: "text-white",
  },
};

const SIZE_MAP = {
  sm: { box: "h-8 w-8 rounded-xl", glyph: "w-4 h-4" },
  md: { box: "h-10 w-10 rounded-2xl", glyph: "w-[18px] h-[18px]" },
  lg: { box: "h-12 w-12 rounded-2xl", glyph: "w-5 h-5" },
};

/**
 * Specular Duotone Glass Icon Tile:
 * Consistent optical framing, 1px top specular highlight, and subtle ambient halo.
 */
export function DuotoneIcon({
  icon: Icon,
  tone = "champagne",
  size = "md",
  className,
}: DuotoneIconProps) {
  const palette = TONE_MAP[tone];
  const dims = SIZE_MAP[size];

  return (
    <span
      className={cn(
        "relative inline-grid shrink-0 place-items-center overflow-hidden border shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_6px_18px_rgba(0,0,0,0.28)]",
        dims.box,
        palette.wrap,
        className
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute -top-2 -right-2 h-6 w-6 rounded-full blur-md opacity-75",
          palette.glow
        )}
      />
      <Icon
        className={cn("relative z-10", dims.glyph, palette.icon)}
        strokeWidth={1.75}
      />
    </span>
  );
}
