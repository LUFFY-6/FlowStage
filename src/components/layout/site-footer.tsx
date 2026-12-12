"use client";

import React from "react";
import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mx-auto max-w-[1120px] px-4 pb-14 pt-6 no-print">
      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-black/[0.06] dark:border-white/[0.07] pt-8 text-xs text-fg-muted">
        <div className="flex items-center gap-2.5">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          <span className="font-medium text-fg-secondary">FlowStage</span>
          <span>·</span>
          <span>端侧隐私优先 AI 职业与答辩工作台</span>
        </div>

        <div className="flex flex-wrap items-center gap-6">
          <Link href="/resume" className="hover:text-fg transition-colors">
            简历工坊
          </Link>
          <Link href="/ppt" className="hover:text-fg transition-colors">
            PPT 工坊
          </Link>
          <Link href="/templates" className="hover:text-fg transition-colors">
            标杆范例
          </Link>
          <Link href="/studio" className="hover:text-fg transition-colors">
            演练舞台
          </Link>
          <Link href="/replay" className="hover:text-fg transition-colors">
            复盘中心
          </Link>
        </div>
      </div>
    </footer>
  );
}
