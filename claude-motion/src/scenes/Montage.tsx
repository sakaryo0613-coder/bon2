import React from "react";
import { AbsoluteFill } from "remotion";
import { BEAT, E, T, TIMES, env } from "../lib/audio";
import { clamp, ease, inv, prog } from "../lib/anim";
import { C, F } from "../lib/theme";
import { MONTAGE } from "../lib/text";
import { Spark } from "../components/Spark";

const S0 = T(24);
const MOSAIC = S0 + MONTAGE.length * BEAT; // last two beats: snare fill
const FILL = E.snare.filter((s) => s[0] >= MOSAIC - 0.01 && s[0] < T(28)).map((s) => s[0]);
const END = T(28);

type Style = { bg: string; fg: string; accent: string };
const STYLES: Style[] = [
  { bg: C.paper, fg: "#16120F", accent: C.clay },
  { bg: C.coral, fg: C.ivory, accent: "#3A160A" },
  { bg: "#0B0A09", fg: C.coral, accent: C.ivory },
  { bg: "#1A1411", fg: C.ivory, accent: C.coral },
];

const Word: React.FC<{ t: number; k: number }> = ({ t, k }) => {
  const st = STYLES[k % 4];
  const t0 = S0 + k * BEAT;
  const p = prog(t, t0, 0.42, ease.outExpo);
  const local = t - t0;
  const { en, jp } = MONTAGE[k];
  const kick = env(TIMES.kick, t, 0.1);
  const idx = `${String(k + 1).padStart(2, "0")} / ${MONTAGE.length}`;
  const variant = k % 4;
  const scale = 1.16 - 0.16 * p + kick * 0.008;
  const drift = local * 26;

  return (
    <AbsoluteFill style={{ background: st.bg, overflow: "hidden" }}>
      {variant === 2 &&
        [-1, 1].map((d) => (
          <div
            key={d}
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              top: 540 + d * 300 - 170,
              textAlign: "center",
              fontFamily: F.serif,
              fontStyle: "italic",
              fontSize: 330,
              lineHeight: 1,
              color: "transparent",
              WebkitTextStroke: `1.5px rgba(217,119,87,0.35)`,
              transform: `translateX(${d * (60 + drift * 2)}px)`,
              whiteSpace: "nowrap",
            }}
          >
            {en} {en} {en}
          </div>
        ))}
      {variant === 3 && (
        <Spark x={960} y={540} radius={420 + local * 40} rotation={local * 25 + k * 13} opacity={0.14} color={C.coral} />
      )}
      {variant === 1 && (
        <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
          <circle cx={1500} cy={540} r={260 + p * 120} fill="none" stroke={C.ivory} strokeOpacity={0.35} strokeWidth={2} />
          <circle cx={1500} cy={540} r={180 + p * 60} fill="none" stroke={C.ivory} strokeOpacity={0.2} strokeWidth={2} />
        </svg>
      )}

      <div
        style={{
          position: "absolute",
          left: variant === 1 ? 120 : 0,
          right: variant === 1 ? undefined : 0,
          top: 540,
          transform: `translateY(-55%) scale(${scale})`,
          transformOrigin: variant === 1 ? "left center" : "center center",
          textAlign: variant === 1 ? "left" : "center",
          whiteSpace: "nowrap",
        }}
      >
        <div
          style={{
            fontFamily: F.jp,
            fontWeight: 500,
            fontSize: 34,
            letterSpacing: "0.4em",
            color: st.accent,
            marginBottom: 6,
            opacity: prog(t, t0 + 0.04, 0.3),
            paddingLeft: variant === 1 ? 8 : "0.4em",
          }}
        >
          {jp}
        </div>
        <div
          style={{
            fontFamily: variant === 1 ? F.sans : F.serif,
            fontWeight: variant === 1 ? 600 : 400,
            fontStyle: variant === 2 ? "italic" : "normal",
            fontSize: variant === 1 ? 250 : 300,
            lineHeight: 1,
            letterSpacing: variant === 1 ? `${-0.04 + (1 - p) * 0.05}em` : `${(1 - p) * 0.06}em`,
            color: st.fg,
            opacity: clamp(p * 2),
          }}
        >
          {en}
          <span style={{ color: variant === 1 ? "#3A160A" : C.coral }}>.</span>
        </div>
      </div>

      <div
        style={{
          position: "absolute",
          right: 120,
          bottom: 110,
          fontFamily: F.mono,
          fontSize: 18,
          letterSpacing: "0.25em",
          color: st.accent,
          opacity: 0.8,
        }}
      >
        {idx}
      </div>
      <div style={{ position: "absolute", left: 120, bottom: 116, width: 300, height: 3, background: `${st.fg}22` }}>
        <div style={{ width: `${((k + clamp(local / BEAT)) / MONTAGE.length) * 100}%`, height: 3, background: st.accent }} />
      </div>
    </AbsoluteFill>
  );
};

export const Montage: React.FC<{ t: number }> = ({ t }) => {
  const k = Math.floor((t - S0) / BEAT + 1e-6);

  if (t < MOSAIC) {
    const kk = clamp(k, 0, MONTAGE.length - 1);
    const local = t - (S0 + kk * BEAT);
    // the new card wipes in over the previous one
    const wipe = ease.outExpo(clamp(local / 0.14));
    return (
      <AbsoluteFill>
        {kk > 0 && <Word t={t} k={kk - 1} />}
        <AbsoluteFill style={{ clipPath: `inset(0 0 0 ${(1 - wipe) * 100}%)` }}>
          <Word t={t} k={kk} />
        </AbsoluteFill>
      </AbsoluteFill>
    );
  }

  // mosaic: every word at once, filling in with the snare fill, then collapsing into the centre
  const collapse = ease.inExpo(inv(END - 0.32, END, t));
  const cols = 4;
  const cw = 400;
  const ch = 150;
  const gx = 960 - (cols * cw) / 2;
  const gy = 540 - (4 * ch) / 2;
  const shown = FILL.filter((f) => t >= f).length;
  return (
    <AbsoluteFill style={{ background: "#0B0A09" }}>
      <AbsoluteFill style={{ background: `radial-gradient(circle at 960px 540px, rgba(217,119,87,${0.15 + collapse * 0.5}) 0%, rgba(11,10,9,0) 60%)` }} />
      {MONTAGE.map((m, i) => {
        const col = i % cols;
        const row = Math.floor(i / cols);
        const x = gx + col * cw + cw / 2 + (row === 3 ? cw : 0);
        const y = gy + row * ch + ch / 2;
        const appear = clamp(shown / FILL.length * MONTAGE.length - i + 1);
        const fx = x + (960 - x) * collapse;
        const fy = y + (540 - y) * collapse;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: fx,
              top: fy,
              transform: `translate(-50%, -50%) scale(${(0.9 + appear * 0.1) * (1 - collapse * 0.9)})`,
              fontFamily: F.serif,
              fontSize: 76,
              color: i % 3 === 0 ? C.coralLight : C.ivory,
              opacity: appear * (1 - collapse * 0.7),
              whiteSpace: "nowrap",
            }}
          >
            {m.en}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

export const MONTAGE_END = END;
