"use client";

import React, { useEffect, useRef, useState } from "react";

interface FluidVideoCanvasProps {
  dimmed?: boolean;
  showVideo?: boolean;
}

export function FluidVideoCanvas({
  dimmed = false,
  showVideo = true,
}: FluidVideoCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [videoReady, setVideoReady] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let t = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener("resize", resize);

    const render = () => {
      t += 0.008;
      ctx.clearRect(0, 0, width, height);

      const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
      bgGrad.addColorStop(0, "#3b3544");
      bgGrad.addColorStop(0.42, "#593b44");
      bgGrad.addColorStop(0.76, "#1f1419");
      bgGrad.addColorStop(1, "#080608");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      ctx.save();
      ctx.globalCompositeOperation = "screen";
      const duneGlow = ctx.createRadialGradient(
        width * (0.5 + Math.sin(t) * 0.1),
        height * 0.36,
        20,
        width * 0.5,
        height * 0.42,
        Math.max(width, height) * 0.55
      );
      duneGlow.addColorStop(0, "rgba(224,186,192,0.22)");
      duneGlow.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = duneGlow;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();

      animId = window.requestAnimationFrame(render);
    };

    animId = window.requestAnimationFrame(render);
    return () => {
      window.cancelAnimationFrame(animId);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      <canvas ref={canvasRef} className="block h-full w-full" />

      {showVideo && (
        <video
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          onLoadedData={() => setVideoReady(true)}
          onCanPlay={() => setVideoReady(true)}
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${
            videoReady ? (dimmed ? "opacity-82" : "opacity-100") : "opacity-0"
          }`}
        >
          <source src="/media/bg-flow.mp4" type="video/mp4" />
        </video>
      )}

      {dimmed && (
        <div className="absolute inset-0 bg-gradient-to-b from-[#120e14]/46 via-[#120e14]/54 to-[#080609]/72" />
      )}
    </div>
  );
}
