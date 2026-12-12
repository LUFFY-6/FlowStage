"use client";

import React from "react";
import { motion } from "framer-motion";
import { AlertCircle, AlertTriangle, Eye, Mic } from "lucide-react";
import { Card } from "@/components/ui/card";
import {
  TIMELINE_ANOMALIES,
  TIMELINE_SAMPLES,
  type TimelineAnomaly,
  type TimelineSample,
} from "@/data/mocks/replay-mock";

interface MultitrackTimelineProps {
  samples?: TimelineSample[];
  anomalies?: TimelineAnomaly[];
  selectedAnomalyId: string;
  onSelectAnomaly: (anom: TimelineAnomaly) => void;
}

export function MultitrackTimeline({
  samples = TIMELINE_SAMPLES,
  anomalies = TIMELINE_ANOMALIES,
  selectedAnomalyId,
  onSelectAnomaly,
}: MultitrackTimelineProps) {
  const safeSamples = samples.length > 1 ? samples : TIMELINE_SAMPLES;
  const safeAnomalies = anomalies.length > 0 ? anomalies : TIMELINE_ANOMALIES;

  const totalSeconds = Math.max(
    1,
    safeSamples[safeSamples.length - 1]?.sec ?? 252
  );

  const activeAnomaly =
    safeAnomalies.find((a) => a.id === selectedAnomalyId) ?? safeAnomalies[0];

  const activePercent = Math.min(
    98,
    Math.max(2, (activeAnomaly.sec / totalSeconds) * 100)
  );

  const eyePoints = safeSamples
    .map((s, idx) => {
      const x =
        totalSeconds > 0
          ? (s.sec / totalSeconds) * 1000
          : (idx / Math.max(1, safeSamples.length - 1)) * 1000;
      const y = 100 - s.eyeStability;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");

  const eyeAreaPath = `M 0,100 L ${safeSamples
    .map((s, idx) => {
      const x =
        totalSeconds > 0
          ? (s.sec / totalSeconds) * 1000
          : (idx / Math.max(1, safeSamples.length - 1)) * 1000;
      const y = 100 - s.eyeStability;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" L ")} L 1000,100 Z`;

  return (
    <div className="double-bezel">
      <Card className="overflow-hidden rounded-[24px] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold tracking-tight text-fg">
              多轨交互时间轴
            </h2>
            <p className="text-xs text-fg-secondary mt-0.5">
              点击任意时间锚点胶囊，弹窗检视该秒级原话与高分重构对比
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {safeAnomalies.map((anom) => {
              const active = anom.id === activeAnomaly.id;
              const isCrit = anom.severity === "critical";
              return (
                <button
                  key={anom.id}
                  type="button"
                  onClick={() => onSelectAnomaly(anom)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 font-mono tabular-nums text-xs font-medium transition-all cursor-pointer ${
                    active
                      ? "bg-white text-black font-semibold shadow-sm"
                      : "bg-[#28282a] border border-white/15 text-fg-secondary hover:text-fg"
                  }`}
                >
                  {isCrit ? (
                    <AlertCircle className="w-3.5 h-3.5" strokeWidth={2} />
                  ) : (
                    <AlertTriangle className="w-3.5 h-3.5" strokeWidth={2} />
                  )}
                  <span>{anom.timeLabel}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="relative space-y-2.5 pt-1">
          <div className="pointer-events-none absolute inset-y-0 left-16 right-0 z-10">
            <motion.div
              animate={{ left: `${activePercent}%` }}
              transition={{ type: "spring", stiffness: 280, damping: 28 }}
              className="absolute top-0 bottom-0 w-[1.5px] bg-white shadow-[0_0_12px_rgba(255,255,255,0.8)]"
            />
          </div>

          {/* Audio Track */}
          <div className="flex items-center gap-3">
            <div className="w-14 shrink-0 flex items-center gap-1 text-[11px] text-fg-muted">
              <Mic className="w-3.5 h-3.5 text-[#e8d5ce]" strokeWidth={1.75} />
              <span>声波</span>
            </div>
            <div className="mask-fade-x relative flex-1 h-11 rounded-2xl bg-white/[0.04] px-3 py-2 flex items-end justify-between gap-1.5">
              {safeSamples.map((sample, idx) => {
                const nearActive =
                  Math.abs(sample.sec - activeAnomaly.sec) <=
                  Math.max(4, totalSeconds * 0.08);
                return (
                  <div
                    key={`${sample.sec}-${idx}`}
                    className={`w-full rounded-full transition-colors ${
                      nearActive ? "bg-white" : "bg-[#d4969e]/45"
                    }`}
                    style={{ height: `${Math.max(16, sample.audioAmp)}%` }}
                  />
                );
              })}
            </div>
          </div>

          {/* Eye Stability Track */}
          <div className="flex items-center gap-3">
            <div className="w-14 shrink-0 flex items-center gap-1 text-[11px] text-fg-muted">
              <Eye className="w-3.5 h-3.5 text-[#e8d5ce]" strokeWidth={1.75} />
              <span>眼神</span>
            </div>
            <div className="mask-fade-x relative flex-1 h-11 rounded-2xl bg-white/[0.04] overflow-hidden">
              <svg
                viewBox="0 0 1000 100"
                preserveAspectRatio="none"
                className="h-full w-full"
              >
                <defs>
                  <linearGradient id="eyeGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#e8d5ce" stopOpacity="0.32" />
                    <stop offset="100%" stopColor="#e8d5ce" stopOpacity="0.01" />
                  </linearGradient>
                </defs>
                <path d={eyeAreaPath} fill="url(#eyeGrad)" />
                <polyline
                  fill="none"
                  stroke="#ffffff"
                  strokeWidth="2.2"
                  points={eyePoints}
                />
              </svg>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}
