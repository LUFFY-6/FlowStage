import React, { Suspense } from "react";
import dynamic from "next/dynamic";

const DefenseLabShell = dynamic(
  () =>
    import("@/components/features/defense-lab/defense-lab-shell").then(
      (m) => m.DefenseLabShell
    ),
  {
    loading: () => (
      <div className="mx-auto max-w-[1560px] px-4 py-12 text-center font-mono text-xs text-[#a5a6a1]">
        正在按需加载证据驱动防穿帮实验室与三角色评委席…
      </div>
    ),
  }
);

export default function DefenseLabPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1560px] px-4 py-10 text-sm text-[#a5a6a1]">
          正在加载材料体检与证据追问工作台…
        </div>
      }
    >
      <DefenseLabShell />
    </Suspense>
  );
}
