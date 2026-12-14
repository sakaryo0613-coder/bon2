import React from "react";
import { AbsoluteFill } from "remotion";
import { E, T, TIMES, env } from "../lib/audio";
import { clamp, ease, hash, inv, prog } from "../lib/anim";
import { C, F } from "../lib/theme";
import { GREETINGS, SCENE_TITLES } from "../lib/text";
import { SectionTitle } from "../components/Common";

const CODES = ["EN", "JA", "FR", "ES", "ZH", "KO", "IT", "PT", "RU", "AR", "HI", "DE", "TR", "VI", "EL", "SV", "SW"];
const NOTES = E.bell.filter((b) => b[0] >= T(16) && b[0] < T(20));
const ROLL = E.snare.filter((s) => s[0] >= T(18) && s[0] < T(20)).map((s) => s[0]);
const GAP = T(19, 12); // the beat of silence before the drop
const DROP = T(20);
const VORTEX = T(18);

const CX = 1080;
const CY = 520;

// Fibonacci sphere: even distribution of the words
const POS = GREETINGS.map((_, i) => {
  const n = GREETINGS.length;
  const y = 1 - ((i + 0.5) / n) * 2;
  const r = Math.sqrt(1 - y * y);
  const phi = i * Math.PI * (3 - Math.sqrt(5));
  return { x: Math.cos(phi) * r, y: y * 0.9, z: Math.sin(phi) * r };
});

const BOKEH = Array.from({ length: 46 }, (_, i) => ({
  x: hash(i * 1.3) * 1920,
  y: hash(i * 2.7) * 1080,
  r: 6 + hash(i * 4.1) * 38,
  z: 0.3 + hash(i * 5.9) * 0.7,
  c: [C.coral, C.lavender, C.gold, C.sky][i % 4],
}));

export const Understand: React.FC<{ t: number }> = ({ t }) => {
  const fadeIn = inv(29.95, 30.35, t);
  const v = ease.inCubic(inv(VORTEX, GAP - 0.05, t));
  const theta = 0.32 * (t - 30) + Math.pow(Math.max(0, t - VORTEX), 3) * 0.9;
  const tilt = -0.28;
  const R = 470 * (1 - v * 0.94);
  const focal = 1200;
  const noteE = env(TIMES.bell, t, 0.4, 30);

  if (t >= GAP) {
    // silence: everything implodes into a single point
    const p = inv(GAP, DROP, t);
    return (
      <AbsoluteFill style={{ background: "#000" }}>
        <svg width={1920} height={1080}>
          <circle cx={960} cy={540} r={(1 - ease.inCubic(p)) * 420} fill="none" stroke={C.coral} strokeWidth={1.5} opacity={0.15 + p * 0.6} />
          <circle cx={960} cy={540} r={3 + p * 9} fill={C.coralLight} />
        </svg>
      </AbsoluteFill>
    );
  }

  const words = GREETINGS.map((w, i) => {
    const tn = NOTES[i]?.[0] ?? 99;
    const P = POS[i];
    const cx = P.x * Math.cos(theta) + P.z * Math.sin(theta);
    const cz = -P.x * Math.sin(theta) + P.z * Math.cos(theta);
    const cy = P.y * Math.cos(tilt) - cz * Math.sin(tilt);
    const z2 = P.y * Math.sin(tilt) + cz * Math.cos(tilt);
    const s = focal / (focal + z2 * R);
    return { w, i, tn, x: CX + cx * R * s, y: CY + cy * R * s, s, z: z2 };
  }).sort((a, b) => b.z - a.z);

  const glow = 0.12 + v * 0.5 + noteE * 0.08;

  return (
    <AbsoluteFill style={{ background: C.bg, opacity: fadeIn, overflow: "hidden" }}>
      <AbsoluteFill
        style={{
          background: `radial-gradient(circle at ${CX}px ${CY}px, rgba(217,119,87,${glow}) 0%, rgba(110,80,160,${0.1 + v * 0.1}) 30%, rgba(11,10,9,0) ${62 - v * 20}%)`,
        }}
      />
      {/* bokeh */}
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <defs>
          {[C.coral, C.lavender, C.gold, C.sky].map((c, i) => (
            <radialGradient key={i} id={`bk${i}`}>
              <stop offset="0%" stopColor={c} stopOpacity={0.5} />
              <stop offset="70%" stopColor={c} stopOpacity={0.12} />
              <stop offset="100%" stopColor={c} stopOpacity={0} />
            </radialGradient>
          ))}
        </defs>
        {BOKEH.map((b, i) => {
          const sp = 14 * b.z;
          const x = (b.x + (t - 30) * sp * (i % 2 ? 1 : -1) + 1920) % 1920;
          const y = (b.y - (t - 30) * sp * 0.6 + 1080) % 1080;
          const pull = v * 0.85;
          return (
            <circle
              key={i}
              cx={x + (CX - x) * pull}
              cy={y + (CY - y) * pull}
              r={b.r * (1 - pull * 0.6)}
              fill={`url(#bk${i % 4})`}
              opacity={0.25 + 0.35 * b.z}
            />
          );
        })}
        {/* listening core + roll ticks */}
        <circle cx={CX} cy={CY} r={56 + noteE * 10} fill="none" stroke={C.coral} strokeWidth={1.5} opacity={0.6} />
        <circle cx={CX} cy={CY} r={5 + noteE * 4 + v * 6} fill={C.coralLight} />
        {ROLL.map((ts, i) => {
          if (t < ts) return null;
          const a = (i / ROLL.length) * Math.PI * 2 - Math.PI / 2;
          const f = Math.exp(-(t - ts) / 0.2);
          const r1 = 120;
          const r2 = 138 + f * 18;
          return (
            <line
              key={i}
              x1={CX + Math.cos(a) * r1}
              y1={CY + Math.sin(a) * r1}
              x2={CX + Math.cos(a) * r2}
              y2={CY + Math.sin(a) * r2}
              stroke={f > 0.3 ? C.ivory : C.coral}
              strokeWidth={3}
              strokeLinecap="round"
            />
          );
        })}
        {/* threads from the core to the newest words */}
        {words.map((wd) => {
          const age = t - wd.tn;
          if (age < 0 || age > 1.2) return null;
          return (
            <line key={`l${wd.i}`} x1={CX} y1={CY} x2={wd.x} y2={wd.y} stroke={C.coral} strokeWidth={1} opacity={(1 - age / 1.2) * 0.6} />
          );
        })}
      </svg>

      {words.map((wd) => {
        const age = t - wd.tn;
        if (age < 0) return null;
        const pop = prog(t, wd.tn, 0.5, ease.outExpo);
        const hot = Math.exp(-age / 0.8);
        const front = clamp((1 - wd.z) / 2);
        const size = 54 * wd.s * (1 + (1 - pop) * 0.6);
        const o = pop * (0.3 + 0.7 * front) * (1 - v * 0.9);
        return (
          <div
            key={wd.i}
            style={{
              position: "absolute",
              left: wd.x,
              top: wd.y,
              transform: "translate(-50%, -50%)",
              textAlign: "center",
              opacity: o,
              whiteSpace: "nowrap",
              filter: v > 0.02 ? `blur(${v * 5}px)` : undefined,
            }}
          >
            <div style={{ fontFamily: F.world, fontSize: size, fontWeight: 400, color: hot > 0.25 ? C.coralLight : C.ivory, lineHeight: 1.1 }}>
              {wd.w}
            </div>
            <div style={{ fontFamily: F.mono, fontSize: 12 * wd.s, letterSpacing: "0.25em", color: C.dim, marginTop: 4, opacity: hot }}>
              {CODES[wd.i]}
            </div>
          </div>
        );
      })}

      <SectionTitle t={t} t0={30.1} {...SCENE_TITLES.understand} x={110} y={160} size={128} out={VORTEX + 0.9} />
      <div
        style={{
          position: "absolute",
          left: 114,
          top: 420,
          fontFamily: F.mono,
          fontSize: 17,
          lineHeight: 1.8,
          color: C.muted,
          opacity: prog(t, 30.9, 0.6) * (1 - prog(t, VORTEX + 0.9, 0.35)),
        }}
      >
        one melody, seventeen greetings —
        <br />
        meaning carried across languages.
      </div>
    </AbsoluteFill>
  );
};
