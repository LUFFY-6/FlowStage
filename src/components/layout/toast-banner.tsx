"use client";

import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { CheckCircle2 } from "lucide-react";
import { useFlowStageToast } from "@/lib/flowstage-store";

export function ToastBanner() {
  const sampleToast = useFlowStageToast();

  return (
    <AnimatePresence>
      {sampleToast && (
        <motion.div
          initial={{ opacity: 0, y: 18, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 10, scale: 0.96 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          className="soft-card fixed bottom-6 right-6 z-50 flex items-center gap-2.5 rounded-full px-4 py-2.5 text-xs font-medium text-fg no-print"
        >
          <CheckCircle2
            className="w-4 h-4 text-[#e8d5ce] shrink-0"
            strokeWidth={1.75}
          />
          <span>{sampleToast}</span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
