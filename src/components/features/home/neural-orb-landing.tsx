"use client";

import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Briefcase,
  Globe,
  GraduationCap,
  Landmark,
  Presentation,
  Sparkles,
  UserCheck,
  X,
} from "lucide-react";
import { useFlowStage, type WorkflowTrack } from "@/lib/flowstage-store";
import { CosmicSpaceCanvas } from "@/components/layout/cosmic-space-canvas";
import {
  FLOWSTAGE_BRANCH_ITEMS,
  FLOWSTAGE_MODULES,
  NEURAL_THEME,
  buildFlowStageNeuralGraph,
  type FlowStageBranchItem,
  type FlowStageModuleDef,
  type FlowStageNeuralGraph,
  type TrackId,
} from "./flowstage-neural-graph";
import "./neural-home.css";

/* -------------------------------------------------------------------------- */
/*  Helpers & Spring Physics (1:1 faithful to neural-creator-dashboard)       */
/* -------------------------------------------------------------------------- */

interface SpringState {
  x: number;
  v: number;
}

interface JellyLiveState {
  x: SpringState;
  y: SpringState;
  s: SpringState;
  o: SpringState;
  lo: SpringState;
  cur?: { x: number; y: number; s: number };
  label?: { x: number; y: number; w: number; h: number };
}

interface ItemLiveState {
  x: SpringState;
  y: SpringState;
  o: SpringState;
}

interface LiveContext {
  t0: number;
  time: number;
  stage: "hub" | "module" | "note";
  mod: TrackId | null;
  items: FlowStageBranchItem[];
  size: { w: number; h: number };
  reduced: boolean;
  paused: boolean;
  hover: TrackId | null;
  itemState: (ItemLiveState | null)[];
  fanStart: number;
  introSeen: boolean;
  orb: { x: number; y: number; s: number };
  springs: {
    dust: SpringState;
    orb: { x: SpringState; y: SpringState; s: SpringState; o: SpringState };
    jelly: Record<TrackId, JellyLiveState>;
  };
  syncVideo?: () => void;
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const sp = (x: number): SpringState => ({ x, v: 0 });

function spring(st: SpringState, target: number, dt: number, k = 62): number {
  const c = 2 * Math.sqrt(k);
  st.v += (-k * (st.x - target) - c * st.v) * dt;
  st.x += st.v * dt;
  return st.x;
}

const bez = (p0: number, p1: number, p2: number, p3: number, u: number) => {
  const m = 1 - u;
  return m * m * m * p0 + 3 * m * m * u * p1 + 3 * m * u * u * p2 + u * u * u * p3;
};

// 110 luminous dust particles drifting radially from the orb perimeter
const DUST = Array.from({ length: 110 }, (_, i) => ({
  a: i * 2.39996,
  v: 0.035 + (((i * 37) % 100) / 100) * 0.06,
  o: (i * 0.618034) % 1,
  w: (i % 2 ? 1 : -1) * (0.15 + (i % 7) * 0.05),
  s: 0.7 + (i % 5) * 0.32,
  b: 0.45 + (i % 3) * 0.25,
  c: NEURAL_THEME.dust[i % NEURAL_THEME.dust.length],
}));

// 100% Original Procedural 3D Geodesic Star-Core & Orbital Node Renderer
// Zero external video/image asset dependency — crisp 60fps Canvas 2D geometry with full commercial license compliance.
const PHI = (1 + Math.sqrt(5)) / 2;
const ICO_VERTS: [number, number, number][] = [
  [-1, PHI, 0], [1, PHI, 0], [-1, -PHI, 0], [1, -PHI, 0],
  [0, -1, PHI], [0, 1, PHI], [0, -1, -PHI], [0, 1, -PHI],
  [PHI, 0, -1], [PHI, 0, 1], [-PHI, 0, -1], [-PHI, 0, 1],
].map(([x, y, z]) => {
  const len = Math.hypot(x, y, z);
  return [x / len, y / len, z / len];
});

const ICO_EDGES: [number, number][] = (() => {
  const edges: [number, number][] = [];
  for (let i = 0; i < ICO_VERTS.length; i++) {
    for (let j = i + 1; j < ICO_VERTS.length; j++) {
      const d = Math.hypot(
        ICO_VERTS[i][0] - ICO_VERTS[j][0],
        ICO_VERTS[i][1] - ICO_VERTS[j][1],
        ICO_VERTS[i][2] - ICO_VERTS[j][2]
      );
      if (d < 1.15) edges.push([i, j]);
    }
  }
  return edges;
})();

interface VideoCanvasPair {
  video?: HTMLVideoElement | null;
  canvas?: HTMLCanvasElement | null;
  stamp?: number;
  ready?: boolean;
  accent?: string;
  isOrb?: boolean;
  seed?: number;
}

function paintProceduralStarNode(pair: VideoCanvasPair, t: number) {
  const { canvas } = pair;
  if (!canvas) return;
  const cw = canvas.clientWidth;
  const ch = canvas.clientHeight;
  if (!cw || !ch) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const W = Math.round(cw * dpr);
  const H = Math.round(ch * dpr);
  if (canvas.width !== W || canvas.height !== H) {
    canvas.width = W;
    canvas.height = H;
  }

  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.clearRect(0, 0, W, H);

  const cx = W * 0.5;
  const cy = H * 0.5;
  const R = Math.min(W, H) * (pair.isOrb ? 0.36 : 0.34);
  const accent = pair.accent || "#e6cf98";
  const phase = t + (pair.seed ?? 0) * 1.17;

  // Ambient inner nebula glow
  const glow = ctx.createRadialGradient(cx, cy, R * 0.08, cx, cy, R * 1.32);
  glow.addColorStop(0, pair.isOrb ? "rgba(245, 224, 172, 0.42)" : "rgba(230, 207, 152, 0.32)");
  glow.addColorStop(0.45, pair.isOrb ? "rgba(96, 165, 250, 0.16)" : "rgba(129, 140, 248, 0.14)");
  glow.addColorStop(1, "rgba(6, 8, 16, 0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, R * 1.32, 0, Math.PI * 2);
  ctx.fill();

  // Dual tilted orbital rings
  ctx.save();
  ctx.translate(cx, cy);
  const ringCount = pair.isOrb ? 3 : 2;
  for (let rIdx = 0; rIdx < ringCount; rIdx++) {
    ctx.save();
    ctx.rotate(phase * (0.22 + rIdx * 0.11) * (rIdx % 2 === 0 ? 1 : -1) + rIdx * 1.05);
    ctx.scale(1, 0.42 + rIdx * 0.14);
    ctx.beginPath();
    ctx.arc(0, 0, R * (1.02 + rIdx * 0.11), 0, Math.PI * 2);
    ctx.strokeStyle =
      rIdx === 0 ? "rgba(232, 213, 206, 0.42)" : "rgba(147, 197, 253, 0.28)";
    ctx.lineWidth = Math.max(1, dpr * (pair.isOrb ? 1.25 : 1));
    ctx.stroke();

    // Orbiting energy node on ring
    const orbAngle = phase * (0.9 + rIdx * 0.35);
    const ox = Math.cos(orbAngle) * R * (1.02 + rIdx * 0.11);
    const oy = Math.sin(orbAngle) * R * (1.02 + rIdx * 0.11);
    ctx.beginPath();
    ctx.arc(ox, oy, Math.max(2, dpr * (pair.isOrb ? 3 : 2.2)), 0, Math.PI * 2);
    ctx.fillStyle = accent;
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  // Rotating 3D geodesic wireframe (icosahedron)
  const ay = phase * (pair.isOrb ? 0.32 : 0.44);
  const ax = phase * (pair.isOrb ? 0.21 : 0.27);
  const cosY = Math.cos(ay);
  const sinY = Math.sin(ay);
  const cosX = Math.cos(ax);
  const sinX = Math.sin(ax);

  const proj = ICO_VERTS.map(([x0, y0, z0]) => {
    const x1 = x0 * cosY - z0 * sinY;
    const z1 = x0 * sinY + z0 * cosY;
    const y2 = y0 * cosX - z1 * sinX;
    const z2 = y0 * sinX + z1 * cosX;
    const persp = 2.6 / (2.6 - z2 * 0.72);
    return {
      x: cx + x1 * R * 0.86 * persp,
      y: cy + y2 * R * 0.86 * persp,
      z: z2,
    };
  });

  ctx.lineWidth = Math.max(0.8, dpr * (pair.isOrb ? 1.15 : 0.9));
  for (const [i, j] of ICO_EDGES) {
    const p1 = proj[i];
    const p2 = proj[j];
    const depthAlpha = clamp(0.18 + ((p1.z + p2.z + 2) / 4) * 0.56, 0.12, 0.78);
    ctx.strokeStyle = pair.isOrb
      ? `rgba(230, 207, 152, ${depthAlpha.toFixed(2)})`
      : `rgba(186, 214, 255, ${depthAlpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.stroke();
  }

  for (const p of proj) {
    const nodeAlpha = clamp(0.32 + ((p.z + 1) / 2) * 0.68, 0.25, 1);
    const nr = Math.max(1.4, dpr * (pair.isOrb ? 2.4 : 1.8) * (0.75 + (p.z + 1) * 0.25));
    ctx.fillStyle = `rgba(255, 245, 224, ${nodeAlpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, nr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Luminous core pulse
  const corePulse = 0.86 + Math.sin(phase * 2.1) * 0.14;
  const core = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 0.36 * corePulse);
  core.addColorStop(0, "rgba(255, 248, 228, 0.92)");
  core.addColorStop(0.5, "rgba(230, 207, 152, 0.38)");
  core.addColorStop(1, "rgba(230, 207, 152, 0)");
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(cx, cy, R * 0.36 * corePulse, 0, Math.PI * 2);
  ctx.fill();
}

// Keep selected track centered at slot 2 in the 6-row left column
function slotOf(selId: TrackId | null, id: TrackId): number {
  if (!selId) return FLOWSTAGE_MODULES.findIndex((m) => m.id === id);
  const others = FLOWSTAGE_MODULES.filter((m) => m.id !== selId).map((m) => m.id);
  const order: TrackId[] = [others[0], others[1], selId, others[2], others[3], others[4]];
  const k = order.indexOf(id);
  return k < 0 ? FLOWSTAGE_MODULES.findIndex((m) => m.id === id) : k;
}

function computeTargets(L: LiveContext, t: number) {
  const { w: W, h: H } = L.size;
  const st = L.stage;
  const narrow = W < 760;
  const swim = L.reduced ? 0 : 1;

  const jelly = {} as Record<
    TrackId,
    { x: number; y: number; s: number; o: number; tilt: number }
  >;

  if (st === "hub") {
    const s = narrow
      ? clamp(W * 0.54, 180, 270)
      : clamp(Math.min(W, H) * 0.5, 270, 440);
    const cy = narrow ? H * 0.5 : H * 0.52;
    const orb = { x: W / 2, y: cy, s };
    const rx = narrow ? W * 0.37 : Math.min(W * 0.37, 540);
    const ry = narrow ? H * 0.24 : Math.min(H * 0.34, 285);

    FLOWSTAGE_MODULES.forEach((m, i) => {
      const a = ((m.angle + swim * 6.2 * Math.sin(t * 0.17 + i * 1.6)) * Math.PI) / 180;
      const r = 1 + swim * 0.036 * Math.sin(t * 0.23 + i);
      jelly[m.id] = {
        x: W / 2 + Math.cos(a) * rx * r,
        y: cy + Math.sin(a) * ry * r + swim * 8 * Math.sin(t * 0.88 + i * 2.0),
        s: narrow ? 88 : clamp(W * 0.112, 118, 174),
        o: 1,
        tilt: swim * 5.5 * Math.sin(t * 0.58 + i),
      };
    });
    return { orb, jelly, fan: null as null | { x: number; y0: number; gap: number } };
  }

  if (narrow) {
    const orb = { x: 40, y: 148, s: 82 };
    FLOWSTAGE_MODULES.forEach((m, i) => {
      const sel = m.id === L.mod;
      const k = slotOf(L.mod, m.id);
      jelly[m.id] = {
        x: 96 + (k * (W - 124)) / 5,
        y: 146 + swim * 4 * Math.sin(t * 0.9 + i * 2),
        s: sel ? 72 : 50,
        o: sel ? 1 : 0.52,
        tilt: swim * 3 * Math.sin(t * 0.6 + i),
      };
    });
    const n = L.items.length;
    const gap = clamp((H - 320) / Math.max(n - 1, 1), 36, 62);
    return { orb, jelly, fan: { x: 30, y0: 274, gap } };
  }

  const ox = Math.max(118, W * 0.088);
  const cy = H * 0.53;
  const orb = { x: ox, y: cy, s: 174 };
  const colX = ox + 154;
  const gapY = Math.min(104, (H - 160) / 6);

  FLOWSTAGE_MODULES.forEach((m, i) => {
    const sel = m.id === L.mod;
    const k = slotOf(L.mod, m.id);
    jelly[m.id] = {
      x: colX + (sel ? 18 : 0),
      y: cy + (k - 2.5) * gapY + swim * 4.5 * Math.sin(t * 0.9 + i * 2),
      s: sel ? 124 : 84,
      o: sel ? 1 : 0.58,
      tilt: swim * 3 * Math.sin(t * 0.6 + i),
    };
  });

  const panelLeft = W - clamp(W * 0.33, 360, 456) - 42;
  const n = L.items.length;
  const span = Math.min(H - 210, Math.max(0, n - 1) * 76);
  const originX = colX + 18 + 124 * 0.5 + 10 + 162;
  const fanX = Math.min(Math.max(panelLeft - 265 - 76, originX + 58), panelLeft - 270);

  return {
    orb,
    jelly,
    fan: {
      x: fanX,
      y0: cy - span / 2,
      gap: n > 1 ? span / (n - 1) : 0,
    },
  };
}

function TrackIcon({ id, size = 14 }: { id: TrackId; size?: number }) {
  switch (id) {
    case "career":
      return <Briefcase size={size} />;
    case "baoyan":
      return <GraduationCap size={size} />;
    case "abroad":
      return <Globe size={size} />;
    case "defense":
      return <Presentation size={size} />;
    case "kaoyan":
      return <BookOpen size={size} />;
    case "kaogong":
      return <Landmark size={size} />;
  }
}

/* -------------------------------------------------------------------------- */
/*  Background NetworkCanvas (BFS growth + 90-spark burst + golden pulses)    */
/* -------------------------------------------------------------------------- */

function NetworkCanvas({
  graph,
  live,
  reduced,
}: {
  graph: FlowStageNeuralGraph;
  live: React.MutableRefObject<LiveContext>;
  reduced: boolean;
}) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const P = NEURAL_THEME.canvas;
    const ADD: GlobalCompositeOperation = P.additive ? "lighter" : "source-over";
    let raf = 0;
    let W = 0;
    let H = 0;
    let dpr = 1;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = canvas.clientWidth;
      H = canvas.clientHeight;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    // BFS depth from core for wave-like outward network growth
    const depth = new Map<string, number>([["core", 0]]);
    const queue = ["core"];
    while (queue.length > 0) {
      const id = queue.shift()!;
      for (const l of graph.links) {
        const o = l.a === id ? l.b : l.b === id ? l.a : null;
        if (o && !depth.has(o)) {
          depth.set(o, (depth.get(id) ?? 0) + 1);
          queue.push(o);
        }
      }
    }

    const nodes = graph.nodes
      .filter((n) => n.kind !== "core")
      .map((n, i) => ({
        n,
        p: graph.layout[n.id] ?? ([0, 0] as [number, number]),
        d: depth.get(n.id) ?? 3,
        seed: ((i * 9301 + 49297) % 233280) / 233280,
        r: n.kind === "concept" ? 2.6 : 2.3 + Math.min(n.deg, 10) * 0.2,
        s: [0, 0, 0] as [number, number, number],
      }));

    const byId = new Map(nodes.map((x) => [x.n.id, x]));
    const links = graph.links
      .filter((l) => byId.has(l.a) && byId.has(l.b))
      .map((l, i) => ({
        l,
        A: byId.get(l.a)!,
        B: byId.get(l.b)!,
        seed: ((i * 7919) % 997) / 997,
      }));

    const sparks = Array.from({ length: 90 }, (_, i) => ({
      a: (i / 90) * Math.PI * 2 + Math.sin(i * 12.9) * 0.3,
      v: 0.35 + (((i * 37) % 100) / 100),
      s: 1 + ((i * 13) % 7) / 3,
    }));

    const draw = (now: number) => {
      const L = live.current;
      const t = Math.max(0, (now - L.t0) / 1000);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);

      const cx = L.orb.x;
      const cy = L.orb.y;
      const sc =
        (L.orb.s / 410) *
        Math.min((W * 0.38) / 370, (H * 0.36) / 290) *
        (L.stage === "hub" ? 1 : 0.55);

      const hover = L.hover;
      const hl = hover
        ? new Set(graph.nodes.filter((n) => n.kind === hover).map((n) => n.id))
        : null;
      if (hl) {
        for (const l of graph.links) {
          if (hl.has(l.a) && l.kind !== "contain") hl.add(l.b);
          if (hl.has(l.b) && l.kind !== "contain") hl.add(l.a);
        }
      }

      const grow = reduced ? 1 : Math.min(1, Math.max(0, (t - 0.35) / 2.2));
      const prog = (x: (typeof nodes)[number]) =>
        reduced ? 1 : Math.min(1, Math.max(0, (t - 0.4 - x.d * 0.32 - x.seed * 0.35) / 0.9));

      for (const x of nodes) {
        const p = prog(x);
        const e = 1 - Math.pow(1 - p, 3);
        const swayX = reduced || L.paused ? 0 : Math.sin(t * 0.5 + x.seed * 6.28) * 3;
        const swayY = reduced || L.paused ? 0 : Math.cos(t * 0.4 + x.seed * 9) * 2.5;
        x.s = [cx + x.p[0] * sc * e + swayX, cy + x.p[1] * sc * e + swayY, p];
      }

      // Opening radial spark burst from the orb
      if (!reduced && t < 2.2) {
        const k = t / 2.2;
        ctx.globalCompositeOperation = ADD;
        for (const s of sparks) {
          const d = (40 + s.v * 420) * (1 - Math.pow(1 - k, 2.4)) * (L.orb.s / 410);
          const a = Math.max(0, 1 - k) * 0.9;
          const x = cx + Math.cos(s.a) * d;
          const y = cy + Math.sin(s.a) * d;
          const x0 = cx + Math.cos(s.a) * d * 0.6;
          const y0 = cy + Math.sin(s.a) * d * 0.6;
          const g = ctx.createLinearGradient(x0, y0, x, y);
          g.addColorStop(0, `rgba(${P.spark[0]},0)`);
          g.addColorStop(1, `rgba(${P.spark[1]},${a})`);
          ctx.strokeStyle = g;
          ctx.lineWidth = s.s;
          ctx.beginPath();
          ctx.moveTo(x0, y0);
          ctx.lineTo(x, y);
          ctx.stroke();

          ctx.fillStyle = `rgba(${P.spark[2]},${a})`;
          ctx.beginPath();
          ctx.arc(x, y, s.s * 0.9, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalCompositeOperation = "source-over";
      }

      // Synaptic links
      for (const k of links) {
        const [x1, y1, p1] = k.A.s;
        const [x2, y2, p2] = k.B.s;
        const p = Math.min(p1, p2) * grow;
        if (p <= 0.02) continue;
        const on = !hl || (hl.has(k.l.a) && hl.has(k.l.b));
        const a =
          (k.l.both ? 0.34 : k.l.kind === "wiki" ? 0.28 : 0.16) *
          p *
          (on ? 1 : 0.22) *
          (hl && on ? 2.1 : 1);
        ctx.strokeStyle = k.l.both
          ? `rgba(${P.mutual},${a})`
          : k.l.kind === "wiki"
            ? `rgba(${P.wiki},${a})`
            : `rgba(${P.link},${a})`;
        ctx.lineWidth = k.l.both ? 0.65 + Math.min(k.l.w, 6) * 0.2 : 0.7;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        if (k.l.both) {
          const mx = (x1 + x2) / 2 + (y2 - y1) * 0.12;
          const my = (y1 + y2) / 2 - (x2 - x1) * 0.12;
          ctx.quadraticCurveTo(mx, my, x2, y2);
        } else {
          ctx.lineTo(x2, y2);
        }
        ctx.stroke();
      }

      // Bidirectional energy pulses
      if (!reduced && !L.paused && grow > 0.6) {
        ctx.globalCompositeOperation = ADD;
        for (const k of links) {
          if (k.l.kind === "contain") continue;
          const on = !hl || (hl.has(k.l.a) && hl.has(k.l.b));
          const speed = k.l.both ? 0.16 : 0.12;
          const lanes = k.l.both ? [0, 1] : [0];
          for (const lane of lanes) {
            const u = (t * speed + k.seed + lane * 0.5) % 1;
            const fwd = lane === 0 ? k.l.s === k.l.a : k.l.s !== k.l.a;
            const [x1, y1] = fwd ? k.A.s : k.B.s;
            const [x2, y2] = fwd ? k.B.s : k.A.s;
            let x = x1 + (x2 - x1) * u;
            let y = y1 + (y2 - y1) * u;
            if (k.l.both) {
              const mx = (k.A.s[0] + k.B.s[0]) / 2 + (k.B.s[1] - k.A.s[1]) * 0.12;
              const my = (k.A.s[1] + k.B.s[1]) / 2 - (k.B.s[0] - k.A.s[0]) * 0.12;
              const uu = fwd ? u : 1 - u;
              x = (1 - uu) ** 2 * k.A.s[0] + 2 * (1 - uu) * uu * mx + uu * uu * k.B.s[0];
              y = (1 - uu) ** 2 * k.A.s[1] + 2 * (1 - uu) * uu * my + uu * uu * k.B.s[1];
            }
            const a = Math.sin(u * Math.PI) * (on ? 0.92 : 0.2);
            const g = ctx.createRadialGradient(x, y, 0, x, y, 6);
            const c = k.l.both ? (lane ? P.mutualIn : P.mutual) : P.pulseOne;
            g.addColorStop(0, `rgba(${c},${a})`);
            g.addColorStop(1, `rgba(${c},0)`);
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(x, y, 6, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.globalCompositeOperation = "source-over";
      }

      // Glowing nodes & subtle labels
      for (const x of nodes) {
        const [px, py, p] = x.s;
        if (p <= 0) continue;
        const on = !hl || hl.has(x.n.id);
        const color = graph.kinds[x.n.kind]?.color ?? "#e4e6e8";
        const a = p * (on ? 1 : 0.2);
        const r = x.r * (hl && on ? 1.35 : 1);

        ctx.globalAlpha = a;
        ctx.globalCompositeOperation = ADD;
        const g = ctx.createRadialGradient(px, py, 0, px, py, r * 5);
        g.addColorStop(0, color + P.glow);
        g.addColorStop(1, color + "00");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(px, py, r * 5, 0, Math.PI * 2);
        ctx.fill();

        ctx.globalCompositeOperation = "source-over";
        const b = ctx.createRadialGradient(px - r * 0.35, py - r * 0.35, 0, px, py, r);
        b.addColorStop(0, P.light);
        b.addColorStop(0.45, color);
        b.addColorStop(1, color + "aa");
        ctx.fillStyle = b;
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();

        if (L.stage === "hub" && p > 0.9 && (hl ? on : x.n.kind === "concept")) {
          ctx.globalAlpha = a * (hl ? 0.9 : 0.44);
          ctx.fillStyle = P.label;
          ctx.font = `${hl ? 11 : 10}px -apple-system, "PingFang SC", sans-serif`;
          ctx.fillText(x.n.short.slice(0, 12), px + r + 5, py + 3.5);
        }
        ctx.globalAlpha = 1;
      }
    };

    let warned = false;
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      try {
        draw(now);
      } catch (err) {
        if (!warned) {
          warned = true;
          console.error(err);
        }
      }
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [graph, live, reduced]);

  return <canvas ref={ref} className="network-canvas" aria-hidden="true" />;
}

/* -------------------------------------------------------------------------- */
/*  Interactive Scene (3D Orb Video + 6 Swimming Jellyfish + Umbrella Fan)    */
/* -------------------------------------------------------------------------- */

function Scene({
  items,
  onModule,
  onItem,
  live,
  sel,
}: {
  items: FlowStageBranchItem[];
  onModule: (id: TrackId) => void;
  onItem: (id: string) => void;
  live: React.MutableRefObject<LiveContext>;
  sel: string | null;
}) {
  const dustRef = useRef<HTMLCanvasElement | null>(null);
  const orbRef = useRef<HTMLDivElement | null>(null);
  const jellyRefs = useRef<Partial<Record<TrackId, HTMLButtonElement | null>>>({});
  const innerRefs = useRef<Partial<Record<TrackId, HTMLDivElement | null>>>({});
  const labelRefs = useRef<Partial<Record<TrackId, HTMLButtonElement | null>>>({});
  const threadRefs = useRef<
    Partial<Record<TrackId, { glow?: SVGPathElement | null; core?: SVGPathElement | null }>>
  >({});
  const pulseRefs = useRef<Partial<Record<TrackId, (SVGCircleElement | null)[]>>>({});
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const fanRefs = useRef<(SVGPathElement | null)[]>([]);
  const fanPulseRefs = useRef<(SVGCircleElement | null)[][]>([]);
  const vids = useRef<Record<string, VideoCanvasPair>>({});

  const vidRef =
    (id: string, part: "video" | "canvas") =>
    (el: HTMLVideoElement | HTMLCanvasElement | null) => {
      if (!vids.current[id]) vids.current[id] = {};
      if (part === "video") vids.current[id].video = el as HTMLVideoElement | null;
      else vids.current[id].canvas = el as HTMLCanvasElement | null;
    };

  useLayoutEffect(() => {
    live.current.itemState = items.map(() => null);
    live.current.fanStart = performance.now();
  }, [items, live]);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const S = live.current.springs;

    const step = (now: number) => {
      const L = live.current;
      const dt = Math.max(0, Math.min(1 / 30, (now - last) / 1000));
      last = Math.max(last, now);
      if (!L.paused) L.time += dt;
      const t = L.time;
      const since = (now - L.t0) / 1000;
      const T = computeTargets(L, t);
      const intro = L.stage === "hub" && !L.reduced;

      // Center Orb
      const orbS = intro && since < 0.15 ? T.orb.s * 0.35 : T.orb.s;
      const ox = spring(S.orb.x, T.orb.x, dt);
      const oy = spring(S.orb.y, T.orb.y, dt);
      const os = spring(S.orb.s, orbS, dt, 40);
      const oo = spring(S.orb.o, intro && since < 0.1 ? 0 : 1, dt, 30);
      L.orb = { x: ox, y: oy, s: os };

      if (orbRef.current) {
        orbRef.current.style.transform = `translate3d(${ox - os / 2}px,${oy - os / 2}px,0) scale(${os / 460})`;
        orbRef.current.style.opacity = String(clamp(oo, 0, 1));
      }

      // Orb perimeter golden dust
      const dust = dustRef.current;
      if (dust) {
        const di = clamp(spring(S.dust, L.stage === "hub" ? 0.34 : 1, dt, 18), 0, 1);
        const ctx = dust.getContext("2d");
        if (ctx) {
          ctx.clearRect(0, 0, 1012, 1012);
          if (!L.reduced && di > 0.02) {
            const sc = Math.max(os / 460, 0.2);
            ctx.globalCompositeOperation = "lighter";
            for (const p of DUST) {
              const ph = (((t * p.v + p.o) % 1) + 1) % 1;
              const r = 150 + ph * 340;
              const a = p.a + ph * p.w;
              const x = 506 + Math.cos(a) * r;
              const y = 506 + Math.sin(a) * r * 0.96;
              const al = di * Math.pow(Math.max(0, Math.sin(ph * Math.PI)), 1.3) * p.b;
              const rad = (p.s / sc) * 2.2;
              const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
              g.addColorStop(0, `rgba(${p.c},${al})`);
              g.addColorStop(1, `rgba(${p.c},0)`);
              ctx.fillStyle = g;
              ctx.beginPath();
              ctx.arc(x, y, rad, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        }
      }

      // 6 Swimming Jellyfish + Threads
      FLOWSTAGE_MODULES.forEach((m, i) => {
        const j = S.jelly[m.id];
        const tg = T.jelly[m.id];
        const gated = intro && since < 0.9 + i * 0.14;
        const x = spring(j.x, gated ? ox : tg.x, dt);
        const y = spring(j.y, gated ? oy : tg.y, dt);
        const s = spring(j.s, gated ? 24 : tg.s, dt);
        const o = spring(j.o, gated ? 0 : tg.o, dt, 40);
        const lo = spring(j.lo, intro && since < 1.8 + i * 0.08 ? 0 : tg.o, dt, 40);
        j.cur = { x, y, s };

        const el = jellyRefs.current[m.id];
        const inner = innerRefs.current[m.id];
        const lab = labelRefs.current[m.id];

        if (el) {
          el.style.transform = `translate3d(${x - s / 2}px,${y - s * 0.375}px,0) scale(${s / 200})`;
          el.style.opacity = String(clamp(o, 0, 1));
        }
        if (inner) {
          inner.style.transform = `rotate(${tg.tilt}deg) scaleX(${m.flip})`;
        }
        if (lab) {
          const lw = lab.offsetWidth;
          const lh = lab.offsetHeight;
          const hub = L.stage === "hub";
          const narrow = L.size.w < 760;
          const lx = hub ? x - lw / 2 : narrow ? x - lw / 2 : x + s * 0.5 + 10;
          const ly = hub ? y + s * 0.34 : narrow ? y + s * 0.34 : y - lh / 2;
          lab.style.transform = `translate3d(${lx}px,${ly}px,0)`;
          lab.style.opacity = String(clamp(narrow && !hub && m.id !== L.mod ? 0 : lo, 0, 1));
          j.label = { x: lx, y: ly, w: lw, h: lh };
        }

        // Orb -> Jellyfish glowing curved neural filament + pulses
        const g = threadRefs.current[m.id];
        if (g?.glow && g?.core) {
          let x1: number, y1: number, x2: number, y2: number;
          let c1x: number, c1y: number, c2x: number, c2y: number;
          if (L.stage === "hub") {
            const dx = x - ox;
            const dy = y - oy;
            const d = Math.hypot(dx, dy) || 1;
            const ux = dx / d;
            const uy = dy / d;
            x1 = ox + ux * os * 0.2;
            y1 = oy + uy * os * 0.2;
            x2 = x - ux * s * 0.22;
            y2 = y - uy * s * 0.1;
            const bend = 24 * Math.sin(t * 0.5 + i);
            c1x = x1 + dx * 0.35 - uy * bend;
            c1y = y1 + dy * 0.35 + ux * bend;
            c2x = x1 + dx * 0.7 + uy * bend;
            c2y = y1 + dy * 0.7 - ux * bend;
          } else {
            x1 = ox + os * 0.3;
            y1 = oy;
            x2 = x - s * 0.34;
            y2 = y;
            const dx = x2 - x1;
            c1x = x1 + dx * 0.55;
            c1y = y1;
            c2x = x2 - dx * 0.55;
            c2y = y2;
          }

          const pathD = `M${x1},${y1} C${c1x},${c1y} ${c2x},${c2y} ${x2},${y2}`;
          const active = m.id === L.mod || m.id === L.hover;
          g.glow.setAttribute("d", pathD);
          g.core.setAttribute("d", pathD);
          const vis = clamp(o, 0, 1) * (L.stage === "hub" ? 1 : active ? 1 : 0.42);
          g.glow.style.opacity = String(vis * (active ? 0.92 : 0.45));
          g.core.style.opacity = String(vis);

          const pulses = pulseRefs.current[m.id] || [];
          pulses.forEach((c, k) => {
            if (!c) return;
            const inbound = k === 2;
            let u = (t * (inbound ? 0.23 : 0.31) + k * 0.5 + i * 0.17) % 1;
            if (inbound) u = 1 - u;
            c.setAttribute("cx", String(bez(x1, c1x, c2x, x2, u)));
            c.setAttribute("cy", String(bez(y1, c1y, c2y, y2, u)));
            c.style.opacity = String(L.reduced || L.paused ? 0 : vis * Math.sin(u * Math.PI));
          });
        }
      });

      // Selected Track Jellyfish -> Blooming Umbrella Tentacles
      const sj = L.mod ? S.jelly[L.mod] : null;
      if (T.fan && sj?.label && sj.cur) {
        const narrow = L.size.w < 760;
        const ox2 = narrow ? sj.label.x + sj.label.w / 2 : sj.label.x + sj.label.w + 8;
        const oy2 = narrow ? sj.label.y + sj.label.h + 6 : sj.cur.y;

        items.forEach((n, i) => {
          if (!L.itemState[i]) {
            L.itemState[i] = { x: sp(ox2), y: sp(oy2), o: sp(0) };
          }
          const st = L.itemState[i]!;
          const ready = L.reduced || now - L.fanStart > 140 + i * 95;
          const tx = T.fan!.x;
          const ty = T.fan!.y0 + i * T.fan!.gap + (L.reduced ? 0 : Math.sin(t * 0.8 + i * 0.9) * 2.5);
          const x = spring(st.x, ready ? tx : ox2, dt, 68);
          const y = spring(st.y, ready ? ty : oy2, dt, 68);
          const o = spring(st.o, ready ? 1 : 0, dt, 48);

          const el = itemRefs.current[i];
          if (el) {
            el.style.transform = `translate3d(${x}px,${y - 18}px,0)`;
            el.style.opacity = String(clamp(o, 0, 1));
          }

          const p = fanRefs.current[i];
          if (p) {
            const dx = x - ox2;
            const sway = L.reduced ? 0 : Math.sin(t * 1.1 + i * 0.7) * 7;
            const c1x = ox2 + dx * 0.5;
            const c1y = oy2 + sway;
            const c2x = x - dx * 0.45;
            const c2y = y - sway * 0.5;
            p.setAttribute("d", `M${ox2},${oy2} C${c1x},${c1y} ${c2x},${c2y} ${x},${y}`);
            const on = sel === n.id;
            p.style.opacity = String(clamp(o, 0, 1) * (sel ? (on ? 1 : 0.35) : 0.85));
            p.style.strokeWidth = String(on ? 1.8 : 1.1);

            (fanPulseRefs.current[i] || []).forEach((c, k) => {
              if (!c) return;
              let u = (t * (k ? 0.27 : 0.36) + i * 0.13 + k * 0.5) % 1;
              if (k) u = 1 - u;
              c.setAttribute("cx", String(bez(ox2, c1x, c2x, x, u)));
              c.setAttribute("cy", String(bez(oy2, c1y, c2y, y, u)));
              c.style.opacity = String(
                L.reduced || L.paused ? 0 : clamp(o, 0, 1) * Math.sin(u * Math.PI) * (sel && !on ? 0.3 : 1)
              );
            });
          }
        });
      }

      // Paint 100% original procedural 3D geodesic star-core & orbital nodes
      for (const [key, pair] of Object.entries(vids.current)) {
        const mod = FLOWSTAGE_MODULES.find((m) => m.id === key);
        const modIdx = FLOWSTAGE_MODULES.findIndex((m) => m.id === key);
        pair.isOrb = key === "orb";
        pair.accent = mod?.color ?? "#e6cf98";
        pair.seed = modIdx >= 0 ? modIdx + 1 : 0;
        paintProceduralStarNode(pair, L.reduced || L.paused ? 0.6 : t);
      }
    };

    let warned = false;
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      try {
        step(now);
      } catch (err) {
        if (!warned) {
          warned = true;
          console.error(err);
        }
      }
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [items, live, sel]);

  // Sync video play/pause with visibility & user pause
  useEffect(() => {
    const sync = () => {
      document.querySelectorAll<HTMLVideoElement>(".neural-home .scene video").forEach((v) => {
        if (live.current.paused || live.current.reduced || document.hidden) {
          v.pause();
        } else {
          v.play().catch(() => {});
        }
      });
    };
    live.current.syncVideo = sync;
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => document.removeEventListener("visibilitychange", sync);
  }, [live]);

  const hub = live.current.stage === "hub";
  const activeTrackColor =
    FLOWSTAGE_MODULES.find((m) => m.id === live.current.mod)?.color ?? "#e6cf98";

  return (
    <div className={`scene stage-${live.current.stage}`}>
      {/* Center 100% Original Procedural 3D Star-Core + Halo + 110 Perimeter Dust */}
      <div className="orb" ref={orbRef} aria-hidden="true">
        <div className="orb-halo" />
        <canvas className="vid" ref={vidRef("orb", "canvas")} />
        <canvas className="orb-dust" ref={dustRef} width={1012} height={1012} />
      </div>

      {/* Glowing Neural Filaments & Umbrella Tentacles */}
      <svg className="threads" aria-hidden="true">
        <defs>
          <filter id="thread-blur" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="3.2" />
          </filter>
          <radialGradient id="pulse-out">
            <stop offset="0" stopColor={NEURAL_THEME.pulse.out[0]} />
            <stop offset="0.4" stopColor={NEURAL_THEME.pulse.out[1]} />
            <stop offset="1" stopColor={NEURAL_THEME.pulse.out[1]} stopOpacity="0" />
          </radialGradient>
          <radialGradient id="pulse-in">
            <stop offset="0" stopColor={NEURAL_THEME.pulse.in[0]} />
            <stop offset="0.4" stopColor={NEURAL_THEME.pulse.in[1]} />
            <stop offset="1" stopColor={NEURAL_THEME.pulse.in[1]} stopOpacity="0" />
          </radialGradient>
        </defs>

        {FLOWSTAGE_MODULES.map((m) => (
          <g key={m.id} style={{ color: m.color }}>
            <path
              ref={(el) => {
                threadRefs.current[m.id] = { ...threadRefs.current[m.id], glow: el };
              }}
              className="thread-glow"
              filter="url(#thread-blur)"
            />
            <path
              ref={(el) => {
                threadRefs.current[m.id] = { ...threadRefs.current[m.id], core: el };
              }}
              className="thread-core"
            />
            {[0, 1, 2].map((k) => (
              <circle
                key={k}
                r={k === 2 ? 4.5 : 5.5}
                fill={`url(#${k === 2 ? "pulse-in" : "pulse-out"})`}
                ref={(el) => {
                  if (!pulseRefs.current[m.id]) pulseRefs.current[m.id] = [];
                  pulseRefs.current[m.id]![k] = el;
                }}
              />
            ))}
          </g>
        ))}

        {items.map((n, i) => (
          <g key={n.id} style={{ color: activeTrackColor }}>
            <path
              className="fan-thread"
              ref={(el) => {
                fanRefs.current[i] = el;
              }}
            />
            {[0, 1].map((k) => (
              <circle
                key={k}
                r={k ? 3.5 : 4.5}
                fill={`url(#${k ? "pulse-in" : "pulse-out"})`}
                ref={(el) => {
                  if (!fanPulseRefs.current[i]) fanPulseRefs.current[i] = [];
                  fanPulseRefs.current[i][k] = el;
                }}
              />
            ))}
          </g>
        ))}
      </svg>

      {/* 6 Procedural Orbital Track Nodes (zero third-party video assets) */}
      {FLOWSTAGE_MODULES.map((m) => {
        const active = live.current.mod === m.id;
        return (
          <React.Fragment key={m.id}>
            <button
              type="button"
              className={`jelly ${active ? "active" : ""}`}
              ref={(el) => {
                jellyRefs.current[m.id] = el;
              }}
              onClick={() => onModule(m.id)}
              onPointerEnter={() => {
                live.current.hover = m.id;
              }}
              onPointerLeave={() => {
                live.current.hover = null;
              }}
              aria-label={`${m.title} ${m.en}`}
            >
              <div
                className="jelly-inner"
                ref={(el) => {
                  innerRefs.current[m.id] = el;
                }}
                style={{ filter: m.filter }}
              >
                <canvas className="vid" ref={vidRef(m.id, "canvas")} />
              </div>
            </button>

            <button
              type="button"
              className={`jelly-label ${active ? "active" : ""} ${hub ? "below" : "side"}`}
              ref={(el) => {
                labelRefs.current[m.id] = el;
              }}
              onClick={() => onModule(m.id)}
              tabIndex={-1}
              onPointerEnter={() => {
                live.current.hover = m.id;
              }}
              onPointerLeave={() => {
                live.current.hover = null;
              }}
              style={{ "--mod": m.color } as React.CSSProperties}
            >
              <span className="jl-icon">
                <TrackIcon id={m.id} size={13} />
              </span>
              <span className="jl-name">
                {m.title}
                <em>{m.en}</em>
              </span>
              <span className="jl-sub">
                {m.subValue} {m.subLabel} <em>{m.subEn}</em>
              </span>
            </button>
          </React.Fragment>
        );
      })}

      {/* Blooming Umbrella Branch Items */}
      {items.map((n, i) => (
        <button
          key={n.id}
          type="button"
          className={`fan-item ${sel === n.id ? "active" : ""}`}
          ref={(el) => {
            itemRefs.current[i] = el;
          }}
          onClick={() => onItem(n.id)}
          style={{ "--kc": activeTrackColor } as React.CSSProperties}
          aria-label={`查看 ${n.title}`}
        >
          <span className="fi-dot" />
          <span className="fi-body">
            <span className="fi-title">{n.short}</span>
            <span className="fi-meta">
              <span>
                {n.metricA[0]} <b>{n.metricA[1]}</b>
              </span>
              <span>{n.badge}</span>
              <span className="mutual">↔ {n.mutual}</span>
            </span>
          </span>
        </button>
      ))}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Right-hand Module Analysis & Launch Drawer                                */
/* -------------------------------------------------------------------------- */

function ModuleDetailDrawer({
  item,
  mod,
  onClose,
  onEnterRoute,
  onJumpRelated,
}: {
  item: FlowStageBranchItem;
  mod: FlowStageModuleDef;
  onClose: () => void;
  onEnterRoute: (trackId: TrackId, route: string) => void;
  onJumpRelated: (trackId: TrackId, itemId: string) => void;
}) {
  const related = item.relatedIds
    .map((rid) => FLOWSTAGE_BRANCH_ITEMS.find((x) => x.id === rid))
    .filter(Boolean) as FlowStageBranchItem[];

  return (
    <aside className="analysis-wrap" key={item.id}>
      <div className="analysis glass">
        <span className="an-float">
          模块联动分析 · {mod.title} {mod.en}
        </span>

        <div className="an-scroll">
          <div className="an-head">
            <div className="an-cat">
              <span
                className="an-cat-icon"
                style={{ "--kc": mod.color } as React.CSSProperties}
              >
                <TrackIcon id={mod.id} size={14} />
              </span>
              <span>
                {mod.title} <em>{item.en}</em>
              </span>
            </div>
            <button
              type="button"
              className="icon-btn"
              onClick={onClose}
              aria-label="关闭详情面板"
            >
              <X size={14} />
            </button>
          </div>

          <div className="an-title-row">
            <div>
              <h2>{item.title}</h2>
              <p className="an-full">{item.desc}</p>
            </div>
          </div>

          <div className="an-kpis">
            <div className="an-kpi">
              <span>{item.metricA[0]}</span>
              <strong>{item.metricA[1]}</strong>
            </div>
            <div className="an-kpi">
              <span>{item.metricB[0]}</span>
              <strong>{item.metricB[1]}</strong>
            </div>
          </div>

          <div className="an-status">
            <span className="badge">
              <Sparkles size={11} />
              {item.badge}
            </span>
            <ul className="m-0 space-y-1.5 pl-4 text-xs text-[#c8c9c4]">
              {item.highlights.map((h) => (
                <li key={h}>{h}</li>
              ))}
            </ul>
          </div>

          {related.length > 0 && (
            <div className="mt-4">
              <p className="mb-2 text-[11px] uppercase tracking-[0.14em] text-[#a5a6a1]">
                双向共振联动 <em>Connected modules</em>
              </p>
              <div className="chip-row">
                {related.map((rel) => {
                  const rm = FLOWSTAGE_MODULES.find((x) => x.id === rel.trackId)!;
                  return (
                    <button
                      key={rel.id}
                      type="button"
                      className="chip"
                      style={{ "--kc": rm.color } as React.CSSProperties}
                      onClick={() => onJumpRelated(rel.trackId, rel.id)}
                    >
                      <span>{rel.short}</span>
                      <span className="text-[10px] opacity-65">⇄ {rm.title}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <div className="an-foot">
          <button
            type="button"
            className="pill ghost"
            onClick={() => onEnterRoute(mod.id, mod.primaryRoute)}
          >
            进入{mod.title}主页
          </button>
          <button
            type="button"
            className="pill primary"
            onClick={() => onEnterRoute(mod.id, item.route)}
          >
            <span>立即使用此模块</span>
            <ArrowRight size={14} />
          </button>
        </div>
      </div>
    </aside>
  );
}

/* -------------------------------------------------------------------------- */
/*  Main Export: NeuralOrbLanding (1:1 Port + FlowStage 6-Track Integration)  */
/* -------------------------------------------------------------------------- */

export function NeuralOrbLanding() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const {
    user,
    loginWithPassword,
    registerAccount,
    loginWithOAuth,
    setWorkflowTrack,
  } = useFlowStage();

  const graph = useMemo(() => buildFlowStageNeuralGraph(), []);
  const stageRef = useRef<HTMLElement | null>(null);
  const [size, setSize] = useState({ w: 1280, h: 780 });
  const paused = false;
  const [reduced, setReduced] = useState(false);
  const [focus, setFocus] = useState<{ mod: TrackId | null; sel: string | null }>({
    mod: null,
    sel: null,
  });

  // Auth modal state
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [pendingRoute] = useState<{
    trackId: TrackId;
    route: string;
  } | null>(null);
  const [nameInput, setNameInput] = useState("");
  const [emailInput, setEmailInput] = useState("");
  const [passwordInput, setPasswordInput] = useState("");
  const [authError, setAuthError] = useState("");

  useEffect(() => {
    setReduced(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  // Warm-prefetch all primary routes immediately so 1-click entry feels instant
  useEffect(() => {
    const routes = [
      "/workspace",
      "/career",
      "/baoyan",
      "/abroad",
      "/kaoyan",
      "/kaogong",
      "/ppt",
      "/resume",
      "/studio",
    ];
    for (const r of routes) {
      router.prefetch(r);
    }
  }, [router]);

  useEffect(() => {
    if (pathname === "/login" || searchParams.get("auth") === "1") {
      setAuthModalOpen(true);
    }
  }, [pathname, searchParams]);

  const { mod, sel } = focus;
  const stage: "hub" | "module" | "note" = sel ? "note" : mod ? "module" : "hub";

  const items = useMemo(
    () => (mod ? FLOWSTAGE_BRANCH_ITEMS.filter((x) => x.trackId === mod) : []),
    [mod]
  );

  // Live mutable context for 60fps requestAnimationFrame loop
  const live = useRef<LiveContext | null>(null);
  if (!live.current) {
    const now = typeof performance !== "undefined" ? performance.now() : 0;
    const jellySprings = Object.fromEntries(
      FLOWSTAGE_MODULES.map((m) => [
        m.id,
        {
          x: sp(size.w / 2),
          y: sp(size.h / 2),
          s: sp(20),
          o: sp(0),
          lo: sp(0),
        },
      ])
    ) as Record<TrackId, JellyLiveState>;

    live.current = {
      t0: now,
      time: 0,
      stage,
      mod,
      items,
      size,
      reduced,
      paused: false,
      hover: null,
      itemState: [],
      fanStart: now,
      introSeen: false,
      orb: { x: size.w / 2, y: size.h / 2, s: 380 },
      springs: {
        dust: sp(0.34),
        orb: { x: sp(size.w / 2), y: sp(size.h / 2), s: sp(120), o: sp(0) },
        jelly: jellySprings,
      },
    };
  }
  Object.assign(live.current, { stage, mod, items, size, reduced, paused });

  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const measure = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      const L = live.current!;
      const S = L.springs;
      if (L.stage === "hub" && performance.now() - L.t0 < 350) {
        const o = computeTargets({ ...L, size: { w, h } }, 0).orb;
        Object.assign(S.orb, { x: sp(o.x), y: sp(o.y) });
        for (const m of FLOWSTAGE_MODULES) {
          Object.assign(S.jelly[m.id], { x: sp(o.x), y: sp(o.y) });
        }
        L.orb = { ...L.orb, x: o.x, y: o.y };
      }
      setSize({ w, h });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    live.current?.syncVideo?.();
  }, [paused]);

  // Esc step-by-step navigation back
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.isComposing) return;
      if (authModalOpen) {
        setAuthModalOpen(false);
        return;
      }
      if (sel) setFocus({ mod, sel: null });
      else if (mod) setFocus({ mod: null, sel: null });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [authModalOpen, mod, sel]);

  const handleEnterRoute = useCallback(
    (trackId: WorkflowTrack, route: string) => {
      setWorkflowTrack(trackId);
      router.push(route);
    },
    [router, setWorkflowTrack]
  );

  const handleJudgeDemo = useCallback(() => {
    const targetTrack = mod ?? "baoyan";
    setWorkflowTrack(targetTrack);
    loginWithOAuth("demo");
    const redirect = searchParams.get("redirect");
    if (redirect && redirect.startsWith("/") && !redirect.startsWith("//")) {
      router.push(redirect);
      return;
    }
    if (pendingRoute) {
      router.push(pendingRoute.route);
      return;
    }
    router.push("/workspace");
  }, [loginWithOAuth, mod, pendingRoute, router, searchParams, setWorkflowTrack]);

  const handleAuthSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    const result =
      authMode === "login"
        ? loginWithPassword(emailInput, passwordInput, true)
        : registerAccount({
            name: nameInput || "心流学员",
            identifier: emailInput,
            password: passwordInput,
          });
    if (!result.ok) {
      setAuthError(result.error || "请检查账号或密码");
      return;
    }
    setAuthModalOpen(false);
    const redirect = searchParams.get("redirect");
    if (pendingRoute) {
      setWorkflowTrack(pendingRoute.trackId);
      router.push(pendingRoute.route);
      return;
    }
    if (redirect && redirect.startsWith("/") && !redirect.startsWith("//")) {
      router.push(redirect);
      return;
    }
    router.push("/workspace");
  };

  const selectedMod = mod ? FLOWSTAGE_MODULES.find((x) => x.id === mod) ?? null : null;
  const selectedItem = sel
    ? FLOWSTAGE_BRANCH_ITEMS.find((x) => x.id === sel) ?? null
    : null;

  return (
    <div className="neural-home">
      {/* Top Floating Header */}
      <header className="topbar">
        <button
          type="button"
          className="brand"
          onClick={() => setFocus({ mod: null, sel: null })}
        >
          <span className="brand-mark">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
              <path
                d="M4 5.5L12 19L20 5.5"
                stroke="#ecece9"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx="12" cy="7.5" r="2.2" fill="#e6cf98" />
            </svg>
          </span>
          <span className="brand-text">
            <b>FLOWSTAGE</b>
            <small>心流演练场 · 备战神经图谱</small>
          </span>
        </button>

        <div className="top-actions">
          {user ? (
            <>
              {user.role === "reviewer" && (
                <button
                  type="button"
                  className="pill ghost"
                  onClick={() => router.push("/judge")}
                >
                  <UserCheck size={13} />
                  <span>评审工作台</span>
                </button>
              )}
              <button
                type="button"
                className="pill primary"
                onClick={() => router.push("/workspace")}
              >
                <span>进入工作台 ({user.name})</span>
                <ArrowRight size={13} />
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="pill ghost"
                onClick={() => router.push("/login")}
              >
                登录 / 注册
              </button>
              <button
                type="button"
                className="pill primary"
                onClick={() => router.push("/workspace")}
              >
                <span>进入工作台</span>
                <ArrowRight size={13} />
              </button>
            </>
          )}
        </div>
      </header>

      {/* Main Living Neural Stage */}
      <section
        ref={stageRef}
        className={`home-stage stage-${stage}`}
        aria-label="心流演练场备战神经图谱"
      >
        <CosmicSpaceCanvas variant="hero" paused={paused} />
        <div className="stage-bg" />
        <NetworkCanvas graph={graph} live={live as React.MutableRefObject<LiveContext>} reduced={reduced} />
        <Scene
          items={stage === "hub" ? [] : items}
          sel={sel}
          live={live as React.MutableRefObject<LiveContext>}
          onModule={(id) => setFocus({ mod: id, sel: null })}
          onItem={(id) => setFocus({ mod, sel: id })}
        />

        {/* Top-left Hero Copy (fades out cleanly on module expansion) */}
        <div className="hub-copy" aria-hidden={stage !== "hub"}>
          <p className="eyebrow">
            FLOWSTAGE · NEURAL HUB <span>全周期生涯备战系统</span>
          </p>
          <h1>
            让每一次登台，
            <br />
            胸有成竹。
          </h1>
        </div>

        {/* Step-by-step Breadcrumb on Expansion */}
        {stage !== "hub" && selectedMod && (
          <nav className="crumbs" aria-label="图谱路径">
            <button
              type="button"
              className="crumb-back"
              onClick={() =>
                setFocus(sel ? { mod, sel: null } : { mod: null, sel: null })
              }
              aria-label="返回上一层"
            >
              <ArrowLeft size={14} />
            </button>
            <button
              type="button"
              onClick={() => setFocus({ mod: null, sel: null })}
            >
              备战星核 <em>Core</em>
            </button>
            <span>/</span>
            <button
              type="button"
              onClick={() => setFocus({ mod, sel: null })}
              style={{ color: selectedMod.color }}
            >
              {selectedMod.title} <em>{selectedMod.en}</em>
            </button>
            {selectedItem && (
              <>
                <span>/</span>
                <b>{selectedItem.short}</b>
              </>
            )}
          </nav>
        )}

        {/* Top-right Legend */}
        {stage === "hub" && (
          <div className="legend glass" aria-label="图谱图例">
            <h3>
              图例 <em>Legend</em>
            </h3>
            {FLOWSTAGE_MODULES.map((m) => (
              <div key={m.id}>
                <i style={{ "--kc": m.color } as React.CSSProperties} />
                {m.title} <em>{m.en}</em>
                <b>{FLOWSTAGE_BRANCH_ITEMS.filter((x) => x.trackId === m.id).length}</b>
              </div>
            ))}
            <div className="legend-lines">
              <span>
                <i className="ln mutual" />
                联动 <em>Sync</em>
              </span>
              <span>
                <i className="ln one" />
                归属 <em>Link</em>
              </span>
            </div>
          </div>
        )}

        {/* Bottom Hint in Module Umbrella View */}
        {stage === "module" && selectedMod && (
          <div className="module-hint flex items-center gap-3">
            <span>
              点击任意触须节点查看详情 · <em>Select a branch to inspect</em>
            </span>
            <button
              type="button"
              className="pill primary !h-7 !px-3 !text-[11px]"
              onClick={() =>
                handleEnterRoute(selectedMod.id, selectedMod.primaryRoute)
              }
            >
              直接进入{selectedMod.title}工作台
            </button>
          </div>
        )}

        {/* Right-hand Detail & Launch Drawer */}
        {selectedItem && selectedMod && (
          <ModuleDetailDrawer
            item={selectedItem}
            mod={selectedMod}
            onClose={() => setFocus({ mod, sel: null })}
            onEnterRoute={handleEnterRoute}
            onJumpRelated={(trackId, itemId) =>
              setFocus({ mod: trackId, sel: itemId })
            }
          />
        )}
      </section>

      {/* Auth Modal (Login / Register / Judge 1-Click Demo) */}
      {authModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-md"
          onClick={() => setAuthModalOpen(false)}
        >
          <div
            className="glass w-full max-w-md p-6 text-[#ecece9]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <div>
                <p className="eyebrow !mb-1">FLOWSTAGE ACCOUNT</p>
                <h2 className="text-lg font-semibold">
                  {authMode === "login" ? "登录心流演练场" : "创建备战档案"}
                </h2>
              </div>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setAuthModalOpen(false)}
                aria-label="关闭登录弹窗"
              >
                <X size={14} />
              </button>
            </div>

            <div className="mb-4 rounded-xl border border-[#e6cf98]/25 bg-[#e6cf98]/10 p-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-semibold text-[#e6cf98]">
                    传智杯评审快速通道
                  </div>
                  <p className="mt-0.5 text-[11px] text-[#c8c9c4]">
                    无需注册，一键载入完整演示数据进入工作台
                  </p>
                </div>
                <button
                  type="button"
                  className="pill primary shrink-0"
                  onClick={handleJudgeDemo}
                >
                  <UserCheck size={13} />
                  <span>免密体验</span>
                </button>
              </div>
            </div>

            <form onSubmit={handleAuthSubmit} className="space-y-3">
              {authMode === "register" && (
                <div>
                  <label className="mb-1 block text-xs text-[#a5a6a1]">
                    姓名 / 昵称
                  </label>
                  <input
                    type="text"
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    placeholder="如：林同学"
                    className="w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-sm text-white outline-none focus:border-[#e6cf98]/60"
                  />
                </div>
              )}
              <div>
                <label className="mb-1 block text-xs text-[#a5a6a1]">
                  邮箱账号
                </label>
                <input
                  type="email"
                  required
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="demo@flowstage.ai"
                  className="w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-sm text-white outline-none focus:border-[#e6cf98]/60"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-[#a5a6a1]">密码</label>
                <input
                  type="password"
                  required
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-sm text-white outline-none focus:border-[#e6cf98]/60"
                />
              </div>
              {authError && (
                <p className="text-xs text-[#ff7385]">{authError}</p>
              )}
              <button
                type="submit"
                className="pill primary w-full justify-center !h-10"
              >
                {authMode === "login" ? "登录并进入" : "注册并开启备战"}
              </button>
            </form>

            <div className="mt-4 text-center text-xs text-[#a5a6a1]">
              {authMode === "login" ? (
                <>
                  还没有账号？{" "}
                  <button
                    type="button"
                    className="text-[#e6cf98] underline-offset-2 hover:underline"
                    onClick={() => {
                      setAuthMode("register");
                      setAuthError("");
                    }}
                  >
                    立即注册
                  </button>
                </>
              ) : (
                <>
                  已有账号？{" "}
                  <button
                    type="button"
                    className="text-[#e6cf98] underline-offset-2 hover:underline"
                    onClick={() => {
                      setAuthMode("login");
                      setAuthError("");
                    }}
                  >
                    去登录
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
