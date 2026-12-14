import React from "react";
import { AbsoluteFill } from "remotion";
import { BEAT, STEP, T, TIMES, count, env, since } from "../lib/audio";
import { clamp, ease, prog } from "../lib/anim";
import { C, F } from "../lib/theme";
import { SCENE_TITLES } from "../lib/text";
import { Grid, Panel, SectionTitle, fmt } from "../components/Common";

const CODE = `import numpy as np

SR, BPM = 48_000, 128

def kick(length=0.55):
    t = np.arange(int(length * SR)) / SR
    # pitch dives from 220 Hz down to 44 Hz
    f = 44 + 140*np.exp(-t/0.026) + 36*np.exp(-t/0.11)
    body = np.sin(2*np.pi * np.cumsum(f) / SR)
    click = highpass(noise(t), 2500) * np.exp(-t/0.0035)
    return np.tanh(2 * (body*np.exp(-t/0.36) + 0.4*click))

for beat in range(4 * 32):
    mix.add(kick(), at=beat * 60 / BPM)

mix.sidechain(depth=0.72, release=0.16)
mix.export("music.wav")   # 60.000 s`;

type Tok = { text: string; color: string; idx: number; italic?: boolean };

const RULES: [RegExp, string, boolean?][] = [
  [/^#.*/, C.dim, true],
  [/^"[^"]*"/, C.teal],
  [/^\b(import|as|def|return|for|in|from)\b/, C.coral],
  [/^\b(range|int)\b/, C.lavender],
  [/^\d[\d_]*(\.\d+)?/, C.gold],
  [/^[A-Za-z_]\w*(?=\()/, C.sky],
  [/^[A-Za-z_]\w*/, C.ivory],
  [/^[=+\-*/<>%]+/, C.coralLight],
  [/^\s+/, ""],
  [/^./, C.muted],
];

const LINES: Tok[][] = [];
let tokIdx = 0;
for (const line of CODE.split("\n")) {
  const toks: Tok[] = [];
  let rest = line;
  while (rest.length) {
    for (const [re, color, italic] of RULES) {
      const m = rest.match(re);
      if (m) {
        const ws = color === "";
        toks.push({ text: m[0], color: color || C.ivory, idx: ws ? tokIdx : tokIdx++, italic });
        rest = rest.slice(m[0].length);
        break;
      }
    }
  }
  LINES.push(toks);
}
const TOTAL = tokIdx;
const TYPE_START = T(8, 1);
const TYPE_END = T(11) - STEP;
const NSTEPS = Math.round((TYPE_END - TYPE_START) / STEP);
const RUN = T(11);

// the kick waveform, computed with the same formula as the code on screen
const WAVE = (() => {
  const sr = 12000;
  const n = Math.round(0.55 * sr);
  let ph = 0;
  const out: number[] = [];
  for (let i = 0; i < n; i++) {
    const tt = i / sr;
    const f = 44 + 140 * Math.exp(-tt / 0.026) + 36 * Math.exp(-tt / 0.11);
    ph += (2 * Math.PI * f) / sr;
    const y = Math.tanh(2 * Math.sin(ph) * Math.exp(-tt / 0.36)) / Math.tanh(2);
    if (i % 8 === 0) out.push(y);
  }
  return out;
})();

const LH = 37;

export const Code: React.FC<{ t: number }> = ({ t }) => {
  const kick = env(TIMES.kick, t, 0.12);
  const stepsDone = clamp(Math.floor((t - TYPE_START) / STEP) + 1, 0, NSTEPS);
  const shown = Math.round((TOTAL * stepsDone) / NSTEPS);
  const exit = prog(t, 22.25, 0.35, ease.inCubic);

  let cursorLine = 0;
  LINES.forEach((toks, i) => {
    if (toks.some((k) => k.idx < shown && k.text.trim())) cursorLine = i;
  });
  const blink = ((t - TYPE_START) / BEAT) % 1 < 0.55;

  // waveform playhead: sweeps once per kick
  const sk = since(TIMES.kick, t);
  const sweep = sk === Infinity ? 0 : clamp(sk / (BEAT * 0.95));

  const W = 560;
  const H = 210;
  const path = (from: number, to: number) => {
    const a = Math.floor(from * (WAVE.length - 1));
    const b = Math.floor(to * (WAVE.length - 1));
    let d = "";
    for (let i = a; i <= b; i++) {
      const x = (i / (WAVE.length - 1)) * W;
      const y = H / 2 - WAVE[i] * (H / 2 - 8);
      d += `${i === a ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
    }
    return d;
  };

  const runP = prog(t, RUN + 0.05, 0.3);
  const doneP = prog(t, RUN + BEAT * 2, 0.3);
  const bar = clamp((t - RUN - 0.1) / (BEAT * 1.9));

  return (
    <AbsoluteFill style={{ background: C.bg, overflow: "hidden" }}>
      <AbsoluteFill
        style={{
          background: `radial-gradient(circle at 620px 540px, rgba(217,119,87,${0.07 + kick * 0.06}) 0%, rgba(11,10,9,0) 60%)`,
        }}
      />
      <Grid t={t} opacity={0.5} drift={40} />

      {/* editor */}
      <div style={{ transform: `translateX(${-exit * 60}px)`, opacity: 1 - exit }}>
        <Panel x={110} y={130} w={1010} h={820} t={t} t0={15.0} glow={kick * 0.6}>
          <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 56, borderBottom: `1px solid ${C.line}`, display: "flex", alignItems: "center", paddingLeft: 24, gap: 10 }}>
            {[C.coral, C.gold, C.teal].map((c, i) => (
              <div key={i} style={{ width: 13, height: 13, borderRadius: 13, background: c, opacity: 0.8 }} />
            ))}
            <div style={{ marginLeft: 22, fontFamily: F.mono, fontSize: 16, color: C.muted, letterSpacing: "0.06em" }}>
              synth.py
            </div>
            <div style={{ marginLeft: "auto", marginRight: 24, fontFamily: F.mono, fontSize: 14, color: C.dim, letterSpacing: "0.12em" }}>
              {shown < TOTAL ? "● WRITING" : "✓ SAVED"}
            </div>
          </div>
          {/* current line highlight */}
          <div style={{ position: "absolute", left: 0, right: 0, top: 80 + cursorLine * LH - 4, height: LH, background: "rgba(217,119,87,0.07)", borderLeft: `3px solid ${C.coral}` }} />
          <div style={{ position: "absolute", left: 0, top: 80, fontFamily: F.mono, fontSize: 21, lineHeight: `${LH}px` }}>
            {LINES.map((toks, i) => (
              <div key={i} style={{ display: "flex", whiteSpace: "pre", height: LH }}>
                <span style={{ width: 70, textAlign: "right", paddingRight: 26, color: i === cursorLine ? C.muted : "rgba(244,239,230,0.18)" }}>{i + 1}</span>
                <span>
                  {toks.map((k, j) =>
                    k.idx < shown ? (
                      <span key={j} style={{ color: k.color, fontStyle: k.italic ? "italic" : "normal" }}>
                        {k.text}
                      </span>
                    ) : null,
                  )}
                  {i === cursorLine && (shown < TOTAL || blink) && (
                    <span style={{ display: "inline-block", width: 12, height: 25, marginLeft: 2, background: C.coral, verticalAlign: "-5px", opacity: shown < TOTAL || blink ? 1 : 0 }} />
                  )}
                </span>
              </div>
            ))}
          </div>
          {/* terminal strip */}
          <div
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              bottom: 0,
              height: 92 * runP,
              overflow: "hidden",
              background: "rgba(0,0,0,0.35)",
              borderTop: runP > 0 ? `1px solid ${C.line}` : "none",
              fontFamily: F.mono,
              fontSize: 18,
            }}
          >
            <div style={{ padding: "16px 28px" }}>
              <div style={{ color: C.ivory }}>
                <span style={{ color: C.coral }}>$</span> python synth.py
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 16, marginTop: 10, color: C.muted }}>
                <div style={{ width: 280, height: 6, background: C.faint, borderRadius: 6 }}>
                  <div style={{ width: `${bar * 100}%`, height: 6, background: C.coral, borderRadius: 6 }} />
                </div>
                <span style={{ opacity: doneP, color: C.teal }}>✓ 60.000 s · 48 kHz · 2,880,000 samples</span>
              </div>
            </div>
          </div>
        </Panel>
      </div>

      <div style={{ opacity: 1 - exit, transform: `translateX(${exit * 60}px)` }}>
        <SectionTitle t={t} t0={15.15} {...SCENE_TITLES.code} x={1200} y={150} size={170} />

        {/* output: the waveform the code produces */}
        <Panel x={1200} y={500} w={610} h={330} t={t} t0={15.0 + BEAT * 2} title="OUTPUT · kick()" glow={kick * 0.8}>
          <svg width={W} height={H} style={{ position: "absolute", left: 25, top: 72, overflow: "visible" }}>
            <line x1={0} x2={W} y1={H / 2} y2={H / 2} stroke={C.faint} />
            <path d={path(0, 1)} stroke={C.dim} strokeWidth={1.5} fill="none" />
            {sweep > 0 && sweep < 1 && (
              <>
                <path d={path(0, sweep)} stroke={C.coral} strokeWidth={2.5} fill="none" />
                <line x1={sweep * W} x2={sweep * W} y1={-6} y2={H + 6} stroke={C.ivory} strokeWidth={1.5} opacity={0.8} />
              </>
            )}
          </svg>
          <div style={{ position: "absolute", left: 25, bottom: 18, right: 25, display: "flex", justifyContent: "space-between", fontFamily: F.mono, fontSize: 13, color: C.dim, letterSpacing: "0.1em" }}>
            <span>0 ms</span>
            <span>220 Hz → 44 Hz</span>
            <span>550 ms</span>
          </div>
        </Panel>

        <div style={{ position: "absolute", left: 1204, top: 868, display: "flex", gap: 56, fontFamily: F.mono, opacity: prog(t, 15.0 + BEAT * 3, 0.5) }}>
          {[
            ["KICKS PLAYED", String(count(TIMES.kick, t)).padStart(3, "0")],
            ["SAMPLES", fmt(t * 48000).padStart(9, "0")],
          ].map(([k, v]) => (
            <div key={k}>
              <div style={{ fontSize: 13, letterSpacing: "0.2em", color: C.dim }}>{k}</div>
              <div style={{ fontSize: 40, color: C.ivory, marginTop: 6, letterSpacing: "0.02em" }}>{v}</div>
            </div>
          ))}
        </div>
      </div>
    </AbsoluteFill>
  );
};
