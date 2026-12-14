import React from "react";
import { AbsoluteFill } from "remotion";
import { BAR, BEAT, DURATION_FRAMES, FPS, TIMES, env, idxBefore } from "../lib/audio";
import { clamp, ease, inv, prog } from "../lib/anim";
import { C, F } from "../lib/theme";

/** "01 — REASON" label + big serif title revealed letter by letter + Japanese line */
export const SectionTitle: React.FC<{
  t: number;
  t0: number;
  no: string;
  en: string;
  jp: string;
  x: number;
  y: number;
  size?: number;
  color?: string;
  accent?: string;
  out?: number;
  align?: "left" | "center";
}> = ({ t, t0, no, en, jp, x, y, size = 170, color = C.ivory, accent = C.coral, out = Infinity, align = "left" }) => {
  const o = 1 - prog(t, out, 0.35, ease.inCubic);
  if (o <= 0 || t < t0 - 0.01) return null;
  const label = prog(t, t0, 0.5);
  const jpP = prog(t, t0 + 0.35, 0.6);
  const chars = [...en];
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        opacity: o,
        transform: align === "center" ? "translateX(-50%)" : undefined,
        textAlign: align,
      }}
    >
      <div
        style={{
          fontFamily: F.mono,
          fontSize: 18,
          letterSpacing: "0.28em",
          color: accent,
          opacity: label,
          transform: `translateX(${(1 - label) * -16}px)`,
          marginBottom: size * 0.02,
          whiteSpace: "nowrap",
        }}
      >
        {no} — {en.replace(".", "").toUpperCase()}
      </div>
      <div
        style={{
          fontFamily: F.serif,
          fontSize: size,
          lineHeight: 1.0,
          color,
          whiteSpace: "nowrap",
          letterSpacing: "-0.01em",
          paddingBottom: size * 0.12,
          marginBottom: -size * 0.12,
          overflow: "hidden",
        }}
      >
        {chars.map((ch, i) => {
          const p = prog(t, t0 + 0.06 + i * 0.035, 0.6, ease.outExpo);
          return (
            <span
              key={i}
              style={{
                display: "inline-block",
                transform: `translateY(${(1 - p) * 105}%)`,
                opacity: clamp(p * 3),
              }}
            >
              {ch === " " ? " " : ch}
            </span>
          );
        })}
      </div>
      <div
        style={{
          fontFamily: F.jp,
          fontWeight: 300,
          fontSize: Math.max(22, size * 0.16),
          letterSpacing: "0.35em",
          color: C.muted,
          opacity: jpP,
          marginTop: size * 0.1,
          transform: `translateY(${(1 - jpP) * 10}px)`,
          whiteSpace: "nowrap",
        }}
      >
        {jp}
      </div>
    </div>
  );
};

const pad = (n: number, w = 2) => String(Math.floor(n)).padStart(w, "0");

const SECTION_LABELS: [number, string][] = [
  [7.5, "01 / 05  REASON"],
  [15, "02 / 05  CODE"],
  [22.5, "03 / 05  ANALYZE"],
  [30, "04 / 05  UNDERSTAND"],
  [37.5, "05 / 05  CREATE"],
  [45, "∞  EVERYTHING ELSE"],
];

/** small broadcast-style HUD that makes the sync visible: timecode, bar/beat, BPM */
export const HUD: React.FC<{ t: number }> = ({ t }) => {
  const silence = t >= 37.03 && t < 37.5 ? 0 : 1;
  const o = Math.min(inv(7.3, 8.2, t), 1 - inv(51.9, 52.45, t)) * 0.75 * silence;
  if (o <= 0) return null;
  const frame = Math.round(t * FPS);
  const bar = Math.floor(t / BAR);
  const beatInBar = Math.floor((t % BAR) / BEAT);
  const kick = env(TIMES.kick, t, 0.12);
  const label = SECTION_LABELS[Math.max(0, idxBefore(SECTION_LABELS.map((s) => s[0]), t))][1];
  const style: React.CSSProperties = {
    position: "absolute",
    fontFamily: F.mono,
    fontSize: 15,
    letterSpacing: "0.18em",
    color: "#fff",
    whiteSpace: "nowrap",
  };
  return (
    <AbsoluteFill style={{ opacity: o, mixBlendMode: "difference" }}>
      <div style={{ ...style, left: 64, top: 48 }}>
        <span style={{ display: "inline-block", width: 9, height: 9, borderRadius: 9, background: "#fff", marginRight: 12, opacity: 0.5 + kick * 0.5 }} />
        CLAUDE — 60 SECONDS OF CODE
      </div>
      <div style={{ ...style, right: 64, top: 48 }}>{label}</div>
      <div style={{ ...style, left: 64, bottom: 44 }}>
        {pad(t / 60)}:{pad(t % 60)}:{pad(frame % FPS)} &nbsp;·&nbsp; FRAME {pad(frame, 4)} / {DURATION_FRAMES}
      </div>
      <div style={{ ...style, right: 64, bottom: 44, display: "flex", alignItems: "center", gap: 10 }}>
        <span>128 BPM &nbsp;·&nbsp; BAR {pad(bar + 1)}</span>
        {[0, 1, 2, 3].map((i) => (
          <span
            key={i}
            style={{
              display: "inline-block",
              width: 10,
              height: 10,
              border: "1.5px solid #fff",
              background: i === beatInBar ? "#fff" : "transparent",
              opacity: i === beatInBar ? 1 : 0.5,
            }}
          />
        ))}
      </div>
      <div style={{ position: "absolute", left: 64, right: 64, bottom: 28, height: 1, background: "rgba(255,255,255,0.25)" }}>
        <div style={{ width: `${(t / 60) * 100}%`, height: 1, background: "#fff" }} />
      </div>
    </AbsoluteFill>
  );
};

export const Vignette: React.FC<{ strength?: number }> = ({ strength = 0.6 }) => (
  <AbsoluteFill
    style={{
      background: `radial-gradient(ellipse 75% 75% at 50% 50%, rgba(0,0,0,0) 55%, rgba(0,0,0,${strength}) 100%)`,
      pointerEvents: "none",
    }}
  />
);

/** light flash on the big hits */
export const Flash: React.FC<{ t: number }> = ({ t }) => {
  const hits: [number, number, number][] = [
    [15, 0.38, 0.22],
    [30, 0.2, 0.35],
    [37.5, 0.42, 0.22],
    [52.5, 0.3, 0.3],
  ];
  let a = 0;
  for (const [h, amp, d] of hits) {
    if (t >= h) a = Math.max(a, amp * Math.exp(-(t - h) / d));
  }
  if (a < 0.003) return null;
  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(circle at 50% 50%, rgba(255,236,220,${a}) 0%, rgba(238,156,124,${a * 0.6}) 45%, rgba(217,119,87,${a * 0.25}) 100%)`,
        mixBlendMode: "screen",
      }}
    />
  );
};

/** faint drafting grid */
export const Grid: React.FC<{ t: number; opacity?: number; size?: number; drift?: number }> = ({
  t,
  opacity = 1,
  size = 60,
  drift = 12,
}) => {
  const off = (t * drift) % size;
  return (
    <AbsoluteFill
      style={{
        opacity,
        backgroundImage: `linear-gradient(${C.line} 1px, transparent 1px), linear-gradient(90deg, ${C.line} 1px, transparent 1px)`,
        backgroundSize: `${size}px ${size}px`,
        backgroundPosition: `0px ${-off}px`,
        maskImage: "radial-gradient(ellipse 70% 70% at 50% 50%, black 30%, transparent 100%)",
        WebkitMaskImage: "radial-gradient(ellipse 70% 70% at 50% 50%, black 30%, transparent 100%)",
      }}
    />
  );
};

export const Panel: React.FC<{
  x: number;
  y: number;
  w: number;
  h: number;
  t: number;
  t0: number;
  title?: string;
  glow?: number;
  children?: React.ReactNode;
}> = ({ x, y, w, h, t, t0, title, glow = 0, children }) => {
  const p = prog(t, t0, 0.55, ease.outExpo);
  if (p <= 0) return null;
  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: w,
        height: h,
        opacity: p,
        transform: `translateY(${(1 - p) * 40}px) scale(${0.97 + 0.03 * p})`,
        background: "linear-gradient(180deg, rgba(30,26,23,0.92), rgba(18,16,14,0.92))",
        border: `1px solid rgba(244,239,230,${0.09 + glow * 0.25})`,
        borderRadius: 18,
        boxShadow: `0 30px 80px rgba(0,0,0,0.45), 0 0 ${40 * glow}px rgba(217,119,87,${glow * 0.35})`,
        overflow: "hidden",
      }}
    >
      {title && (
        <div
          style={{
            position: "absolute",
            left: 24,
            top: 18,
            fontFamily: F.mono,
            fontSize: 14,
            letterSpacing: "0.2em",
            color: C.dim,
          }}
        >
          {title}
        </div>
      )}
      {children}
    </div>
  );
};

export const fmt = (n: number) => Math.floor(n).toLocaleString("en-US");
