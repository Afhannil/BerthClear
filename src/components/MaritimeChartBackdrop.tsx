"use client";

import { useEffect, useRef } from "react";

interface PortNode {
  nx: number;
  ny: number;
  period: number;
  offset: number;
  ringColor: string;
  spriteIdx: number;
}

const PORTS: PortNode[] = [
  { nx: 0.14, ny: 0.25, period: 5.8, offset: 0.4, ringColor: "rgba(246, 196, 101,", spriteIdx: 1 },
  { nx: 0.49, ny: 0.18, period: 6.6, offset: 2.0, ringColor: "rgba(255, 120, 73,", spriteIdx: 2 },
  { nx: 0.86, ny: 0.29, period: 6.0, offset: 3.4, ringColor: "rgba(56, 232, 198,", spriteIdx: 0 },
  { nx: 0.22, ny: 0.78, period: 6.4, offset: 1.5, ringColor: "rgba(56, 232, 198,", spriteIdx: 0 },
  { nx: 0.78, ny: 0.74, period: 5.6, offset: 4.2, ringColor: "rgba(246, 196, 101,", spriteIdx: 1 },
];

const LANES: Array<[number, number, number, number, string]> = [
  [0, 1, 0.045, 1, "rgba(246, 196, 101, 0.28)"],
  [1, 2, 0.042, 0, "rgba(56, 232, 198, 0.26)"],
  [3, 4, 0.038, 2, "rgba(255, 120, 73, 0.24)"],
  [0, 3, 0.040, 1, "rgba(246, 196, 101, 0.18)"],
];

function makeSoftBeacon(core: string, mid: string): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = 48;
  c.height = 48;
  const g = c.getContext("2d");
  if (!g) return c;
  const grad = g.createRadialGradient(24, 24, 1.5, 24, 24, 24);
  grad.addColorStop(0, core);
  grad.addColorStop(0.38, mid);
  grad.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 48, 48);
  return c;
}

function bakeTwilightHarborChart(w: number, h: number): HTMLCanvasElement {
  const off = document.createElement("canvas");
  off.width = Math.max(1, Math.floor(w));
  off.height = Math.max(1, Math.floor(h));
  const ctx = off.getContext("2d");
  if (!ctx) return off;

  // Deep Sunset Mahogany Bronze blending into Lagoon Harbor Twilight
  const base = ctx.createLinearGradient(0, 0, w, h);
  base.addColorStop(0, "#241411");
  base.addColorStop(0.38, "#1c171b");
  base.addColorStop(0.72, "#12242b");
  base.addColorStop(1, "#1e1513");
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, w, h);

  // Warm Sunset Tangerine & Brass Dusk bloom (top left)
  const g1 = ctx.createRadialGradient(w * 0.16, h * 0.16, 0, w * 0.16, h * 0.16, w * 0.56);
  g1.addColorStop(0, "rgba(255, 120, 73, 0.24)");
  g1.addColorStop(0.42, "rgba(246, 196, 101, 0.11)");
  g1.addColorStop(1, "rgba(20, 14, 14, 0)");
  ctx.fillStyle = g1;
  ctx.fillRect(0, 0, w, h);

  // Luminous Seafoam Lagoon bloom (mid right)
  const g2 = ctx.createRadialGradient(w * 0.84, h * 0.34, 0, w * 0.84, h * 0.34, w * 0.52);
  g2.addColorStop(0, "rgba(56, 232, 198, 0.18)");
  g2.addColorStop(0.48, "rgba(18, 95, 92, 0.09)");
  g2.addColorStop(1, "rgba(18, 36, 43, 0)");
  ctx.fillStyle = g2;
  ctx.fillRect(0, 0, w, h);

  // Burnished Heritage Gold horizon glow (bottom center)
  const g3 = ctx.createRadialGradient(w * 0.52, h * 0.86, 0, w * 0.52, h * 0.86, w * 0.50);
  g3.addColorStop(0, "rgba(246, 196, 101, 0.17)");
  g3.addColorStop(0.5, "rgba(200, 75, 49, 0.07)");
  g3.addColorStop(1, "rgba(20, 14, 14, 0)");
  ctx.fillStyle = g3;
  ctx.fillRect(0, 0, w, h);

  // Fine nautical latitude & longitude chart hairlines
  const step = Math.max(76, Math.floor(Math.min(w, h) / 9));
  ctx.strokeStyle = "rgba(246, 196, 101, 0.045)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = step; x < w; x += step) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
  }
  for (let y = step; y < h; y += step) {
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
  }
  ctx.stroke();

  // Subtle compass rose rings
  const cx = w * 0.5;
  const cy = h * 0.46;
  ctx.strokeStyle = "rgba(246, 196, 101, 0.085)";
  ctx.beginPath();
  ctx.arc(cx, cy, Math.min(w, h) * 0.28, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, Math.min(w, h) * 0.43, 0, Math.PI * 2);
  ctx.stroke();

  return off;
}

export function MaritimeChartBackdrop() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;

    const sprites = [
      makeSoftBeacon("rgba(220, 255, 248, 0.96)", "rgba(56, 232, 198, 0.46)"),
      makeSoftBeacon("rgba(255, 246, 220, 0.96)", "rgba(246, 196, 101, 0.46)"),
      makeSoftBeacon("rgba(255, 234, 224, 0.96)", "rgba(255, 120, 73, 0.46)"),
    ];

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let bgChart = bakeTwilightHarborChart(width, height);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      bgChart = bakeTwilightHarborChart(width, height);
    };

    resize();

    let tMx = 0;
    let tMy = 0;
    let mx = 0;
    let my = 0;

    const onMove = (e: MouseEvent) => {
      tMx = (e.clientX / Math.max(1, width) - 0.5) * 16;
      tMy = (e.clientY / Math.max(1, height) - 0.5) * 12;
    };

    window.addEventListener("resize", resize);
    window.addEventListener("mousemove", onMove, { passive: true });

    let rafId = 0;
    let paused = false;
    const t0 = performance.now();

    const onVisibility = () => {
      paused = document.hidden;
      if (!paused) rafId = requestAnimationFrame(draw);
    };
    document.addEventListener("visibilitychange", onVisibility);

    const draw = (now: number) => {
      if (paused) return;
      const elapsed = (now - t0) * 0.001;
      mx += (tMx - mx) * 0.04;
      my += (tMy - my) * 0.04;

      ctx.drawImage(bgChart, 0, 0, width, height);

      // Gentle animated ocean bathymetry contour waves
      for (let wIdx = 0; wIdx < 3; wIdx++) {
        const yBase = height * (0.26 + wIdx * 0.25) + my * (0.3 + wIdx * 0.15);
        ctx.beginPath();
        for (let x = 0; x <= width; x += 64) {
          const y =
            yBase +
            Math.sin(x * 0.0036 + elapsed * (0.42 + wIdx * 0.1) + wIdx * 1.5) *
              18;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle =
          wIdx === 1
            ? "rgba(255, 120, 73, 0.14)"
            : wIdx === 0
            ? "rgba(246, 196, 101, 0.13)"
            : "rgba(56, 232, 198, 0.13)";
        ctx.lineWidth = 1.25;
        ctx.stroke();
      }

      // Dashed great circle shipping lanes & traveling cargo beacons
      for (let i = 0; i < LANES.length; i++) {
        const [aIdx, bIdx, speed, spriteIdx, stroke] = LANES[i];
        const a = PORTS[aIdx];
        const b = PORTS[bIdx];
        const x0 = a.nx * width + mx * 0.45;
        const y0 = a.ny * height + my * 0.45;
        const x1 = b.nx * width + mx * 0.45;
        const y1 = b.ny * height + my * 0.45;
        const cx = (x0 + x1) * 0.5 + mx * 0.35;
        const cy = (y0 + y1) * 0.5 - (i % 2 === 0 ? 78 : -58) + my * 0.35;

        ctx.save();
        ctx.setLineDash([5, 7]);
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.quadraticCurveTo(cx, cy, x1, y1);
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 1.25;
        ctx.stroke();
        ctx.restore();

        const t = (elapsed * speed + i * 0.27) % 1;
        const inv = 1 - t;
        const px = inv * inv * x0 + 2 * inv * t * cx + t * t * x1;
        const py = inv * inv * y0 + 2 * inv * t * cy + t * t * y1;
        ctx.drawImage(sprites[spriteIdx], px - 15, py - 15, 30, 30);
      }

      // Glowing port buoy ripples
      for (let i = 0; i < PORTS.length; i++) {
        const p = PORTS[i];
        const px = p.nx * width + mx * 0.45;
        const py = p.ny * height + my * 0.45;
        const cyc = ((elapsed + p.offset) % p.period) / p.period;
        const rad = 8 + cyc * 54;
        const alpha = (1 - cyc) * 0.34;

        ctx.beginPath();
        ctx.arc(px, py, rad, 0, Math.PI * 2);
        ctx.strokeStyle = `${p.ringColor} ${alpha.toFixed(3)})`;
        ctx.lineWidth = 1.2;
        ctx.stroke();

        ctx.drawImage(sprites[p.spriteIdx], px - 11, py - 11, 22, 22);
      }

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", onMove);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none select-none"
    />
  );
}
