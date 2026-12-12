import React from "react";
import dynamic from "next/dynamic";

const PptStudio = dynamic(
  () => import("@/components/features/ppt/ppt-studio").then((m) => m.PptStudio),
  {
    loading: () => (
      <div className="mx-auto max-w-[1440px] px-4 py-14 text-center font-mono text-xs text-zinc-400">
        正在按需加载 PPT 16:9 共创画布与原生蓝图引擎…
      </div>
    ),
  }
);

export default function PptPage() {
  return <PptStudio />;
}
