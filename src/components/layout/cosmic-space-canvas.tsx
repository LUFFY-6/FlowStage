"use client";

import React, { useEffect, useRef } from "react";

interface CosmicSpaceCanvasProps {
  /** "hero" for homepage; "ambient" for inner workspace/track pages */
  variant?: "hero" | "ambient";
  /** Optional route pathname to subtly tint ambient Milky Way hue */
  routePath?: string;
  /** Pause motion (synced with homepage Pause toggle) */
  paused?: boolean;
  className?: string;
}

interface StarParticle {
  x: number; // normalized 0..1
  y: number; // normalized 0..1
  z: number; // 0 = far, 1 = mid, 2 = near bokeh
  r: number;
  vx: number;
  vy: number;
  baseAlpha: number;
  twinkleSpeed: number;
  twinklePhase: number;
  color: string;
  flare: boolean;
}

interface ShootingStar {
  x: number;
  y: number;
  vx: number;
  vy: number;
  len: number;
  life: number;
  maxLife: number;
}

const STAR_COLORS = [
  "205, 228, 255", // O/B icy blue-white
  "245, 248, 255", // A pure diamond white
  "246, 224, 170", // G champagne-gold
  "240, 198, 152", // K warm amber
  "216, 228, 248", // F silver-blue
  "224, 212, 252", // pale cosmic lavender
];

function getAmbientNebulaTint(routePath?: string): {
  primary: string;
  secondary: string;
  warm: string;
} {
  if (!routePath) {
    return {
      primary: "78, 124, 204",
      secondary: "106, 86, 176",
      warm: "230, 194, 130",
    };
  }
  if (routePath.startsWith("/resume") || routePath.startsWith("/templates")) {
    return {
      primary: "86, 132, 204",
      secondary: "84, 102, 168",
      warm: "218, 206, 176",
    };
  }
  if (routePath.startsWith("/ppt")) {
    return {
      primary: "104, 106, 186",
      secondary: "148, 108, 96",
      warm: "238, 200, 136",
    };
  }
  if (routePath.startsWith("/studio")) {
    return {
      primary: "64, 104, 182",
      secondary: "78, 86, 156",
      warm: "210, 188, 146",
    };
  }
  if (routePath.startsWith("/replay")) {
    return {
      primary: "66, 142, 168",
      secondary: "86, 98, 168",
      warm: "224, 196, 138",
    };
  }
  return {
    primary: "78, 124, 204",
    secondary: "104, 88, 174",
    warm: "232, 196, 132",
  };
}

function seededRand(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Box-Muller Gaussian random centered at 0 (stdDev = 1) for realistic Milky Way star density */
function gaussianRand(rand: () => number): number {
  const u = Math.max(1e-6, rand());
  const v = rand();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

/** Curved S-shaped galactic spine y(x) sweeping bottom-left -> top-right */
function milkyWaySpineY(nx: number): number {
  return 0.84 - nx * 0.68 + Math.sin(nx * Math.PI * 1.45 - 0.35) * 0.075;
}

export function CosmicSpaceCanvas({
  variant = "hero",
  routePath,
  paused = false,
  className = "",
}: CosmicSpaceCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const isHero = variant === "hero";
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const tint = getAmbientNebulaTint(routePath);
    const rand = seededRand(isHero ? 20261207 : 20261209);

    // Offscreen cached Milky Way sky (baked on resize for smooth 60fps with 1000+ stars)
    const skyCanvas = document.createElement("canvas");
    const skyCtx = skyCanvas.getContext("2d");

    let W = 0;
    let H = 0;
    let dpr = 1;

    const paintStaticMilkyWay = () => {
      if (!skyCtx || !W || !H) return;
      skyCanvas.width = Math.round(W * dpr);
      skyCanvas.height = Math.round(H * dpr);
      skyCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // 1. Deep night-sky gradient
      const bg = skyCtx.createRadialGradient(
        W * 0.52,
        H * 0.48,
        Math.min(W, H) * 0.04,
        W * 0.5,
        H * 0.5,
        Math.max(W, H) * 0.88
      );
      bg.addColorStop(0, "#0b1224");
      bg.addColorStop(0.5, "#060b17");
      bg.addColorStop(1, "#03050b");
      skyCtx.fillStyle = bg;
      skyCtx.fillRect(0, 0, W, H);

      // 2. Sweeping Milky Way luminous nebula river along the galactic spine
      const strength = isHero ? 1.15 : 1.08;
      skyCtx.save();
      skyCtx.globalCompositeOperation = "screen";

      // Paint 14 overlapping galactic cloud puffs along the spine for organic real-Milky-Way structure
      const cloudRand = seededRand(77419);
      for (let i = 0; i < 14; i++) {
        const nx = i / 13;
        const ny = milkyWaySpineY(nx) + (cloudRand() - 0.5) * 0.08;
        const cx = nx * W;
        const cy = ny * H;
        const rx = W * (0.18 + cloudRand() * 0.16);
        const ry = H * (0.12 + cloudRand() * 0.1);
        const rot = -0.52 + (cloudRand() - 0.5) * 0.25;
        const isCore = i >= 5 && i <= 8;
        const rgb = isCore
          ? i % 2 === 0
            ? tint.warm
            : tint.secondary
          : i % 2 === 0
          ? tint.primary
          : tint.secondary;
        const alpha = (isCore ? 0.14 : 0.11) * strength;

        skyCtx.save();
        skyCtx.translate(cx, cy);
        skyCtx.rotate(rot);
        skyCtx.scale(1, ry / Math.max(1, rx));
        const g = skyCtx.createRadialGradient(0, 0, 0, 0, 0, rx);
        g.addColorStop(0, `rgba(${rgb}, ${alpha})`);
        g.addColorStop(0.45, `rgba(${rgb}, ${alpha * 0.45})`);
        g.addColorStop(1, `rgba(${rgb}, 0)`);
        skyCtx.fillStyle = g;
        skyCtx.beginPath();
        skyCtx.arc(0, 0, rx, 0, Math.PI * 2);
        skyCtx.fill();
        skyCtx.restore();
      }

      // Bright galactic core mist glow near center-right
      const coreG = skyCtx.createRadialGradient(
        W * 0.56,
        H * 0.46,
        0,
        W * 0.56,
        H * 0.46,
        Math.min(W, H) * 0.42
      );
      coreG.addColorStop(0, `rgba(${tint.warm}, ${0.12 * strength})`);
      coreG.addColorStop(0.42, `rgba(${tint.primary}, ${0.09 * strength})`);
      coreG.addColorStop(1, "rgba(0,0,0,0)");
      skyCtx.fillStyle = coreG;
      skyCtx.fillRect(0, 0, W, H);
      skyCtx.restore();

      // 3. Subtle dark cosmic dust rift carving depth through the Milky Way spine
      skyCtx.save();
      for (let i = 0; i < 6; i++) {
        const nx = 0.16 + i * 0.135;
        const ny = milkyWaySpineY(nx) + (i % 2 === 0 ? -0.025 : 0.02);
        const rx = W * 0.14;
        const ry = H * 0.048;
        skyCtx.save();
        skyCtx.translate(nx * W, ny * H);
        skyCtx.rotate(-0.56);
        skyCtx.scale(1, ry / Math.max(1, rx));
        const dg = skyCtx.createRadialGradient(0, 0, 0, 0, 0, rx);
        dg.addColorStop(0, "rgba(3, 5, 11, 0.34)");
        dg.addColorStop(1, "rgba(3, 5, 11, 0)");
        skyCtx.fillStyle = dg;
        skyCtx.beginPath();
        skyCtx.arc(0, 0, rx, 0, Math.PI * 2);
        skyCtx.fill();
        skyCtx.restore();
      }
      skyCtx.restore();

      // 4. Dense Milky Way star-river: 950 baked micro-stars hugging the galactic spine + deep sky
      const dustRand = seededRand(99173);
      const microCount = isHero ? 1050 : 900;
      for (let i = 0; i < microCount; i++) {
        const inBand = i < microCount * 0.78;
        const sx = dustRand();
        let sy: number;
        if (inBand) {
          const spread = 0.125 + Math.abs(sx - 0.5) * 0.07;
          sy = milkyWaySpineY(sx) + gaussianRand(dustRand) * spread;
        } else {
          sy = dustRand();
        }
        if (sy < 0 || sy > 1) continue;
        const r = inBand ? 0.35 + dustRand() * 0.95 : 0.35 + dustRand() * 0.7;
        const a = (inBand ? 0.18 + dustRand() * 0.54 : 0.14 + dustRand() * 0.36);
        const col = STAR_COLORS[Math.floor(dustRand() * STAR_COLORS.length)];
        skyCtx.fillStyle = `rgba(${col}, ${a})`;
        skyCtx.beginPath();
        skyCtx.arc(sx * W, sy * H, r, 0, Math.PI * 2);
        skyCtx.fill();
      }
    };

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = canvas.clientWidth || window.innerWidth;
      H = canvas.clientHeight || window.innerHeight;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      paintStaticMilkyWay();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    // 5. Dense 3-layer LIVE twinkling & drifting Milky Way particles (380+ on both hero and ambient!)
    const farCount = isHero ? 260 : 220;
    const midCount = isHero ? 110 : 90;
    const nearCount = isHero ? 36 : 28;

    const particles: StarParticle[] = [];

    for (let i = 0; i < farCount; i++) {
      const inBand = i < farCount * 0.72;
      const nx = rand();
      const ny = inBand
        ? Math.max(0.01, Math.min(0.99, milkyWaySpineY(nx) + gaussianRand(rand) * 0.15))
        : rand();
      const bright = rand() > 0.91;
      particles.push({
        x: nx,
        y: ny,
        z: 0,
        r: bright ? 1.4 + rand() * 0.85 : 0.65 + rand() * 0.95,
        vx: 0.000014 + rand() * 0.000018,
        vy: -0.00001 - rand() * 0.000014,
        baseAlpha: bright ? 0.72 + rand() * 0.25 : 0.34 + rand() * 0.44,
        twinkleSpeed: 0.75 + rand() * 2.1,
        twinklePhase: rand() * Math.PI * 2,
        color: STAR_COLORS[Math.floor(rand() * STAR_COLORS.length)],
        flare: bright,
      });
    }

    for (let i = 0; i < midCount; i++) {
      const inBand = i < midCount * 0.7;
      const nx = rand();
      const ny = inBand
        ? Math.max(0.02, Math.min(0.98, milkyWaySpineY(nx) + gaussianRand(rand) * 0.18))
        : rand();
      particles.push({
        x: nx,
        y: ny,
        z: 1,
        r: 1.15 + rand() * 1.45,
        vx: 0.000032 + (rand() - 0.3) * 0.000035,
        vy: -0.000024 - rand() * 0.00003,
        baseAlpha: 0.28 + rand() * 0.38,
        twinkleSpeed: 0.45 + rand() * 1.25,
        twinklePhase: rand() * Math.PI * 2,
        color: STAR_COLORS[Math.floor(rand() * STAR_COLORS.length)],
        flare: false,
      });
    }

    for (let i = 0; i < nearCount; i++) {
      particles.push({
        x: rand(),
        y: rand(),
        z: 2,
        r: 2.4 + rand() * 3.8,
        vx: 0.00006 + (rand() - 0.3) * 0.00006,
        vy: -0.000045 - rand() * 0.00005,
        baseAlpha: 0.16 + rand() * 0.24,
        twinkleSpeed: 0.32 + rand() * 0.7,
        twinklePhase: rand() * Math.PI * 2,
        color: i % 3 === 0 ? "246, 224, 170" : "205, 228, 255",
        flare: false,
      });
    }

    // Smooth mouse parallax camera
    const mouse = { tx: 0, ty: 0, x: 0, y: 0 };
    const onPointerMove = (e: PointerEvent) => {
      if (!W || !H) return;
      mouse.tx = (e.clientX / W - 0.5) * 2;
      mouse.ty = (e.clientY / H - 0.5) * 2;
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    let meteor: ShootingStar | null = null;
    let nextMeteorAt = performance.now() + 4500;
    let raf = 0;
    let last = performance.now();
    let elapsed = 0;

    const render = (now: number) => {
      raf = requestAnimationFrame(render);
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
      last = now;

      if (!pausedRef.current && !reduced) {
        elapsed += dt;
      }

      const lerpFactor = Math.min(1, dt * 3.0);
      mouse.x += (mouse.tx - mouse.x) * lerpFactor;
      mouse.y += (mouse.ty - mouse.y) * lerpFactor;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.drawImage(skyCanvas, 0, 0, W, H);

      const parallaxAmp = isHero ? [6, 18, 38] : [4, 12, 24];
      for (const p of particles) {
        if (!pausedRef.current && !reduced) {
          p.x = (p.x + p.vx * (dt * 60) + 1) % 1;
          p.y = (p.y + p.vy * (dt * 60) + 1) % 1;
        }
        const amp = parallaxAmp[p.z];
        const px = p.x * W - mouse.x * amp;
        const py = p.y * H - mouse.y * amp;
        const twinkle = reduced
          ? 1
          : 0.65 + 0.35 * Math.sin(elapsed * p.twinkleSpeed + p.twinklePhase);
        const alpha = p.baseAlpha * twinkle;

        if (p.z === 2) {
          const grad = ctx.createRadialGradient(px, py, 0, px, py, p.r * 2.5);
          grad.addColorStop(0, `rgba(${p.color}, ${alpha})`);
          grad.addColorStop(0.45, `rgba(${p.color}, ${alpha * 0.38})`);
          grad.addColorStop(1, `rgba(${p.color}, 0)`);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(px, py, p.r * 2.5, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.z === 1) {
          const grad = ctx.createRadialGradient(px, py, 0, px, py, p.r * 2.2);
          grad.addColorStop(0, `rgba(${p.color}, ${alpha})`);
          grad.addColorStop(1, `rgba(${p.color}, 0)`);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(px, py, p.r * 2.2, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = `rgba(${p.color}, ${alpha})`;
          ctx.beginPath();
          ctx.arc(px, py, p.r, 0, Math.PI * 2);
          ctx.fill();

          if (p.flare) {
            const fl = p.r * 4.5;
            ctx.strokeStyle = `rgba(${p.color}, ${alpha * 0.4})`;
            ctx.lineWidth = 0.7;
            ctx.beginPath();
            ctx.moveTo(px - fl, py);
            ctx.lineTo(px + fl, py);
            ctx.moveTo(px, py - fl);
            ctx.lineTo(px, py + fl);
            ctx.stroke();
          }
        }
      }

      // Occasional delicate distant shooting star
      if (!pausedRef.current && !reduced) {
        if (!meteor && now >= nextMeteorAt) {
          const startX = W * (0.15 + Math.random() * 0.65);
          const startY = H * (0.05 + Math.random() * 0.3);
          const angle = Math.PI * 0.19 + Math.random() * 0.14;
          const speed = 520 + Math.random() * 240;
          meteor = {
            x: startX,
            y: startY,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            len: 80 + Math.random() * 60,
            life: 0,
            maxLife: 0.7 + Math.random() * 0.35,
          };
          nextMeteorAt = now + (isHero ? 12000 : 18000) + Math.random() * 9000;
        }
        if (meteor) {
          meteor.life += dt;
          meteor.x += meteor.vx * dt;
          meteor.y += meteor.vy * dt;
          const prog = meteor.life / meteor.maxLife;
          if (prog >= 1) {
            meteor = null;
          } else {
            const fade = Math.sin(prog * Math.PI);
            const norm = Math.hypot(meteor.vx, meteor.vy) || 1;
            const tx = meteor.x - (meteor.vx / norm) * meteor.len;
            const ty = meteor.y - (meteor.vy / norm) * meteor.len;
            const g = ctx.createLinearGradient(tx, ty, meteor.x, meteor.y);
            g.addColorStop(0, "rgba(230, 207, 152, 0)");
            g.addColorStop(0.68, `rgba(230, 207, 152, ${0.32 * fade})`);
            g.addColorStop(1, `rgba(255, 252, 240, ${0.78 * fade})`);
            ctx.strokeStyle = g;
            ctx.lineWidth = 1.25;
            ctx.beginPath();
            ctx.moveTo(tx, ty);
            ctx.lineTo(meteor.x, meteor.y);
            ctx.stroke();
          }
        }
      }
    };

    raf = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
    };
  }, [variant, routePath]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 h-full w-full ${className}`}
    />
  );
}
