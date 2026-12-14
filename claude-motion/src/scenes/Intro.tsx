import React from "react";
import { AbsoluteFill } from "remotion";
import { E, T, mtof, noteName, rmsAt } from "../lib/audio";
import { clamp, ease, inv, prog, springAt } from "../lib/anim";
import { C, F } from "../lib/theme";
import { INTRO_LINES } from "../lib/text";
import { RAYS, RAY_COUNT, RAY_ORDER, Spark } from "../components/Spark";

const CX = 960;
const CY = 420;
const RADIUS = 175;

/** the 16 bell pings of bars 0-3: one ray each */
const PINGS = E.bell.filter((b) => b[0] < T(4)).slice(0, RAY_COUNT);

export const Intro: React.FC<{ t: number }> = ({ t }) => {
  // exit: spark rushes toward the camera
  const exit = prog(t, 6.85, 0.75, ease.inCubic);
  const textOut = 1 - prog(t, 6.7, 0.45, ease.inCubic);

  const reveal = new Array(RAY_COUNT).fill(0);
  const highlight = new Array(RAY_COUNT).fill(0);
  PINGS.forEach(([tp], k) => {
    const ray = RAY_ORDER[k];
    reveal[ray] = springAt(t, tp, 10, 150);
    highlight[ray] = t >= tp ? Math.exp(-(t - tp) / 0.25) : 0;
  });

  const spin = t * 6 + Math.pow(Math.max(0, t - 5.6), 3) * 40;
  const scale = 1 + exit * 9;
  const level = rmsAt(t);
  const pulse = PINGS.reduce((a, [tp]) => (t >= tp ? Math.max(a, Math.exp(-(t - tp) / 0.18)) : a), 0);

  return (
    <AbsoluteFill style={{ background: C.bg, overflow: "hidden" }}>
      {/* warm ambient glow that grows with the pad */}
      <AbsoluteFill
        style={{
          background: `radial-gradient(circle at ${CX}px ${CY}px, rgba(217,119,87,${0.1 + level * 0.18 + pulse * 0.05}) 0%, rgba(90,36,20,${0.12 + level * 0.1}) 28%, rgba(11,10,9,0) 62%)`,
        }}
      />

      {/* ripples: one per ping */}
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        {PINGS.map(([tp], k) => {
          const age = t - tp;
          if (age < 0 || age > 2.2) return null;
          const p = age / 2.2;
          const r = RADIUS * 0.9 + ease.outCubic(p) * 520;
          return (
            <circle
              key={k}
              cx={CX}
              cy={CY}
              r={r}
              fill="none"
              stroke={C.coral}
              strokeWidth={1.5}
              opacity={Math.pow(1 - p, 2) * 0.55 * textOut}
            />
          );
        })}
      </svg>

      <div style={{ position: "absolute", inset: 0, transform: `scale(${scale})`, transformOrigin: `${CX}px ${CY}px`, opacity: 1 - inv(0.75, 1, exit) }}>
        <Spark
          x={CX}
          y={CY}
          radius={RADIUS * (1 + pulse * 0.025)}
          reveal={reveal}
          highlight={highlight}
          rotation={spin}
          glow={0.5 + pulse * 0.6}
        />
        {/* the pitch of each ping, labelled at the tip of its ray */}
        {PINGS.map(([tp, midi], k) => {
          const age = t - tp;
          if (age < 0 || age > 1.6) return null;
          const ray = RAYS[RAY_ORDER[k]];
          const a = ((ray.angle + spin) * Math.PI) / 180;
          const r = RADIUS * (ray.len + 0.16);
          const o = Math.min(clamp(age / 0.08), 1 - inv(1.0, 1.6, age)) * textOut;
          return (
            <div
              key={k}
              style={{
                position: "absolute",
                left: CX + Math.cos(a) * r,
                top: CY + Math.sin(a) * r,
                transform: `translate(${-50 + 50 * Math.cos(a)}%, ${-50 + 50 * Math.sin(a)}%)`,
                fontFamily: F.mono,
                fontSize: 14,
                letterSpacing: "0.1em",
                color: C.coralLight,
                opacity: o,
                whiteSpace: "nowrap",
              }}
            >
              {noteName(midi)} · {mtof(midi).toFixed(1)} Hz
            </div>
          );
        })}
      </div>

      {/* three lines, one per bar */}
      <div style={{ position: "absolute", left: 0, right: 0, top: 690, textAlign: "center", opacity: textOut }}>
        {INTRO_LINES.map((line, i) => {
          const t0 = T(i + 1) - 0.1;
          const p = prog(t, t0, 0.9, ease.outExpo);
          const last = i === INTRO_LINES.length - 1;
          return (
            <div
              key={i}
              style={{
                fontFamily: F.serif,
                fontStyle: last ? "italic" : "normal",
                fontSize: 62,
                lineHeight: 1.12,
                color: last ? C.coralLight : C.ivory,
                opacity: p,
                transform: `translateY(${(1 - p) * 18}px)`,
                filter: `blur(${(1 - p) * 8}px)`,
                letterSpacing: `${(1 - p) * 0.08}em`,
              }}
            >
              {line.en}
            </div>
          );
        })}
        <div style={{ position: "relative", marginTop: 26, height: 34 }}>
          {INTRO_LINES.map((line, i) => {
            const t0 = T(i + 1) + 0.2;
            const t1 = i < INTRO_LINES.length - 1 ? T(i + 2) : 99;
            const o = Math.min(prog(t, t0, 0.6), 1 - prog(t, t1 - 0.3, 0.3));
            if (o <= 0) return null;
            return (
              <div
                key={i}
                style={{
                  position: "absolute",
                  left: 0,
                  right: 0,
                  fontFamily: F.jp,
                  fontWeight: 300,
                  fontSize: 22,
                  letterSpacing: "0.32em",
                  color: C.muted,
                  opacity: o,
                }}
              >
                {line.jp}
              </div>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};
