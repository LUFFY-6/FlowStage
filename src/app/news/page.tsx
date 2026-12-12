import React, { Suspense } from "react";
import { LiveNewsHub } from "@/components/features/news/live-news-hub";
import { SiteFooter } from "@/components/layout/site-footer";

export default function LiveNewsPage() {
  return (
    <div className="mx-auto max-w-[1580px]">
      <Suspense
        fallback={
          <div className="mx-auto max-w-[1440px] px-6 py-16 text-center text-sm text-fg-muted">
            正在加载实时资讯频道…
          </div>
        }
      >
        <LiveNewsHub />
      </Suspense>
      <SiteFooter />
    </div>
  );
}
