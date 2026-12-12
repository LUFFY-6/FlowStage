"use client";

import React, { useEffect } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

interface DrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  className?: string;
}

export function Drawer({
  open,
  onClose,
  title,
  subtitle,
  children,
  className,
}: DrawerProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex justify-end p-3 sm:p-4 no-print">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/35 dark:bg-black/65 backdrop-blur-sm"
          />
          <motion.aside
            initial={{ x: "104%", opacity: 0.8 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: "104%", opacity: 0.8 }}
            transition={{ type: "spring", damping: 32, stiffness: 320 }}
            className={cn(
              "soft-card relative z-10 flex h-full w-full max-w-md flex-col rounded-[28px] overflow-hidden",
              className
            )}
          >
            <div className="flex items-start justify-between gap-4 border-b border-black/[0.06] dark:border-white/[0.07] px-6 py-5">
              <div>
                <h2 className="text-base font-semibold text-fg">{title}</h2>
                {subtitle ? (
                  <p className="mt-1 text-xs text-fg-secondary">{subtitle}</p>
                ) : null}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="关闭抽屉"
                className="rounded-full p-1.5 text-fg-muted transition-colors hover:bg-black/[0.05] dark:hover:bg-white/[0.08] hover:text-fg cursor-pointer"
              >
                <X className="w-5 h-5" strokeWidth={1.75} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
