"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { FluidVideoCanvas } from "@/components/layout/fluid-video-canvas";
import { CosmicSpaceCanvas } from "@/components/layout/cosmic-space-canvas";
import { useFlowStage } from "@/lib/flowstage-store";

export function RouteReactiveBackdrop() {
  const pathname = usePathname();
  const { backdropStyle } = useFlowStage();

  // Mode 1: Classic Fluid Video (preserved option)
  if (backdropStyle === "aurora") {
    return <FluidVideoCanvas dimmed showVideo />;
  }

  // Mode 2: Minimal Pure Deep Space (Zero motion)
  if (backdropStyle === "prism") {
    return (
      <div
        className="absolute inset-0 transition-colors duration-700"
        style={{
          background:
            "radial-gradient(ellipse 80% 55% at 50% 0%, rgba(110, 138, 192, 0.12), #060911 72%)",
        }}
      />
    );
  }

  // Mode 3 (Default): Unified Deep-Space Milky Way Star-River & Parallax Particles matching Homepage
  return (
    <div className="absolute inset-0 bg-[#03050b]">
      <CosmicSpaceCanvas variant="ambient" routePath={pathname} />
      {/* Ultra-light outer edge vignette only, keeping the Milky Way stars crystal-clear */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 88% 82% at 50% 48%, transparent 55%, rgba(3, 5, 11, 0.36) 100%)",
        }}
      />
    </div>
  );
}
