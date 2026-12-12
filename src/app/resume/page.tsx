import React, { Suspense } from "react";
import { ResumeWorkshop } from "@/components/features/resume/resume-workshop";

export default function ResumePage() {
  return (
    <Suspense fallback={<div className="min-h-[60vh]" />}>
      <ResumeWorkshop />
    </Suspense>
  );
}
