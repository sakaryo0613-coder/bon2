import React from "react";
import { AbsoluteFill } from "remotion";
import { AUDIO, BEAT, E, FPS, T, TIMES, count, env, highAt, idxBefore, lowAt, rmsAt, spectrumAt, waveSlice } from "../lib/audio";
import { clamp, ease, prog } from "../lib/anim";
import { C, F } from "../lib/theme";
import { SCENE_TITLES } from "../lib/text";
import { Grid, Panel, SectionTitle, fmt } from "../components/Common";

const S0 = T(12);
const BLIPS = TIMES.blip;
const NOTE_TIMES = [...TIMES.arp, ...TIMES.bass, ...TIMES.lead, ...TIMES.bell].sort((a, b) => a - b);

const smooth = (f: (t: number) => number, t: number) => {
  let s = 0;
  for (let i = 0; i < 6; i++) s += f(t - i / FPS);
  return s / 6;
};

const Arc: React.FC<{ cx: number; cy: number; r: number; v: number; color: string; w?: number }> = ({ cx, cy, r, v, color, w = 12 }) => {
  const a0 = Math.PI * 0.75;
  const sweep = Math.PI * 1.5;
  const pt = (a: number) => [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
  const arc = (frac: number) => {
    const a1 = a0 + sweep * clamp(frac, 0.0001, 1);
    const [x0, y0] = pt(a0);
    const [x1, y1] = pt(a1);
    return `M ${x0} ${y0} A ${r} ${r} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${x1} ${y1}`;
  };
  return (
    <>
      <path d={arc(1)} stroke={C.faint} strokeWidth={w} fill="none" strokeLinecap="round" />
      <path d={arc(v)} stroke={color} strokeWidth={w} fill="none" strokeLinecap="round" />
    </>
  );
};

export const Data: React.FC<{ t: number }> = ({ t }) => {
  const kick = env(TIMES.kick, t, 0.12);
  const blipE = env(BLIPS, t, 0.1, S0);
  const exit = prog(t, 29.8, 0.25, ease.inCubic);
  const enter = (k: number) => S0 + k * BEAT * 0.5;
  const frame = Math.round(t * FPS);
  const chordIdx = idxBefore(TIMES.chord, t);
  const chord = chordIdx >= 0 ? E.chord[chordIdx][1] : "";

  // waveform: last 4.5 s scrolling, playhead near the right edge
  const WW = 1000;
  const WH = 220;
  const span = 4.5;
  const ahead = 0.6;
  const wave = waveSlice(t - span, t + ahead);
  const per = AUDIO.analysis.wavePerSec;
  const startIdx = Math.floor((t - span) * per);
  const nBars = 150;
  const bars: { x: number; h: number; past: boolean }[] = [];
  for (let i = 0; i < nBars; i++) {
    const tt = t - span + ((span + ahead) * i) / nBars;
    const j = Math.floor(tt * per) - startIdx;
    let m = 0;
    for (let k = 0; k < 6; k++) m = Math.max(m, wave[j + k] ?? 0);
    bars.push({ x: (i / nBars) * WW, h: tt < 0 ? 0 : m, past: tt <= t });
  }

  const spec = spectrumAt(t);
  const SW = 1000;
  const SH = 330;
  const bw = SW / spec.length;

  const nBlips = count(BLIPS, t, S0);

  return (
    <AbsoluteFill style={{ background: C.bg, overflow: "hidden", opacity: 1 - exit, transform: `scale(${1 - exit * 0.04})` }}>
      <AbsoluteFill style={{ background: `radial-gradient(circle at 1300px 700px, rgba(217,119,87,${0.06 + kick * 0.05}) 0%, rgba(11,10,9,0) 60%)` }} />
      <Grid t={t} opacity={0.45} drift={20} />

      <SectionTitle t={t} t0={22.55} {...SCENE_TITLES.data} x={110} y={112} size={150} />

      {/* stat tiles */}
      <div style={{ position: "absolute", left: 112, top: 425, display: "grid", gridTemplateColumns: "300px 300px", rowGap: 30 }}>
        {[
          ["FRAME", `${String(frame).padStart(4, "0")}`, ` / 3600`],
          ["NOTES PLAYED", String(count(NOTE_TIMES, t)).padStart(4, "0"), ""],
          ["KEY · TEMPO", "A minor", " · 128"],
          ["CHORD", chord, ""],
        ].map(([k, v, suffix], i) => {
          const p = prog(t, enter(i + 1), 0.5, ease.outExpo);
          return (
            <div key={k} style={{ opacity: p, transform: `translateY(${(1 - p) * 20}px)` }}>
              <div style={{ fontFamily: F.mono, fontSize: 13, letterSpacing: "0.22em", color: C.dim }}>{k}</div>
              <div style={{ fontFamily: F.mono, fontSize: 38, color: C.ivory, marginTop: 6 }}>
                {v}
                <span style={{ fontSize: 20, color: C.dim }}>{suffix}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* energy + data matrix */}
      <Panel x={110} y={640} w={600} h={320} t={t} t0={enter(3)} title="ENERGY · EVENTS" glow={blipE * 0.5}>
        <svg width={600} height={320} style={{ position: "absolute", inset: 0 }}>
          <Arc cx={150} cy={180} r={98} v={smooth(lowAt, t)} color={C.coral} />
          <Arc cx={150} cy={180} r={74} v={smooth(rmsAt, t)} color={C.gold} />
          <Arc cx={150} cy={180} r={50} v={smooth(highAt, t)} color={C.teal} />
          <text x={150} y={188} textAnchor="middle" fontFamily={F.mono} fontSize={22} fill={C.ivory}>
            {Math.round(rmsAt(t) * 100)}
          </text>
          {[
            ["LOW", C.coral],
            ["RMS", C.gold],
            ["HIGH", C.teal],
          ].map(([l, c], i) => (
            <g key={l}>
              <rect x={70 + i * 62} y={286} width={10} height={10} fill={c} />
              <text x={86 + i * 62} y={295} fontFamily={F.mono} fontSize={12} fill={C.dim} letterSpacing="0.1em">
                {l}
              </text>
            </g>
          ))}
          {Array.from({ length: 32 }, (_, i) => {
            const col = i % 8;
            const row = Math.floor(i / 8);
            const lit = i < nBlips;
            const tb = BLIPS[idxBefore(BLIPS, S0 - 1e-6) + 1 + i];
            const fl = lit && tb !== undefined ? Math.exp(-(t - tb) / 0.15) : 0;
            return (
              <rect
                key={i}
                x={322 + col * 32}
                y={96 + row * 40}
                width={20}
                height={20}
                rx={4}
                fill={lit ? (fl > 0.3 ? C.ivory : C.teal) : C.faint}
                opacity={lit ? 0.55 + fl * 0.45 : 1}
                transform={`rotate(0)`}
              />
            );
          })}
          <text x={322} y={286 + 9} fontFamily={F.mono} fontSize={12} fill={C.dim} letterSpacing="0.1em">
            DATA EVENTS · {String(nBlips).padStart(2, "0")}
          </text>
        </svg>
      </Panel>

      {/* waveform */}
      <Panel x={760} y={112} w={1050} h={330} t={t} t0={enter(0)} title="WAVEFORM · THIS SOUNDTRACK · LAST 4.5 s" glow={kick * 0.4}>
        <svg width={WW} height={WH} style={{ position: "absolute", left: 25, top: 70, overflow: "visible" }}>
          {bars.map((b, i) => (
            <rect
              key={i}
              x={b.x}
              y={WH / 2 - (b.h * WH) / 2}
              width={WW / nBars - 2}
              height={Math.max(1.5, b.h * WH)}
              rx={1.5}
              fill={b.past ? C.coral : C.ivory}
              opacity={b.past ? 0.35 + 0.65 * (i / nBars) : 0.15}
            />
          ))}
          <line x1={(span / (span + ahead)) * WW} x2={(span / (span + ahead)) * WW} y1={-14} y2={WH + 14} stroke={C.ivory} strokeWidth={2} />
        </svg>
        <div style={{ position: "absolute", right: 26, top: 18, fontFamily: F.mono, fontSize: 14, color: C.coral, letterSpacing: "0.1em" }}>
          ● {fmt(t * 1000)} ms
        </div>
      </Panel>

      {/* spectrum */}
      <Panel x={760} y={480} w={1050} h={480} t={t} t0={enter(2)} title="SPECTRUM · 48 BANDS · LIVE FFT" glow={kick * 0.4}>
        <svg width={SW} height={SH + 40} style={{ position: "absolute", left: 25, top: 80, overflow: "visible" }}>
          <defs>
            <linearGradient id="specg" x1="0" x2="0" y1="1" y2="0">
              <stop offset="0%" stopColor={C.clay} />
              <stop offset="60%" stopColor={C.coral} />
              <stop offset="100%" stopColor={C.gold} />
            </linearGradient>
          </defs>
          {[0.25, 0.5, 0.75].map((g) => (
            <line key={g} x1={0} x2={SW} y1={SH * (1 - g)} y2={SH * (1 - g)} stroke={C.line} />
          ))}
          {spec.map((v, i) => {
            const h = Math.max(3, v * SH);
            return <rect key={i} x={i * bw + 2} y={SH - h} width={bw - 4} height={h} rx={2} fill="url(#specg)" />;
          })}
          {["32", "64", "125", "250", "500", "1k", "2k", "4k", "8k", "16k"].map((l, i) => (
            <text key={l} x={(i / 9) * (SW - 20) + 4} y={SH + 30} fontFamily={F.mono} fontSize={13} fill={C.dim}>
              {l}
            </text>
          ))}
        </svg>
      </Panel>
    </AbsoluteFill>
  );
};
