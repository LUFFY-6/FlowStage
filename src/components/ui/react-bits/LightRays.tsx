"use client";

import React, { useEffect, useRef } from "react";

interface LightRaysProps {
  className?: string;
  rayColor?: [number, number, number];
  secondaryColor?: [number, number, number];
  intensity?: number;
}

const VERTEX_SHADER = `
attribute vec2 a_position;
varying vec2 v_uv;
void main() {
  v_uv = a_position * 0.5 + 0.5;
  gl_Position = vec4(a_position, 0.0, 1.0);
}
`;

const FRAGMENT_SHADER = `
precision highp float;

varying vec2 v_uv;
uniform float u_time;
uniform vec2 u_resolution;
uniform vec2 u_mouse;
uniform vec3 u_color1;
uniform vec3 u_color2;
uniform float u_intensity;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = rot * p * 2.02;
    a *= 0.5;
  }
  return v;
}

// Compute a focused volumetric spotlight shaft from origin -> target (in aspect-corrected space)
float spotlightBeam(vec2 p, vec2 orig, vec2 target, float time, float seed, float reach) {
  vec2 axis = normalize(target - orig);
  vec2 rel = p - orig;
  float along = dot(rel, axis);
  if (along < 0.0) return 0.0;

  // Distance to target floor plane along the beam
  float totalLen = length(target - orig);
  float normAlong = along / max(totalLen, 0.001);

  // Stop beam cleanly around the floor convergence circle (no light bleeding underneath the floor!)
  float floorCut = smoothstep(1.12, 0.94, normAlong);

  // Signed angle from beam axis
  vec2 perp = vec2(-axis.y, axis.x);
  float side = dot(rel, perp);
  float angle = atan(side, max(along, 0.001));

  // Tight theater cone (narrower near lamp, gently widens onto the floor circle)
  float cone = exp(-pow(angle * 6.8, 2.0));
  float softHalo = exp(-pow(angle * 3.1, 2.0)) * 0.28;

  // Volumetric atmospheric shafts
  float n1 = fbm(vec2(angle * 16.0 + time * 0.14 * seed, normAlong * 2.1 - time * 0.12));
  float n2 = noise(vec2(angle * 32.0 - time * 0.18 * seed, normAlong * 1.4));
  float streaks = 0.62 + 0.38 * pow(clamp(n1 * 0.72 + n2 * 0.28, 0.0, 1.0), 1.2);

  // Lamp ignition reach sweep from top corner down to floor pool
  float sweep = smoothstep(reach + 0.18, reach - 0.22, normAlong);

  // Lamp aperture glow at top corner + soft attenuation along length
  float distFade = exp(-normAlong * 0.82);
  float lampGlow = exp(-length(rel) * 3.4) * 0.68;

  return ((cone * streaks + softHalo * n1) * distFade * floorCut * sweep) + lampGlow * clamp(reach, 0.0, 1.0);
}

void main() {
  vec2 uv = v_uv;
  float aspect = u_resolution.x / max(u_resolution.y, 1.0);
  vec2 p = vec2(uv.x * aspect, uv.y);

  // Gentle mouse parallax on beam aim
  float steerX = (u_mouse.x - 0.5) * 0.045;
  vec2 target = vec2((0.5 + steerX * 0.35) * aspect, 0.165);

  // Dual symmetric side spotlights from top-left & top-right corners
  vec2 origL = vec2(0.05 * aspect, 1.06);
  vec2 origR = vec2(0.95 * aspect, 1.06);

  float reach = mix(0.05, 1.25, clamp(u_intensity * 1.08, 0.0, 1.0));
  float beamL = spotlightBeam(p, origL, target, u_time, 1.0, reach);
  float beamR = spotlightBeam(p, origR, target, u_time, -1.0, reach);
  float beams = beamL + beamR;

  // Protect center title readability zone subtly (keep center text super crisp!)
  vec2 titleZone = vec2((uv.x - 0.5) * aspect * 1.4, (uv.y - 0.58) * 2.5);
  float titleMask = mix(0.62, 1.0, smoothstep(0.18, 0.78, length(titleZone)));
  beams *= titleMask;

  // Glowing perspective elliptical spotlight circle on the stage floor where both beams converge!
  vec2 poolDelta = vec2((uv.x - 0.5 - steerX * 0.18) * aspect / 0.145, (uv.y - 0.165) / 0.032);
  float poolDist = length(poolDelta);
  float floorCircleCore = smoothstep(1.06, 0.18, poolDist);
  float floorCircleRim = smoothstep(1.16, 0.92, poolDist) * smoothstep(0.72, 0.96, poolDist) * 0.42;
  float floorOuterGlow = exp(-poolDist * poolDist * 0.42) * 0.36;
  float floorPresence = smoothstep(0.35, 0.95, u_intensity);
  float poolEnergy = (floorCircleCore * 0.78 + floorCircleRim + floorOuterGlow) * floorPresence;

  // Floating dust motes illuminated inside the two diagonal beams
  vec2 dustUv = vec2(uv.x * aspect, uv.y) * 20.0;
  dustUv.y -= u_time * 0.24;
  dustUv.x += sin(u_time * 0.3 + floor(dustUv.y)) * 0.16;
  vec2 cell = floor(dustUv);
  vec2 f = fract(dustUv) - 0.5;
  float rnd = hash(cell);
  float speck = smoothstep(0.10, 0.0, length(f + (vec2(hash(cell + 7.1), hash(cell + 13.7)) - 0.5) * 0.55));
  float twinkle = 0.5 + 0.5 * sin(u_time * (1.8 + rnd * 2.8) + rnd * 25.0);
  float dust = speck * step(0.85, rnd) * twinkle * clamp(beams * u_intensity * 2.1, 0.0, 1.0);

  // Abyssal unlit stage background
  vec3 bg = vec3(0.020, 0.017, 0.028);
  vec3 beamCol = mix(u_color2, u_color1, clamp(beams * 0.65, 0.0, 1.0));
  vec3 poolCol = mix(u_color2, vec3(1.0, 0.93, 0.88), clamp(floorCircleCore * 0.85, 0.0, 1.0));

  vec3 col = bg;
  col += beamCol * beams * u_intensity * 0.78;
  col += poolCol * poolEnergy * u_intensity;
  col += vec3(1.0, 0.95, 0.91) * dust * 0.9;

  // Subtle cinema vignette & fine film grain
  vec2 vigUv = uv * 2.0 - 1.0;
  float vignette = 1.0 - dot(vigUv * vec2(0.45, 0.42), vigUv * vec2(0.45, 0.42));
  col *= clamp(vignette, 0.52, 1.04);

  float grain = (hash(uv * u_resolution + fract(u_time)) - 0.5) * 0.014;
  col += grain;

  gl_FragColor = vec4(max(col, 0.0), 1.0);
}
`;

export function LightRays({
  className = "",
  rayColor = [0.96, 0.87, 0.82],
  secondaryColor = [0.68, 0.42, 0.49],
  intensity = 0.92,
}: LightRaysProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const targetIntensityRef = useRef(intensity);
  const colorsRef = useRef({ rayColor, secondaryColor });

  useEffect(() => {
    targetIntensityRef.current = intensity;
  }, [intensity]);

  useEffect(() => {
    colorsRef.current = { rayColor, secondaryColor };
  }, [rayColor, secondaryColor]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl =
      canvas.getContext("webgl2", { antialias: false, alpha: false }) ||
      canvas.getContext("webgl", { antialias: false, alpha: false });
    if (!gl) return;

    const compile = (type: number, source: string) => {
      const sh = gl.createShader(type);
      if (!sh) return null;
      gl.shaderSource(sh, source);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        gl.deleteShader(sh);
        return null;
      }
      return sh;
    };

    const vs = compile(gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = compile(gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    if (!vs || !fs) return;

    const prog = gl.createProgram();
    if (!prog) return;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;

    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    const posLoc = gl.getAttribLocation(prog, "a_position");
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const uTime = gl.getUniformLocation(prog, "u_time");
    const uRes = gl.getUniformLocation(prog, "u_resolution");
    const uMouse = gl.getUniformLocation(prog, "u_mouse");
    const uColor1 = gl.getUniformLocation(prog, "u_color1");
    const uColor2 = gl.getUniformLocation(prog, "u_color2");
    const uIntensity = gl.getUniformLocation(prog, "u_intensity");

    const targetMouse = { x: 0.5, y: 0.5 };
    const smoothMouse = { x: 0.5, y: 0.5 };
    let smoothIntensity = targetIntensityRef.current;

    const handleResize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = Math.max(1, Math.floor(canvas.clientWidth * dpr));
      const h = Math.max(1, Math.floor(canvas.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, w, h);
    };

    const handlePointerMove = (e: PointerEvent) => {
      targetMouse.x = e.clientX / Math.max(window.innerWidth, 1);
      targetMouse.y = 1.0 - e.clientY / Math.max(window.innerHeight, 1);
    };

    handleResize();
    window.addEventListener("resize", handleResize);
    window.addEventListener("pointermove", handlePointerMove, { passive: true });

    let rafId = 0;
    const startTime = performance.now();

    const render = (now: number) => {
      const elapsed = (now - startTime) * 0.001;
      smoothMouse.x += (targetMouse.x - smoothMouse.x) * 0.045;
      smoothMouse.y += (targetMouse.y - smoothMouse.y) * 0.045;

      const targetI = targetIntensityRef.current;
      const lerpRate = targetI > smoothIntensity ? 0.075 : 0.055;
      smoothIntensity += (targetI - smoothIntensity) * lerpRate;

      const { rayColor: c1, secondaryColor: c2 } = colorsRef.current;

      gl.uniform1f(uTime, elapsed);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform2f(uMouse, smoothMouse.x, smoothMouse.y);
      gl.uniform3f(uColor1, c1[0], c1[1], c1[2]);
      gl.uniform3f(uColor2, c2[0], c2[1], c2[2]);
      gl.uniform1f(uIntensity, smoothIntensity);

      gl.drawArrays(gl.TRIANGLES, 0, 6);
      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("pointermove", handlePointerMove);
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`block h-full w-full ${className}`}
    />
  );
}
