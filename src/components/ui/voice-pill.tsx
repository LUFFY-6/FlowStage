"use client";

import React from "react";
import { Mic, Square } from "lucide-react";
import { motion } from "framer-motion";

interface VoicePillProps {
  isRecording: boolean;
  audioLevel: number; // 0..100
  elapsedLabel?: string;
  onToggle: () => void;
  idleLabel?: string;
  activeLabel?: string;
}

/**
 * React Bits Micro inspired VoicePill:
 * Swells from a clean pill button into a live multi-bar equalizer capsule with timer while recording.
 */
export function VoicePill({
  isRecording,
  audioLevel,
  elapsedLabel,
  onToggle,
  idleLabel = "开启麦克风实况作答",
  activeLabel = "收音中 · 点击结束本轮",
}: VoicePillProps) {
  const bars = [0.45, 0.75, 1.0, 0.85, 0.6, 0.9, 0.5, 0.7];

  return (
    <motion.button
      layout
      type="button"
      onClick={onToggle}
      transition={{ type: "spring", stiffness: 360, damping: 28 }}
      className={`inline-flex items-center gap-2.5 rounded-full px-4 py-2 text-xs font-semibold transition-colors cursor-pointer shadow-lg ${
        isRecording
          ? "bg-[#e8d5ce] text-black shadow-[0_0_28px_rgba(232,213,206,0.45)]"
          : "bg-white text-black hover:bg-[#e8d5ce]"
      }`}
    >
      {isRecording ? (
        <>
          <span className="grid h-5 w-5 place-items-center rounded-full bg-black text-white">
            <Square className="w-2.5 h-2.5 fill-current" />
          </span>
          <div className="flex items-center gap-[3px] h-4 px-1">
            {bars.map((weight, idx) => {
              const dynamicH = Math.max(
                4,
                Math.min(16, Math.round((4 + (audioLevel / 100) * 14) * weight))
              );
              return (
                <span
                  key={idx}
                  style={{ height: `${dynamicH}px` }}
                  className="w-[2.5px] rounded-full bg-black transition-[height] duration-75"
                />
              );
            })}
          </div>
          {elapsedLabel && (
            <span className="font-mono text-[11px] text-black/75">
              {elapsedLabel}
            </span>
          )}
          <span>{activeLabel}</span>
        </>
      ) : (
        <>
          <Mic className="w-3.5 h-3.5" />
          <span>{idleLabel}</span>
        </>
      )}
    </motion.button>
  );
}
