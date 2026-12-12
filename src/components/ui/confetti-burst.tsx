"use client";

/**
 * Lightweight, zero-dependency Champagne-Gold & Pearl Canvas Confetti burst
 * triggered on milestones (e.g. moving a job card into "已获 Offer").
 */
export function fireOfferConfetti() {
  if (typeof window === "undefined") return;
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;

  const canvas = document.createElement("canvas");
  canvas.style.position = "fixed";
  canvas.style.inset = "0";
  canvas.style.width = "100vw";
  canvas.style.height = "100vh";
  canvas.style.pointerEvents = "none";
  canvas.style.zIndex = "9999";
  document.body.appendChild(canvas);

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = window.innerWidth;
  const h = window.innerHeight;
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    canvas.remove();
    return;
  }
  ctx.scale(dpr, dpr);

  const colors = ["#ffffff", "#e8d5ce", "#d4969e", "#f5d7a1", "#c5b3e6"];
  const particles = Array.from({ length: 95 }, (_, idx) => {
    const fromLeft = idx % 2 === 0;
    const angle = fromLeft
      ? -Math.PI * (0.22 + Math.random() * 0.25)
      : -Math.PI * (0.53 + Math.random() * 0.25);
    const speed = 11 + Math.random() * 14;
    return {
      x: fromLeft ? w * 0.22 : w * 0.78,
      y: h * 0.65,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      sizeW: 6 + Math.random() * 6,
      sizeH: 4 + Math.random() * 4,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.25,
      tilt: Math.random() * Math.PI,
      vTilt: 0.08 + Math.random() * 0.12,
      color: colors[idx % colors.length],
      alpha: 1,
    };
  });

  let frame = 0;
  const tick = () => {
    frame++;
    ctx.clearRect(0, 0, w, h);
    let alive = false;

    for (const p of particles) {
      p.vy += 0.34;
      p.vx *= 0.985;
      p.vy *= 0.99;
      p.x += p.vx;
      p.y += p.vy;
      p.rot += p.vRot;
      p.tilt += p.vTilt;
      if (frame > 65) p.alpha = Math.max(0, p.alpha - 0.024);

      if (p.alpha > 0.01 && p.y < h + 40) {
        alive = true;
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.scale(1, Math.cos(p.tilt));
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.sizeW / 2, -p.sizeH / 2, p.sizeW, p.sizeH);
        ctx.restore();
      }
    }

    if (alive && frame < 150) {
      requestAnimationFrame(tick);
    } else {
      canvas.remove();
    }
  };

  requestAnimationFrame(tick);
}
