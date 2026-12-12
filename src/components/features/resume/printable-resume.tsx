"use client";

import React from "react";
import { useFlowStage } from "@/lib/flowstage-store";
import { RenderedResumeSheet } from "@/components/features/resume/rendered-resume-sheet";

export function PrintableResume() {
  const { resume, activeTemplateId } = useFlowStage();

  return (
    <div className="hidden print-only bg-white">
      <RenderedResumeSheet profile={resume} templateId={activeTemplateId} />
    </div>
  );
}
