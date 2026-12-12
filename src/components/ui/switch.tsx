"use client";

import React from "react";
import { cn } from "@/lib/utils";

interface SwitchProps {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  label?: string;
  className?: string;
}

export function Switch({
  checked,
  onCheckedChange,
  label,
  className,
}: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onCheckedChange(!checked)}
      className={cn(
        "inline-flex items-center gap-2 cursor-pointer select-none",
        className
      )}
    >
      <span
        className={cn(
          "relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors duration-300",
          checked
            ? "bg-emerald-500 shadow-[inset_0_1px_1px_rgba(0,0,0,0.1)]"
            : "bg-zinc-900/12 dark:bg-white/14"
        )}
      >
        <span
          className={cn(
            "inline-block h-4 w-4 rounded-full bg-white shadow-sm transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
            checked ? "translate-x-4.5" : "translate-x-0.5"
          )}
        />
      </span>
      {label ? (
        <span className="text-xs font-medium text-fg-secondary">{label}</span>
      ) : null}
    </button>
  );
}
