"use client";

import React, { useEffect, useState } from "react";
import {
  Cpu,
  ShieldCheck,
  VideoOff,
  FileJson,
  Lock,
  Activity,
} from "lucide-react";
import { Drawer } from "@/components/ui/drawer";
import { Badge } from "@/components/ui/badge";
import { useFlowStage } from "@/lib/flowstage-store";
import { EDGE_PRIVACY_PAYLOAD_SAMPLE } from "@/data/mocks/studio-mock";

export function PrivacyDrawer() {
  const { isPrivacyDrawerOpen, setPrivacyDrawerOpen } = useFlowStage();
  const [fps, setFps] = useState(59.6);
  const [latencyMs, setLatencyMs] = useState(13.8);

  useEffect(() => {
    if (!isPrivacyDrawerOpen) return;
    const timer = window.setInterval(() => {
      setFps(Number((58.5 + Math.random() * 1.4).toFixed(1)));
      setLatencyMs(Number((12.6 + Math.random() * 3.2).toFixed(1)));
    }, 1200);
    return () => window.clearInterval(timer);
  }, [isPrivacyDrawerOpen]);

  return (
    <Drawer
      open={isPrivacyDrawerOpen}
      onClose={() => setPrivacyDrawerOpen(false)}
      title="端侧隐私与算力监控"
      subtitle="视觉与声学特征全量在本地浏览器沙箱内推理"
    >
      <div className="space-y-4">
        <div className="rounded-2xl bg-white/[0.06] p-4 shadow-[inset_0_0_0_1px_rgba(232,213,206,0.28)]">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-[#f3e5df] text-sm font-medium">
              <ShieldCheck className="w-5 h-5 text-[#e8d5ce]" strokeWidth={1.75} />
              <span>零视频帧上传已锁定</span>
            </div>
            <Badge variant="emerald" className="font-mono tabular-nums">
              0 FRAME
            </Badge>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          <div className="rounded-2xl bg-white/[0.04] p-3.5">
            <div className="flex items-center gap-1.5 text-[11px] text-fg-secondary">
              <Activity className="w-4 h-4 text-[#e8d5ce]" strokeWidth={1.75} />
              <span>推理帧率</span>
            </div>
            <div className="mt-2 font-mono tabular-nums text-xl font-semibold text-fg">
              {fps.toFixed(1)}
            </div>
          </div>

          <div className="rounded-2xl bg-white/[0.04] p-3.5">
            <div className="flex items-center gap-1.5 text-[11px] text-fg-secondary">
              <Cpu className="w-4 h-4 text-[#dfc2a8]" strokeWidth={1.75} />
              <span>本地延迟</span>
            </div>
            <div className="mt-2 font-mono tabular-nums text-xl font-semibold text-fg">
              {latencyMs.toFixed(1)}
              <span className="ml-0.5 text-xs font-normal text-fg-muted">ms</span>
            </div>
          </div>

          <div className="rounded-2xl bg-white/[0.04] p-3.5">
            <div className="flex items-center gap-1.5 text-[11px] text-fg-secondary">
              <Lock className="w-4 h-4 text-[#e8d5ce]" strokeWidth={1.75} />
              <span>带宽节省</span>
            </div>
            <div className="mt-2 font-mono tabular-nums text-xl font-semibold text-white">
              99.4%
            </div>
          </div>
        </div>

        <div className="rounded-2xl bg-[#d4969e]/[0.08] p-4 shadow-[inset_0_0_0_1px_rgba(212,150,158,0.24)]">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-medium text-[#f7d8dc]">
              <VideoOff className="w-4 h-4" strokeWidth={1.75} />
              <span>原始画面与音频流</span>
            </div>
            <Badge variant="rose">本地销毁</Badge>
          </div>
        </div>

        <div className="rounded-2xl bg-white/[0.03] p-4 shadow-[inset_0_0_0_1px_var(--border-hairline)]">
          <div className="flex items-center justify-between mb-2.5">
            <div className="flex items-center gap-2 text-xs font-medium text-[#e8d5ce]">
              <FileJson className="w-4 h-4" strokeWidth={1.75} />
              <span>脱敏后仅同步数值 JSON</span>
            </div>
            <Badge variant="sky" className="font-mono tabular-nums">
              214 B
            </Badge>
          </div>
          <pre className="overflow-x-auto rounded-xl bg-zinc-900 p-3.5 font-mono text-[11px] leading-relaxed text-zinc-200">
            {EDGE_PRIVACY_PAYLOAD_SAMPLE}
          </pre>
        </div>
      </div>
    </Drawer>
  );
}
