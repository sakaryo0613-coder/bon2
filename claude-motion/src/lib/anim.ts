import { spring } from "remotion";
import { FPS } from "./audio";

export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a: number, b: number, x: number) => a + (b - a) * x;
export const inv = (a: number, b: number, x: number) => clamp((x - a) / (b - a));
export const mix = lerp;

export const ease = {
  linear: (x: number) => x,
  outCubic: (x: number) => 1 - Math.pow(1 - x, 3),
  inCubic: (x: number) => x * x * x,
  inOutCubic: (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2),
  outExpo: (x: number) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x)),
  inExpo: (x: number) => (x <= 0 ? 0 : Math.pow(2, 10 * x - 10)),
  inOutExpo: (x: number) =>
    x <= 0 ? 0 : x >= 1 ? 1 : x < 0.5 ? Math.pow(2, 20 * x - 10) / 2 : (2 - Math.pow(2, -20 * x + 10)) / 2,
  outBack: (x: number, s = 1.70158) => 1 + (s + 1) * Math.pow(x - 1, 3) + s * Math.pow(x - 1, 2),
  outQuint: (x: number) => 1 - Math.pow(1 - x, 5),
  inOutSine: (x: number) => -(Math.cos(Math.PI * x) - 1) / 2,
};

/** eased progress of an animation that starts at t0 and lasts dur seconds */
export const prog = (t: number, t0: number, dur: number, e: (x: number) => number = ease.outCubic) =>
  e(clamp((t - t0) / dur));

/** physically based spring, 0 -> 1, started at t0 */
export const springAt = (t: number, t0: number, damping = 14, stiffness = 170, mass = 1) =>
  t < t0
    ? 0
    : spring({ frame: (t - t0) * FPS, fps: FPS, config: { damping, stiffness, mass }, durationRestThreshold: 0.001 });

/** deterministic hash -> [0, 1) */
export const hash = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
};

export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** smooth 1D value noise */
export function noise1(x: number, seed = 0) {
  const i = Math.floor(x);
  const f = x - i;
  const a = hash(i + seed * 101.3);
  const b = hash(i + 1 + seed * 101.3);
  const u = f * f * (3 - 2 * f);
  return a + (b - a) * u;
}

/** window: fades in over fin seconds from a, out over fout seconds before b */
export const windowAt = (t: number, a: number, b: number, fin = 0.3, fout = 0.3) =>
  Math.min(inv(a, a + fin, t), 1 - inv(b - fout, b, t));
