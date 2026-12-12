"use client";

import React, { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

/**
 * React Bits / Linear inspired Multi-Card Proximity Spotlight Bento Grid.
 * Moving the cursor anywhere inside MagicBentoGrid illuminates the borders
 * and subtle surface glow of ALL nearby MagicBentoCard children simultaneously!
 */
export function MagicBentoGrid({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const gridRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const grid = gridRef.current;
    if (!grid) return;

    const onMove = (e: PointerEvent) => {
      const cards = grid.querySelectorAll<HTMLElement>("[data-bento-card]");
      cards.forEach((card) => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty("--bx", `${e.clientX - rect.left}px`);
        card.style.setProperty("--by", `${e.clientY - rect.top}px`);
        card.style.setProperty("--bento-active", "1");
      });
    };

    const onLeave = () => {
      const cards = grid.querySelectorAll<HTMLElement>("[data-bento-card]");
      cards.forEach((card) => {
        card.style.setProperty("--bento-active", "0");
      });
    };

    grid.addEventListener("pointermove", onMove);
    grid.addEventListener("pointerleave", onLeave);
    return () => {
      grid.removeEventListener("pointermove", onMove);
      grid.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <div ref={gridRef} className={cn("relative", className)}>
      {children}
    </div>
  );
}

export function MagicBentoCard({
  children,
  className,
  onClick,
}: {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
}) {
  return (
    <div
      data-bento-card=""
      onClick={onClick}
      style={
        {
          "--bx": "-999px",
          "--by": "-999px",
          "--bento-active": 0,
        } as React.CSSProperties
      }
      className={cn(
        "relative overflow-hidden rounded-[22px] bg-gradient-to-br from-white/[0.08] via-[#131b2e]/42 to-[#070b15]/52 backdrop-blur-2xl backdrop-saturate-150 border border-white/[0.14] shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_18px_48px_rgba(0,0,0,0.42)] transition-all duration-300",
        onClick && "cursor-pointer hover:-translate-y-1 hover:border-[#e6cf98]/38",
        className
      )}
    >
      {/* Multi-card proximity border glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[22px] transition-opacity duration-300"
        style={{
          opacity: "var(--bento-active)",
          background:
            "radial-gradient(380px circle at var(--bx) var(--by), rgba(230, 207, 152, 0.48), rgba(172, 214, 232, 0.16) 44%, transparent 72%)",
          padding: "1.25px",
          WebkitMask:
            "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
          WebkitMaskComposite: "xor",
          maskComposite: "exclude",
        }}
      />
      {/* Subtle surface sheen */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: "var(--bento-active)",
          background:
            "radial-gradient(320px circle at var(--bx) var(--by), rgba(230, 207, 152, 0.10), transparent 70%)",
        }}
      />
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}
