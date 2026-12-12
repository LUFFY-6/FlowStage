"use client";

import React, { useRef, useState } from "react";
import { cn } from "@/lib/utils";

interface SpotlightCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  accent?: "champagne" | "emerald" | "amber" | "rose" | "sky";
  interactive?: boolean;
}

const GLOW_COLOR_MAP = {
  champagne: "rgba(230, 207, 152, 0.15)",
  emerald: "rgba(172, 224, 207, 0.14)",
  amber: "rgba(236, 201, 143, 0.15)",
  rose: "rgba(227, 179, 196, 0.14)",
  sky: "rgba(172, 214, 232, 0.15)",
};

const RIM_GLOW_MAP = {
  champagne: "rgba(245, 226, 178, 0.72)",
  emerald: "rgba(167, 243, 208, 0.68)",
  amber: "rgba(253, 224, 155, 0.72)",
  rose: "rgba(251, 207, 232, 0.68)",
  sky: "rgba(186, 230, 253, 0.72)",
};

/**
 * VisionOS Liquid Glass SpotlightCard:
 * - Translucent deep-space liquid glass body with diagonal prism refraction rim
 * - Specular top arc highlight + bottom warm inner refraction
 * - Cursor-tracking 1px border refraction highlight + soft interior spotlight
 */
export function SpotlightCard({
  children,
  className,
  accent = "champagne",
  interactive = false,
  onClick,
  ...rest
}: SpotlightCardProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [pos, setPos] = useState({ x: 0, y: 0, visible: false });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    setPos({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      visible: true,
    });
  };

  return (
    <div
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setPos((p) => ({ ...p, visible: false }))}
      onClick={onClick}
      className={cn(
        "group relative overflow-hidden rounded-[22px] liquid-glass-card transition-all duration-300",
        interactive &&
          "cursor-pointer hover:-translate-y-1 hover:shadow-[0_26px_60px_-10px_rgba(0,0,0,0.62),inset_0_1px_0_rgba(255,255,255,0.38),inset_0_14px_28px_-14px_rgba(255,255,255,0.18)]",
        className
      )}
      {...rest}
    >
      {/* Top Specular Liquid Sheen */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-white/[0.08] via-white/[0.02] to-transparent"
      />

      {/* Dynamic Cursor-Tracking 1px Prism Edge Refraction */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[inherit] p-px transition-opacity duration-300 z-20"
        style={{
          opacity: pos.visible ? 1 : 0,
          background: `radial-gradient(220px circle at ${pos.x}px ${pos.y}px, rgba(255,255,255,0.88), ${RIM_GLOW_MAP[accent]} 38%, rgba(168,216,255,0.28) 64%, transparent 78%)`,
          WebkitMask:
            "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
          WebkitMaskComposite: "xor",
          mask: "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
          maskComposite: "exclude",
        }}
      />

      {/* Subtle Cursor Spotlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: pos.visible ? 1 : 0,
          background: `radial-gradient(240px circle at ${pos.x}px ${pos.y}px, ${GLOW_COLOR_MAP[accent]}, transparent 70%)`,
        }}
      />
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}
