"use client";

import { useEffect, useRef } from "react";

const BAYER_4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
] as const;

interface DitherAreaProps {
  data: number[];
  color?: string;
  className?: string;
}

function hexToRgb(hex: string): [number, number, number] {
  const cleaned = hex.replace("#", "");
  const full =
    cleaned.length === 3
      ? cleaned
          .split("")
          .map((c) => c + c)
          .join("")
      : cleaned;
  const n = Number.parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function DitherArea({ data, color = "#2E7D32", className }: DitherAreaProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || data.length < 2) return;

    const parent = canvas.parentElement;
    const width = parent?.clientWidth ?? 200;
    const height = parent?.clientHeight ?? 48;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const min = Math.min(...data);
    const max = Math.max(...data);
    const range = max - min || 1;
    const padY = 4;

    const points = data.map((value, i) => {
      const x = (i / (data.length - 1)) * width;
      const y = padY + (1 - (value - min) / range) * (height - padY * 2);
      return { x, y };
    });

    const [r, g, b] = hexToRgb(color);

    // Stippled fill under the curve
    const image = ctx.createImageData(Math.floor(width), Math.floor(height));
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        const t = x / Math.max(width - 1, 1);
        const idx = t * (points.length - 1);
        const i0 = Math.floor(idx);
        const i1 = Math.min(i0 + 1, points.length - 1);
        const frac = idx - i0;
        const curveY =
          (points[i0]?.y ?? height) * (1 - frac) + (points[i1]?.y ?? height) * frac;

        if (y < curveY) continue;

        const density = 0.15 + 0.55 * ((y - curveY) / Math.max(height - curveY, 1));
        const threshold = (BAYER_4[y % 4]?.[x % 4] ?? 0) / 16;
        if (density < threshold) continue;

        const px = (Math.floor(y) * Math.floor(width) + Math.floor(x)) * 4;
        image.data[px] = r;
        image.data[px + 1] = g;
        image.data[px + 2] = b;
        image.data[px + 3] = 180;
      }
    }
    ctx.putImageData(image, 0, 0);

    // Smooth stroke on top
    ctx.beginPath();
    points.forEach((p, i) => {
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.75;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.stroke();
  }, [data, color]);

  return <canvas ref={canvasRef} className={className} aria-hidden />;
}
