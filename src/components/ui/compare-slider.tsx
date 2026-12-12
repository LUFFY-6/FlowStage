"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { MoveHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";

interface CompareSliderProps {
  beforeLabel?: string;
  afterLabel?: string;
  beforeContent: React.ReactNode;
  afterContent: React.ReactNode;
  initialPercent?: number;
  className?: string;
}

export function CompareSlider({
  beforeLabel = "修改前 · 原版平淡描述",
  afterLabel = "AI 精修后 · STAR 高分量化版",
  beforeContent,
  afterContent,
  initialPercent = 50,
  className,
}: CompareSliderProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [percent, setPercent] = useState(initialPercent);
  const [dragging, setDragging] = useState(false);

  const updateFromClientX = useCallback((clientX: number) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = Math.max(0, Math.min(rect.width, clientX - rect.left));
    setPercent(Math.max(8, Math.min(92, (x / Math.max(1, rect.width)) * 100)));
  }, []);

  useEffect(() => {
    if (!dragging) return;
    const onMove = (e: PointerEvent) => updateFromClientX(e.clientX);
    const onUp = () => setDragging(false);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
  }, [dragging, updateFromClientX]);

  return (
    <div
      ref={containerRef}
      onPointerDown={(e) => {
        setDragging(true);
        updateFromClientX(e.clientX);
      }}
      onPointerMove={(e) => {
        if (!dragging && e.pointerType === "mouse" && e.buttons === 0) {
          // gentle hover scrub option only when holding or clicking; keep deliberate drag + hover hint
        }
      }}
      className={cn(
        "relative select-none overflow-hidden rounded-2xl border border-white/15 bg-[#120f16] cursor-ew-resize group",
        className
      )}
    >
      {/* Base Layer: AFTER (Right / Full Polished Version) */}
      <div className="relative w-full min-h-[168px] p-5 sm:p-6 bg-gradient-to-br from-[#1d1823] via-[#17131c] to-[#110e15]">
        <div className="mb-3 flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#e8d5ce]/18 border border-[#e8d5ce]/35 px-3 py-0.5 text-[11px] font-semibold text-[#f5e7e2]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#e8d5ce]" />
            {afterLabel}
          </span>
          <span className="text-[11px] text-fg-muted">拖动中线左右对比</span>
        </div>
        <div className="text-sm leading-7 text-white">{afterContent}</div>
      </div>

      {/* Clipped Top Layer: BEFORE (Left / Original Version) */}
      <div
        aria-hidden="true"
        style={{ clipPath: `inset(0 ${100 - percent}% 0 0)` }}
        className="pointer-events-none absolute inset-0 min-h-[168px] p-5 sm:p-6 bg-gradient-to-br from-[#23151a] via-[#191216] to-[#120e12]"
      >
        <div className="mb-3 flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#d4969e]/20 border border-[#d4969e]/35 px-3 py-0.5 text-[11px] font-semibold text-[#f4d4d9]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#d4969e]" />
            {beforeLabel}
          </span>
        </div>
        <div className="text-sm leading-7 text-[#e6cbd0]/85">{beforeContent}</div>
      </div>

      {/* Glowing Vertical Laser Divider + Tactile Handle */}
      <div
        style={{ left: `${percent}%` }}
        className="pointer-events-none absolute inset-y-0 z-20 -translate-x-1/2 flex flex-col items-center justify-center"
      >
        <div className="h-full w-[2px] bg-gradient-to-b from-transparent via-[#e8d5ce] to-transparent shadow-[0_0_16px_rgba(232,213,206,0.95)]" />
        <div className="absolute top-1/2 -translate-y-1/2 grid h-9 w-9 place-items-center rounded-full bg-white text-black shadow-[0_0_24px_rgba(232,213,206,0.75)] transition-transform group-hover:scale-110">
          <MoveHorizontal className="w-4 h-4" strokeWidth={2.2} />
        </div>
      </div>
    </div>
  );
}
