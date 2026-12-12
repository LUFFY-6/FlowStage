"use client";

import React, { useEffect } from "react";
import { AlertTriangle, RotateCcw, Home } from "lucide-react";
import { DuotoneIcon } from "@/components/ui/duotone-icon";
import { Button } from "@/components/ui/button";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[FlowStage ErrorBoundary]", error);
  }, [error]);

  const isChunkError =
    /ChunkLoadError|Loading chunk|Failed to fetch dynamically imported module/i.test(
      error?.message || ""
    );

  const handleRecover = () => {
    if (isChunkError && typeof window !== "undefined") {
      window.location.reload();
      return;
    }
    reset();
  };

  return (
    <div className="min-h-[72vh] flex items-center justify-center px-4">
      <div className="max-w-md w-full rounded-3xl bg-[#131118]/92 border border-white/12 p-7 text-center space-y-5 shadow-2xl">
        <div className="flex justify-center">
          <DuotoneIcon icon={AlertTriangle} tone="amber" size="lg" />
        </div>
        <div className="space-y-1.5">
          <h2 className="text-lg font-semibold text-white">
            页面渲染遇到临时异常
          </h2>
          <p className="text-xs text-fg-secondary leading-relaxed">
            {isChunkError
              ? "检测到网站刚刚更新了前端资源，点击下方按钮刷新即可恢复正常。"
              : "你的简历、作品与知识库均已安全保存在本地浏览器中，点击下方按钮即可立即恢复。"}
          </p>
          {error?.message && (
            <p className="pt-1 font-mono text-[10.5px] text-white/45 break-all line-clamp-2">
              {error.message}
            </p>
          )}
        </div>
        <div className="flex items-center justify-center gap-2.5 pt-1">
          <Button size="sm" variant="default" onClick={handleRecover}>
            <RotateCcw className="w-3.5 h-3.5" />
            <span>重新加载页面</span>
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              if (typeof window !== "undefined") {
                window.location.href = "/workspace";
              }
            }}
          >
            <Home className="w-3.5 h-3.5 text-[#e8d5ce]" />
            <span>返回工作台</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
