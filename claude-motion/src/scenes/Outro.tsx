import React from "react";
import { AbsoluteFill } from "remotion";
import { E, T } from "../lib/audio";
import { clamp, ease, hash, inv, lerp, prog, springAt } from "../lib/anim";
import { C, F } from "../lib/theme";
import { OUTRO } from "../lib/text";
import { RAY_COUNT, RAY_ORDER, Spark } from "../components/Spark";

const HIT = T(28);
const MOVE = HIT + 0.95;
const BELLS = E.bell.filter((b) => b[0] >= HIT).map((b) => b[0]);

const DUST = Array.from({ length: 60 }, (_, i) => ({
  x: hash(i * 3.1) * 1920,
  y: hash(i * 4.7) * 1080,
  s: 1 + hash(i * 6.3) * 2.2,
  v: 10 + hash(i * 8.9) * 30,
}));

export const Outro: React.FC<{ t: number }> = ({ t }) => {
  const age = t - HIT;
  const reveal = Array.from({ length: RAY_COUNT }, (_, i) => springAt(t, HIT + RAY_ORDER.indexOf(i) * 0.022, 9, 170));
  const highlight = new Array(RAY_COUNT).fill(0);
  BELLS.forEach((tb, k) => {
    if (t >= tb) highlight[RAY_ORDER[(k * 3) % RAY_COUNT]] = Math.max(highlight[RAY_ORDER[(k * 3) % RAY_COUNT]], Math.exp(-(t - tb) / 0.5) * 0.6);
  });
  const bellE = BELLS.reduce((a, tb) => (t >= tb ? Math.max(a, Math.exp(-(t - tb) / 0.6)) : a), 0);

  // lockup: spark slides left, wordmark appears to its right
  const m = prog(t, MOVE, 0.9, ease.inOutCubic);
  const lockSparkX = 676;
  const sx = lerp(960, lockSparkX, m);
  const sy = lerp(500, 470, m);
  const radius = lerp(170, 96, m) * (1 + Math.exp(-Math.max(0, age) / 0.25) * 0.15);
  const word = prog(t, MOVE + 0.25, 0.9, ease.outExpo);
  const tag = prog(t, T(29), 0.9);
  const cred = prog(t, T(30), 0.9);
  const fadeOut = inv(58.6, 59.95, t);

  return (
    <AbsoluteFill style={{ background: C.bg, overflow: "hidden" }}>
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse 60% 70% at ${sx}px ${sy}px, rgba(217,119,87,${0.16 + bellE * 0.06 + Math.exp(-Math.max(0, age) / 0.4) * 0.3}) 0%, rgba(90,36,20,0.12) 35%, rgba(11,10,9,0) 70%)`,
        }}
      />
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        {DUST.map((d, i) => {
          const y = (d.y - age * d.v + 1080 * 4) % 1080;
          return <circle key={i} cx={d.x + Math.sin(age * 0.6 + i) * 10} cy={y} r={d.s} fill={C.coralLight} opacity={0.18 + 0.2 * hash(i * 9.1)} />;
        })}
        {[0, 0.12].map((d, i) => {
          const a2 = age - d;
          if (a2 < 0 || a2 > 1.6) return null;
          const p = ease.outCubic(a2 / 1.6);
          return <circle key={i} cx={960} cy={500} r={60 + p * 1200} fill="none" stroke={i ? C.ivory : C.coral} strokeWidth={(1 - p) * 18 + 1} opacity={(1 - p) * 0.8} />;
        })}
      </svg>

      <Spark x={sx} y={sy} radius={radius} reveal={reveal} highlight={highlight} rotation={-12 + Math.max(0, 1 - m) * age * 30} glow={0.7 + bellE * 0.4} />

      {/* wordmark */}
      <div
        style={{
          position: "absolute",
          left: lockSparkX + 128,
          top: 470,
          transform: "translateY(-54%)",
          fontFamily: F.serif,
          fontSize: 236,
          lineHeight: 1,
          color: C.ivory,
          letterSpacing: "-0.012em",
          whiteSpace: "nowrap",
          clipPath: `inset(-20% ${(1 - word) * 100}% -20% 0)`,
        }}
      >
        {[...OUTRO.word].map((ch, i) => {
          const p = prog(t, MOVE + 0.25 + i * 0.05, 0.8, ease.outExpo);
          return (
            <span key={i} style={{ display: "inline-block", transform: `translateY(${(1 - p) * 30}px)`, opacity: clamp(p * 1.5) }}>
              {ch}
            </span>
          );
        })}
      </div>

      {/* tagline */}
      <div style={{ position: "absolute", left: 0, right: 0, top: 650, textAlign: "center", opacity: tag, transform: `translateY(${(1 - tag) * 16}px)` }}>
        <div style={{ fontFamily: F.serif, fontStyle: "italic", fontSize: 60, color: C.coralLight }}>{OUTRO.tagline}</div>
        <div style={{ fontFamily: F.jp, fontWeight: 300, fontSize: 24, letterSpacing: "0.4em", color: C.muted, marginTop: 14 }}>
          {OUTRO.taglineJp}
        </div>
      </div>

      {/* credits */}
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 92, textAlign: "center", opacity: cred }}>
        <div style={{ fontFamily: F.mono, fontSize: 17, letterSpacing: "0.22em", color: C.muted, display: "flex", justifyContent: "center", gap: 44 }}>
          {OUTRO.credits.map((c, i) => (
            <span key={i} style={{ opacity: prog(t, T(30) + i * 0.15, 0.6) }}>
              {c.toUpperCase()}
            </span>
          ))}
        </div>
        <div style={{ fontFamily: F.jp, fontSize: 18, letterSpacing: "0.2em", color: C.muted, marginTop: 18, opacity: prog(t, T(30) + 0.6, 0.8) }}>
          {OUTRO.creditsJp}
        </div>
      </div>

      <AbsoluteFill style={{ background: "#000", opacity: fadeOut }} />
    </AbsoluteFill>
  );
};
