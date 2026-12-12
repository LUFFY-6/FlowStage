import React, { Suspense } from "react";
import { NeuralOrbLanding } from "@/components/features/home/neural-orb-landing";

export default function HomePage() {
  return (
    <Suspense fallback={<div className="fixed inset-0 bg-[#06070b]" />}>
      <NeuralOrbLanding />
    </Suspense>
  );
}
