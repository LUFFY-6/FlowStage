import React from "react";

interface FlowStageMarkProps {
  className?: string;
  variant?: "dark" | "light";
}

/**
 * Bespoke FlowStage "Spotlight Stage Prism" Emblem:
 * Dual converging stage beams meeting at an illuminated focal platform.
 */
export function FlowStageMark({
  className = "h-[68%] w-[68%]",
  variant = "dark",
}: FlowStageMarkProps) {
  const strokePrimary = variant === "dark" ? "#111015" : "#ffffff";
  const accentFill = variant === "dark" ? "#b67e86" : "#e8d5ce";
  const beamSoft = variant === "dark" ? "rgba(17,16,21,0.16)" : "rgba(232,213,206,0.22)";

  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      {/* Converging Dual Stage Light Cones */}
      <path d="M5.5 6.5L16 24.5L26.5 6.5H21.2L16 15.8L10.8 6.5H5.5Z" fill={beamSoft} />
      {/* Precision Geometric Prism Frame */}
      <path
        d="M7.5 8.5L16 23.2L24.5 8.5"
        stroke={strokePrimary}
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Ascending Flow Spine */}
      <path
        d="M16 6.2V16.8"
        stroke={strokePrimary}
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      {/* Illuminated Spotlight Stage Disc */}
      <ellipse cx="16" cy="25.6" rx="6.8" ry="1.8" fill={accentFill} />
      <circle cx="16" cy="6.2" r="2.1" fill={accentFill} />
    </svg>
  );
}
