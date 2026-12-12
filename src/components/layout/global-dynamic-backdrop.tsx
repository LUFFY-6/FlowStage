"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { RouteReactiveBackdrop } from "@/components/layout/route-reactive-backdrop";

export function GlobalDynamicBackdrop() {
  const pathname = usePathname();

  if (pathname === "/" || pathname === "/login") {
    return null;
  }

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden no-print">
      <RouteReactiveBackdrop />
    </div>
  );
}
