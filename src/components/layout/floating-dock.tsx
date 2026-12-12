"use client";

import React, { useMemo } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  FileText,
  Presentation,
  Radio,
  LineChart,
  BriefcaseBusiness,
  Cpu,
} from "lucide-react";
import Dock from "@/components/ui/react-bits/Dock";
import { useFlowStage } from "@/lib/flowstage-store";

export function FloatingDock() {
  const pathname = usePathname();
  const router = useRouter();
  const { setAiConfigOpen, allReplaySessions, works } = useFlowStage();

  const hidden = pathname === "/" || pathname === "/login";

  const items = useMemo(
    () => [
      {
        icon: <LayoutDashboard className="w-5 h-5" strokeWidth={1.75} />,
        label: "个人工作台",
        active: pathname === "/workspace",
        onClick: () => router.push("/workspace"),
      },
      {
        icon: <FileText className="w-5 h-5" strokeWidth={1.75} />,
        label: "简历工坊 (50 模板)",
        active: pathname === "/resume",
        onClick: () => router.push("/resume"),
      },
      {
        icon: <Presentation className="w-5 h-5" strokeWidth={1.75} />,
        label: "PPT 工坊 (108 模板)",
        active: pathname === "/ppt",
        onClick: () => router.push("/ppt"),
      },
      {
        icon: <Radio className="w-5 h-5" strokeWidth={1.75} />,
        label: "演练舞台",
        active: pathname === "/studio",
        badge: works.length > 0 ? works.length : undefined,
        onClick: () => router.push("/studio"),
      },
      {
        icon: <LineChart className="w-5 h-5" strokeWidth={1.75} />,
        label: "复盘档案",
        active: pathname === "/replay",
        badge: allReplaySessions.length > 0 ? allReplaySessions.length : undefined,
        onClick: () => router.push("/replay"),
      },
      {
        icon: <BriefcaseBusiness className="w-5 h-5" strokeWidth={1.75} />,
        label: "求职百宝箱",
        active: pathname === "/career",
        onClick: () => router.push("/career"),
      },
      { separator: true },
      {
        icon: <Cpu className="w-5 h-5 text-[#e8d5ce]" strokeWidth={1.75} />,
        label: "AI 推理引擎配置",
        onClick: () => setAiConfigOpen(true),
      },
    ],
    [pathname, router, setAiConfigOpen, allReplaySessions.length, works.length]
  );

  if (hidden) return null;

  return (
    <div className="fixed bottom-3 inset-x-0 z-40 pointer-events-none flex justify-center no-print">
      <div className="pointer-events-auto">
        <Dock
          items={items}
          position="bottom"
          theme="dark"
          baseItemSize={44}
          magnification={64}
          distance={160}
          panelHeight={60}
          gap={8}
          roundness={0.55}
          accentColor="#e8d5ce"
          badgeColor="#d4969e"
          bounce
        />
      </div>
    </div>
  );
}
