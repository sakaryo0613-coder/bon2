import React from "react";
import { hash } from "../lib/anim";
import { C } from "../lib/theme";

export const RAY_COUNT = 16;

/** procedural starburst: 16 tapered rays with slightly irregular angles and lengths */
export const RAYS = Array.from({ length: RAY_COUNT }, (_, i) => {
  const long = i % 2 === 0;
  return {
    angle: (i * 360) / RAY_COUNT + (hash(i * 3.17 + 0.5) - 0.5) * 8,
    len: long ? 0.9 + 0.1 * hash(i * 7.31 + 1) : 0.66 + 0.14 * hash(i * 5.13 + 2),
    width: 0.105 + 0.03 * hash(i * 2.71 + 3),
  };
});

/** the order in which rays are revealed: a stride-7 walk spreads consecutive rays around the circle */
export const RAY_ORDER = Array.from({ length: RAY_COUNT }, (_, k) => (k * 7) % RAY_COUNT);

const R0 = 0.13;

export function rayPath(r1: number, w: number) {
  const w0 = w * 0.42;
  const w1 = w;
  const a = Math.max(r1, R0 + 0.0001);
  return [
    `M ${R0} ${-w0 / 2}`,
    `L ${a} ${-w1 / 2}`,
    `A ${w1 / 2} ${w1 / 2} 0 0 1 ${a} ${w1 / 2}`,
    `L ${R0} ${w0 / 2}`,
    `A ${w0 / 2} ${w0 / 2} 0 0 1 ${R0} ${-w0 / 2}`,
    "Z",
  ].join(" ");
}

export const Spark: React.FC<{
  x: number;
  y: number;
  radius: number;
  /** reveal 0..1 for each ray (by ray index); default all 1 */
  reveal?: number[];
  rotation?: number;
  color?: string;
  glow?: number;
  /** per-ray brightness boost 0..1 */
  highlight?: number[];
  lengthScale?: number;
  opacity?: number;
}> = ({ x, y, radius, reveal, rotation = 0, color = C.coral, glow = 0, highlight, lengthScale = 1, opacity = 1 }) => {
  const id = `sg${Math.round(x)}_${Math.round(y)}`;
  return (
    <svg
      width={radius * 6}
      height={radius * 6}
      viewBox="-3 -3 6 6"
      style={{ position: "absolute", left: x - radius * 3, top: y - radius * 3, overflow: "visible", opacity }}
    >
      <defs>
        <radialGradient id={id}>
          <stop offset="0%" stopColor={color} stopOpacity={0.55} />
          <stop offset="35%" stopColor={color} stopOpacity={0.18} />
          <stop offset="100%" stopColor={color} stopOpacity={0} />
        </radialGradient>
      </defs>
      {glow > 0 && <circle r={2.6} fill={`url(#${id})`} opacity={glow} />}
      <g transform={`rotate(${rotation})`}>
        {RAYS.map((r, i) => {
          const v = reveal ? reveal[i] : 1;
          if (v <= 0.001) return null;
          const len = R0 + (r.len * lengthScale - R0) * v;
          const h = highlight ? highlight[i] : 0;
          return (
            <path
              key={i}
              d={rayPath(len, r.width * Math.min(1, 0.4 + v * 0.6))}
              transform={`rotate(${r.angle})`}
              fill={h > 0.01 ? mixHex(color, C.ivory, h) : color}
            />
          );
        })}
      </g>
    </svg>
  );
};

export function mixHex(a: string, b: string, t: number) {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const ch = (p: number, s: number) => (p >> s) & 255;
  const m = (s: number) => Math.round(ch(pa, s) + (ch(pb, s) - ch(pa, s)) * t);
  return `rgb(${m(16)},${m(8)},${m(0)})`;
}
