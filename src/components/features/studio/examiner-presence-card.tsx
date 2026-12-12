"use client";

import React from "react";
import { motion } from "framer-motion";
import { Volume2, Radio, Sparkles, Mic } from "lucide-react";

export interface ExaminerPresenceCardProps {
  voiceLabel: string;
  voiceGender: string;
  roleTitle: string;
  styleLabel: string;
  isSpeaking: boolean;
  isThinking: boolean;
  isListening: boolean;
  userAudioLevel: number;
  onReplayVoice?: () => void;
  compact?: boolean;
}

const SPECTRUM_WEIGHTS = [
  0.28, 0.46, 0.72, 0.9, 0.56, 0.98, 0.78, 0.42, 0.85, 1.0, 0.68, 0.92, 0.54,
  0.84, 0.62, 0.36, 0.74, 0.48, 0.3,
];

export function ExaminerPresenceCard({
  voiceLabel,
  voiceGender,
  roleTitle,
  styleLabel,
  isSpeaking,
  isThinking,
  isListening,
  userAudioLevel,
  onReplayVoice,
  compact = false,
}: ExaminerPresenceCardProps) {
  const shortName = voiceLabel.split("·")[0]?.trim() || "AI 考官";

  const statusMeta = isSpeaking
    ? {
        label: "语音提问中",
        dotClass: "bg-[#e8d5ce] animate-ping",
        pillClass: "bg-[#e8d5ce]/15 border-[#e8d5ce]/35 text-[#f7e7e0]",
      }
    : isThinking
    ? {
        label: "深度分析回答中",
        dotClass: "bg-amber-300 animate-pulse",
        pillClass: "bg-amber-300/12 border-amber-300/30 text-amber-200",
      }
    : isListening
    ? {
        label: "实时倾听作答",
        dotClass: "bg-emerald-400 animate-pulse",
        pillClass: "bg-emerald-400/12 border-emerald-400/30 text-emerald-300",
      }
    : {
        label: "在线连线就绪",
        dotClass: "bg-white/60",
        pillClass: "bg-white/[0.06] border-white/12 text-fg-secondary",
      };

  return (
    <div
      className={`relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#191521] via-[#121018] to-[#0b0a0f] border border-white/[0.1] ${
        compact ? "p-3.5" : "p-4"
      }`}
    >
      {/* Subtle Studio Ambient Glow */}
      <div
        className={`pointer-events-none absolute -top-12 -right-12 h-36 w-36 rounded-full blur-3xl transition-opacity duration-500 ${
          isSpeaking
            ? "bg-[#e8d5ce]/25 opacity-100"
            : isThinking
            ? "bg-amber-300/18 opacity-90"
            : isListening
            ? "bg-emerald-400/15 opacity-80"
            : "bg-[#e8d5ce]/10 opacity-50"
        }`}
      />

      <div className="relative z-10 flex items-center justify-between gap-3">
        {/* Left: Broadcast Acoustic Avatar + Identity */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="relative grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-white/[0.06] border border-[#e8d5ce]/25">
            {isSpeaking && (
              <motion.span
                animate={{ scale: [1, 1.35, 1], opacity: [0.45, 0, 0.45] }}
                transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
                className="absolute inset-0 rounded-2xl border border-[#e8d5ce]/60"
              />
            )}
            {isThinking ? (
              <Sparkles className="w-4 h-4 text-amber-200 animate-spin" />
            ) : isListening ? (
              <Mic className="w-4 h-4 text-emerald-300" />
            ) : (
              <Radio className="w-4 h-4 text-[#e8d5ce]" />
            )}
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-white truncate">
                {shortName}
              </span>
              <span className="rounded-md bg-white/[0.07] px-1.5 py-0.5 text-[10px] text-[#e8d5ce]">
                {roleTitle} · {voiceGender}
              </span>
            </div>
            <div className="mt-0.5 text-[11px] text-fg-muted truncate">
              {styleLabel}
            </div>
          </div>
        </div>

        {/* Right: Status Badge + Replay */}
        <div className="flex items-center gap-2 shrink-0">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium ${statusMeta.pillClass}`}
          >
            <span className="relative flex h-1.5 w-1.5">
              <span
                className={`absolute inline-flex h-full w-full rounded-full opacity-80 ${statusMeta.dotClass}`}
              />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-current" />
            </span>
            <span>{statusMeta.label}</span>
          </span>

          {onReplayVoice && (
            <button
              type="button"
              onClick={onReplayVoice}
              title="重播考官语音"
              className="grid h-7 w-7 place-items-center rounded-full bg-white/[0.07] hover:bg-white/[0.15] text-[#e8d5ce] border border-white/10 transition-colors cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Live Acoustic Spectrum Bar */}
      <div className="relative z-10 mt-3 flex h-7 items-end justify-between gap-[3px] rounded-xl bg-black/35 border border-white/[0.06] px-3 py-1.5">
        {SPECTRUM_WEIGHTS.map((w, idx) => {
          const targetHeight = isSpeaking
            ? Math.max(24, Math.round(w * 100))
            : isThinking
            ? Math.round(28 + Math.sin(idx * 0.7) * 18)
            : isListening
            ? Math.max(
                14,
                Math.min(96, Math.round((userAudioLevel || 12) * w * 1.15))
              )
            : Math.round(14 + w * 12);

          return (
            <motion.span
              key={idx}
              animate={
                isSpeaking
                  ? {
                      height: [
                        `${Math.max(18, targetHeight * 0.45)}%`,
                        `${targetHeight}%`,
                        `${Math.max(16, targetHeight * 0.35)}%`,
                      ],
                    }
                  : { height: `${targetHeight}%` }
              }
              transition={
                isSpeaking
                  ? {
                      duration: 0.55 + (idx % 5) * 0.11,
                      repeat: Infinity,
                      ease: "easeInOut",
                    }
                  : { duration: 0.16 }
              }
              className={`flex-1 rounded-full transition-colors ${
                isSpeaking
                  ? "bg-gradient-to-t from-[#d4969e] to-[#f7e7e0]"
                  : isThinking
                  ? "bg-amber-300/60"
                  : isListening
                  ? "bg-emerald-300/75"
                  : "bg-white/18"
              }`}
            />
          );
        })}
      </div>
    </div>
  );
}
