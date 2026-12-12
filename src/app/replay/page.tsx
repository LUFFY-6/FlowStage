import React from "react";
import dynamic from "next/dynamic";

const ReplayDashboard = dynamic(
  () =>
    import("@/components/features/replay/replay-dashboard").then(
      (m) => m.ReplayDashboard
    ),
  {
    loading: () => (
      <div className="mx-auto max-w-[1440px] px-4 py-14 text-center font-mono text-xs text-zinc-400">
        正在按需加载多轨量化复盘档案与 G-Eval 雷达视图…
      </div>
    ),
  }
);

export default function ReplayPage() {
  return <ReplayDashboard />;
}
