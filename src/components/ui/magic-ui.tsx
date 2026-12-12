"use client";

import React from "react";
import { cn } from "@/lib/utils";

/**
 * Magic UI - BorderBeam (MIT)
 * Animated traveling gradient beam along a rounded card border.
 */
export function BorderBeam({
  className,
  size = 180,
  duration = 9,
  colorFrom = "#ffffff",
  colorTo = "#d4969e",
  delay = 0,
}: {
  className?: string;
  size?: number;
  duration?: number;
  colorFrom?: string;
  colorTo?: string;
  delay?: number;
}) {
  return (
    <div
      aria-hidden="true"
      style={
        {
          "--size": `${size}px`,
          "--duration": `${duration}s`,
          "--color-from": colorFrom,
          "--color-to": colorTo,
          "--delay": `-${delay}s`,
        } as React.CSSProperties
      }
      className={cn(
        "pointer-events-none absolute inset-0 rounded-[inherit] [border:1.5px_solid_transparent]",
        "[mask-clip:padding-box,border-box] [mask-composite:intersect] [mask-image:linear-gradient(transparent,transparent),linear-gradient(#000,#000)]",
        "after:absolute after:aspect-square after:w-[var(--size)] after:animate-[border-beam_var(--duration)_linear_infinite] after:[animation-delay:var(--delay)]",
        "after:[background:linear-gradient(to_left,var(--color-from),var(--color-to),transparent)] after:[offset-anchor:90%_50%] after:[offset-path:rect(0_auto_auto_0_round_var(--size))]",
        className
      )}
    />
  );
}

/**
 * Magic UI - Marquee (MIT)
 * Infinite smooth scrolling ticker with pause-on-hover and edge fade.
 */
export function Marquee({
  className,
  reverse = false,
  pauseOnHover = true,
  children,
}: {
  className?: string;
  reverse?: boolean;
  pauseOnHover?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "group relative flex overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]",
        className
      )}
    >
      <div
        className={cn(
          "flex shrink-0 items-center gap-3 py-1 animate-[marquee_28s_linear_infinite]",
          reverse && "[animation-direction:reverse]",
          pauseOnHover && "group-hover:[animation-play-state:paused]"
        )}
      >
        {children}
      </div>
      <div
        aria-hidden="true"
        className={cn(
          "flex shrink-0 items-center gap-3 py-1 ml-3 animate-[marquee_28s_linear_infinite]",
          reverse && "[animation-direction:reverse]",
          pauseOnHover && "group-hover:[animation-play-state:paused]"
        )}
      >
        {children}
      </div>
    </div>
  );
}

/**
 * Magic UI - OrbitingCircles (MIT)
 * Synchronized concentric circular orbiting interactive nodes.
 */
export function OrbitingCircles({
  className,
  children,
  reverse = false,
  duration = 22,
  delay = 0,
  radius = 68,
  path = true,
}: {
  className?: string;
  children?: React.ReactNode;
  reverse?: boolean;
  duration?: number;
  delay?: number;
  radius?: number;
  path?: boolean;
}) {
  return (
    <>
      {path && (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          version="1.1"
          className="pointer-events-none absolute inset-0 size-full"
        >
          <circle
            className="stroke-white/[0.12] stroke-1"
            cx="50%"
            cy="50%"
            r={radius}
            fill="none"
            strokeDasharray="3 4"
          />
        </svg>
      )}
      <div
        style={
          {
            "--duration": `${duration}s`,
            "--radius": `${radius}px`,
            "--delay": `-${delay}s`,
          } as React.CSSProperties
        }
        className={cn(
          "absolute flex size-9 items-center justify-center rounded-full border border-white/20 bg-[#1d1920]/95 text-white shadow-[0_6px_18px_rgba(0,0,0,0.45)] animate-[orbit_var(--duration)_linear_infinite] [animation-delay:var(--delay)]",
          reverse && "[animation-direction:reverse]",
          className
        )}
      >
        {children}
      </div>
    </>
  );
}
