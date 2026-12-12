import React, { Suspense } from "react";
import dynamic from "next/dynamic";

const StudioStage = dynamic(
  () =>
    import("@/components/features/studio/studio-stage").then(
      (m) => m.StudioStage
    ),
  {
    loading: () => (
      <div className="mx-auto max-w-[1440px] px-4 py-14 text-center font-mono text-xs text-zinc-400">
        正在按需加载端侧 MediaPipe 多模态演练舞台…
      </div>
    ),
  }
);

export default function StudioPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1440px] px-4 py-12 text-center font-mono text-xs text-zinc-500">
          正在初始化端侧遥测演播室...
        </div>
      }
    >
      <StudioStage />
    </Suspense>
  );
}
