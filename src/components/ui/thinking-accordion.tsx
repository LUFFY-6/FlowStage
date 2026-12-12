"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { BrainCircuit, ChevronDown, CheckCircle2, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface ThinkingAccordionProps {
  title?: string;
  steps: string[];
  isThinking?: boolean;
  durationText?: string;
  defaultOpen?: boolean;
  className?: string;
}

export function ThinkingAccordion({
  title = "AI 推理链",
  steps,
  isThinking = false,
  durationText = "1.4s",
  defaultOpen = false,
  className,
}: ThinkingAccordionProps) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div
      className={cn(
        "rounded-2xl bg-sky-500/[0.06] shadow-[inset_0_0_0_1px_rgba(56,189,248,0.18)] overflow-hidden",
        className
      )}
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between px-4 py-2.5 text-left transition-colors hover:bg-sky-500/[0.05] cursor-pointer"
      >
        <div className="flex items-center gap-2 min-w-0">
          {isThinking ? (
            <Loader2
              className="w-4 h-4 text-sky-500 dark:text-sky-400 animate-spin shrink-0"
              strokeWidth={1.75}
            />
          ) : (
            <BrainCircuit
              className="w-4 h-4 text-sky-500 dark:text-sky-400 shrink-0"
              strokeWidth={1.75}
            />
          )}
          <span className="text-xs font-medium text-sky-800 dark:text-sky-200 truncate">
            {isThinking ? "语义重构中..." : title}
          </span>
          <span className="font-mono tabular-nums text-[11px] text-sky-600 dark:text-sky-300/80 px-1.5 py-0.5 rounded-full bg-sky-500/10">
            {durationText}
          </span>
        </div>
        <ChevronDown
          className={cn(
            "w-4 h-4 text-fg-muted transition-transform duration-200 shrink-0",
            open && "rotate-180"
          )}
          strokeWidth={1.75}
        />
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="border-t border-sky-500/12"
          >
            <ul className="space-y-2 px-4 py-3">
              {steps.map((step, index) => (
                <li
                  key={index}
                  className="flex items-start gap-2 text-xs text-fg-secondary leading-relaxed"
                >
                  <CheckCircle2
                    className="w-4 h-4 text-emerald-500 dark:text-emerald-400 shrink-0 mt-0.5"
                    strokeWidth={1.75}
                  />
                  <span>{step}</span>
                </li>
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
