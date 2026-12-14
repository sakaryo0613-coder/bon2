import React from "react";
import { AbsoluteFill } from "remotion";
import { E, T, TIMES, env, noteName, spectrumAt } from "../lib/audio";
import { clamp, ease, hash, prog, springAt } from "../lib/anim";
import { C, F } from "../lib/theme";
import { SCENE_TITLES } from "../lib/text";
import { RAY_COUNT, Spark } from "../components/Spark";
import { SectionTitle } from "../components/Common";

const DROP = T(20);
const CX = 1180;
const CY = 540;
const LEAD = E.lead.filter((n) => n[0] >= DROP);
const CLAPS = TIMES.clap.filter((c) => c >= DROP && c < T(24));
const SCALE = [69, 71, 72, 74, 76, 77, 79, 81];
const rOf = (m: number) => 330 + (m - 69) * 14;
const OMEGA = (62 * Math.PI) / 180; // radians per second the roll turns

const PARTICLES = Array.from({ length: 220 }, (_, i) => ({
  a: hash(i * 1.91) * Math.PI * 2,
  v: 500 + hash(i * 3.37) * 1500,
  s: 1.5 + hash(i * 5.13) * 4.5,
  life: 1.2 + hash(i * 7.77) * 1.6,
  c: [C.coral, C.gold, C.ivory, C.coralLight][i % 4],
}));

const Particles: React.FC<{ t: number; t0: number; cx: number; cy: number; n: number; speed?: number; r0?: number }> = ({
  t,
  t0,
  cx,
  cy,
  n,
  speed = 1,
  r0 = 0,
}) => {
  const age = t - t0;
  if (age < 0 || age > 3) return null;
  const k = 3.2;
  return (
    <>
      {PARTICLES.slice(0, n).map((p, i) => {
        if (age > p.life) return null;
        const d = r0 + ((p.v * speed) / k) * (1 - Math.exp(-k * age));
        const o = 1 - age / p.life;
        return <circle key={i} cx={cx + Math.cos(p.a) * d} cy={cy + Math.sin(p.a) * d} r={p.s * (0.6 + o * 0.4)} fill={p.c} opacity={o} />;
      })}
    </>
  );
};

export const Create: React.FC<{ t: number }> = ({ t }) => {
  const kick = env(TIMES.kick, t, 0.13);
  const clap = env(CLAPS, t, 0.18);
  const age = t - DROP;
  const exit = prog(t, 44.85, 0.15);

  const reveal = Array.from({ length: RAY_COUNT }, (_, i) => springAt(t, DROP + i * 0.018, 10, 180));
  const spec = spectrumAt(t);
  const nb = spec.length;

  // where in the melody are we?
  const nowNote = LEAD.find((n) => t >= n[0] && t < n[0] + n[2]);

  return (
    <AbsoluteFill style={{ background: C.bg, overflow: "hidden", opacity: 1 - exit }}>
      <AbsoluteFill
        style={{
          background: `radial-gradient(circle at ${CX}px ${CY}px, rgba(217,119,87,${0.22 + kick * 0.16}) 0%, rgba(120,44,24,${0.22 + kick * 0.08}) 26%, rgba(11,10,9,0) 64%)`,
        }}
      />
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        <defs>
          <linearGradient id="ring" x1="0" x2="1">
            <stop offset="0%" stopColor={C.gold} />
            <stop offset="100%" stopColor={C.coral} />
          </linearGradient>
        </defs>

        {/* rotating geometry, kicked by claps */}
        {[
          { n: 3, r: 720, sp: 9, o: 0.16 },
          { n: 4, r: 800, sp: -6, o: 0.12 },
          { n: 6, r: 640, sp: 4, o: 0.14 },
        ].map((g, gi) => {
          const rr = g.r * (1 + clap * 0.03) * (0.6 + 0.4 * ease.outExpo(clamp(age / 0.9)));
          const rot = (t * g.sp + gi * 20) * (Math.PI / 180);
          const pts = Array.from({ length: g.n }, (_, i) => {
            const a = rot + (i / g.n) * Math.PI * 2 - Math.PI / 2;
            return `${CX + Math.cos(a) * rr},${CY + Math.sin(a) * rr}`;
          }).join(" ");
          return <polygon key={gi} points={pts} fill="none" stroke={C.ivory} strokeOpacity={g.o + clap * 0.12} strokeWidth={1.2} />;
        })}

        {/* shockwaves at the drop */}
        {[0, 0.09, 0.2].map((d, i) => {
          const a2 = age - d;
          if (a2 < 0 || a2 > 1.4) return null;
          const p = ease.outCubic(a2 / 1.4);
          return (
            <circle key={i} cx={CX} cy={CY} r={40 + p * 1350} fill="none" stroke={i === 1 ? C.ivory : C.coral} strokeWidth={(1 - p) * 26 + 1} opacity={1 - p} />
          );
        })}

        {/* pitch guide rings */}
        {SCALE.map((m) => (
          <circle key={m} cx={CX} cy={CY} r={rOf(m)} fill="none" stroke={C.ivory} strokeOpacity={m === 69 || m === 81 ? 0.1 : 0.05} strokeWidth={1} />
        ))}

        {/* radial piano roll: the hook drawn as it plays (playhead at 12 o'clock) */}
        {LEAD.map(([ts, m, d], i) => {
          if (ts > t) return null;
          const end = Math.min(ts + d, t);
          const aS = -Math.PI / 2 - (t - ts) * OMEGA;
          const aE = -Math.PI / 2 - (t - end) * OMEGA;
          const r = rOf(m);
          const fade = clamp(1 - (t - end) / 3.8);
          if (fade <= 0) return null;
          const playing = t < ts + d;
          const x0 = CX + Math.cos(aS) * r;
          const y0 = CY + Math.sin(aS) * r;
          const x1 = CX + Math.cos(aE) * r;
          const y1 = CY + Math.sin(aE) * r;
          const large = aE - aS > Math.PI ? 1 : 0;
          const dpath = `M ${x0} ${y0} A ${r} ${r} 0 ${large} 1 ${x1 + 0.01} ${y1}`;
          return (
            <g key={i} opacity={fade}>
              {playing && <path d={dpath} stroke={C.coral} strokeOpacity={0.35} strokeWidth={26} fill="none" strokeLinecap="round" />}
              <path d={dpath} stroke={playing ? C.ivory : C.coral} strokeWidth={10} fill="none" strokeLinecap="round" />
            </g>
          );
        })}
        <line x1={CX} y1={CY - rOf(69) + 24} x2={CX} y2={CY - rOf(81) - 24} stroke={C.ivory} strokeOpacity={0.5} strokeWidth={1.5} strokeDasharray="3 5" />

        {/* spectrum ring */}
        <g transform={`rotate(${t * 12} ${CX} ${CY})`}>
          {Array.from({ length: nb * 2 }, (_, i) => {
            const v = spec[i < nb ? i : nb * 2 - 1 - i];
            const a = (i / (nb * 2)) * Math.PI * 2;
            const r1 = 168;
            const r2 = r1 + 8 + v * 110 * clamp(age / 0.4);
            return (
              <line
                key={i}
                x1={CX + Math.cos(a) * r1}
                y1={CY + Math.sin(a) * r1}
                x2={CX + Math.cos(a) * r2}
                y2={CY + Math.sin(a) * r2}
                stroke="url(#ring)"
                strokeWidth={6}
                strokeLinecap="round"
              />
            );
          })}
        </g>

        <Particles t={t} t0={DROP} cx={CX} cy={CY} n={220} />
        {CLAPS.map((c, i) => (
          <Particles key={i} t={t} t0={c} cx={CX} cy={CY} n={48} speed={0.35} r0={300} />
        ))}
      </svg>

      <Spark x={CX} y={CY} radius={118 * (1 + kick * 0.06)} reveal={reveal} rotation={t * 30} glow={0.8 + kick * 0.6} />

      {/* the note currently sounding */}
      {nowNote && (
        <div
          style={{
            position: "absolute",
            left: CX + 26,
            top: CY - rOf(nowNote[1]) - 34,
            fontFamily: F.mono,
            fontSize: 18,
            letterSpacing: "0.2em",
            color: C.ivory,
          }}
        >
          {noteName(nowNote[1])}
        </div>
      )}

      <SectionTitle t={t} t0={DROP + 0.25} {...SCENE_TITLES.create} x={110} y={330} size={190} />
      <div
        style={{
          position: "absolute",
          left: 114,
          top: 660,
          fontFamily: F.mono,
          fontSize: 17,
          lineHeight: 1.8,
          color: C.muted,
          opacity: prog(t, DROP + 1.2, 0.6),
        }}
      >
        the hook, drawn while it plays —
        <br />
        pitch → radius, time → angle.
      </div>
    </AbsoluteFill>
  );
};
