import React from "react";
import { AbsoluteFill } from "remotion";
import { STEP, T, TIMES, env } from "../lib/audio";
import { clamp, ease, hash, inv, prog, springAt } from "../lib/anim";
import { C, F } from "../lib/theme";
import { SCENE_TITLES } from "../lib/text";
import { Grid, SectionTitle } from "../components/Common";

const COLS = [
  ["the brief"],
  ["rhythm", "contrast", "story"],
  ["128 BPM", "tension", "silence", "color"],
  ["sync every beat", "build → drop", "one idea per scene", "warm palette"],
  ["test", "critique", "refine"],
  ["answer"],
];

type Node = { id: number; label: string; col: number; x: number; y: number };
const NODES: Node[] = [];
COLS.forEach((col, c) =>
  col.forEach((label, j) => {
    NODES.push({
      id: NODES.length,
      label,
      col: c,
      x: 840 + c * 186 + (hash(NODES.length * 1.7) - 0.5) * 18,
      y: 560 + (j - (col.length - 1) / 2) * 150 + (c % 2 ? 22 : -10) + (hash(NODES.length * 3.3) - 0.5) * 24,
    });
  }),
);
const byLabel = (l: string) => NODES.find((n) => n.label === l)!.id;
const EDGE_LABELS: [string, string][] = [
  ["the brief", "rhythm"],
  ["the brief", "contrast"],
  ["the brief", "story"],
  ["rhythm", "128 BPM"],
  ["rhythm", "silence"],
  ["contrast", "tension"],
  ["contrast", "color"],
  ["story", "tension"],
  ["story", "silence"],
  ["128 BPM", "sync every beat"],
  ["tension", "build → drop"],
  ["silence", "build → drop"],
  ["silence", "one idea per scene"],
  ["color", "warm palette"],
  ["tension", "one idea per scene"],
  ["sync every beat", "test"],
  ["build → drop", "critique"],
  ["build → drop", "refine"],
  ["one idea per scene", "critique"],
  ["warm palette", "refine"],
  ["test", "answer"],
  ["critique", "answer"],
  ["refine", "answer"],
];
const EDGES = EDGE_LABELS.map(([a, b]) => [byLabel(a), byLabel(b)] as [number, number]);
const PATH = ["the brief", "story", "tension", "build → drop", "refine", "answer"].map(byLabel);
const PATH_EDGES = PATH.slice(1).map((b, i) => EDGES.findIndex(([x, y]) => x === PATH[i] && y === b));

const S0 = T(4);
const ARP = TIMES.arp.filter((x) => x >= S0 && x < T(8));
const APPEAR = NODES.map((_, i) => ARP[i + 2]);
const KICKS = TIMES.kick.filter((x) => x >= T(6) && x < T(7));
const HL = T(7); // highlight the chosen path
const ANSWER = T(7, 10);

const QUESTION = "Q: how do we make sixty seconds unforgettable?";
const STEPS = [
  { t: T(4, 4), text: "break the problem down" },
  { t: T(6), text: "explore every branch" },
  { t: T(7), text: "verify, then commit" },
];

export const Reason: React.FC<{ t: number }> = ({ t }) => {
  const fadeIn = inv(7.42, 7.72, t);
  const kick = env(TIMES.kick, t, 0.14);
  const dim = prog(t, HL, 0.6);
  const drift = inv(7.5, 15, t);
  const exitP = prog(t, 14.75, 0.3, ease.inCubic);

  const onPath = (id: number) => PATH.includes(id);

  return (
    <AbsoluteFill style={{ background: C.bg, opacity: fadeIn, overflow: "hidden" }}>
      <AbsoluteFill
        style={{
          background: `radial-gradient(circle at 1300px 560px, rgba(217,119,87,${0.08 + kick * 0.05}) 0%, rgba(11,10,9,0) 55%)`,
        }}
      />
      <Grid t={t} opacity={0.7} />

      <SectionTitle t={t} t0={7.62} {...SCENE_TITLES.reason} x={130} y={300} size={190} out={14.8} />

      {/* reasoning steps */}
      <div style={{ position: "absolute", left: 136, top: 650, opacity: 1 - exitP }}>
        {STEPS.map((s, i) => {
          const a = prog(t, s.t, 0.4);
          const p = prog(t, 7.9 + i * 0.12, 0.5);
          return (
            <div
              key={i}
              style={{
                fontFamily: F.mono,
                fontSize: 19,
                letterSpacing: "0.04em",
                color: a > 0.5 ? C.ivory : C.dim,
                opacity: p * (0.45 + 0.55 * a),
                marginBottom: 16,
                transform: `translateX(${(1 - p) * -20}px)`,
              }}
            >
              <span style={{ color: a > 0.5 ? C.coral : C.dim, marginRight: 14 }}>{String(i + 1).padStart(2, "0")}</span>
              {s.text}
            </div>
          );
        })}
      </div>

      {/* question being typed */}
      <div
        style={{
          position: "absolute",
          left: 800,
          top: 196,
          fontFamily: F.mono,
          fontSize: 18,
          color: C.muted,
          opacity: 1 - exitP,
          letterSpacing: "0.02em",
        }}
      >
        {QUESTION.slice(0, Math.floor(clamp((t - 7.75) / 1.1) * QUESTION.length))}
        <span style={{ color: C.coral, opacity: (t * 2.133) % 1 < 0.5 ? 1 : 0 }}>▌</span>
      </div>

      <svg
        width={1920}
        height={1080}
        style={{
          position: "absolute",
          inset: 0,
          transform: `translateX(${(1 - drift) * 40 - 10}px) scale(${0.97 + drift * 0.05 + kick * 0.004})`,
          transformOrigin: "1300px 560px",
          opacity: 1 - exitP,
        }}
      >
        <defs>
          <radialGradient id="pulse">
            <stop offset="0%" stopColor={C.ivory} stopOpacity={1} />
            <stop offset="100%" stopColor={C.coral} stopOpacity={0} />
          </radialGradient>
        </defs>

        {/* edges */}
        {EDGES.map(([a, b], i) => {
          const na = NODES[a];
          const nb = NODES[b];
          const p = prog(t, APPEAR[b] - 0.04, 0.32, ease.outCubic);
          if (p <= 0) return null;
          const len = Math.hypot(nb.x - na.x, nb.y - na.y);
          const isPath = PATH_EDGES.includes(i);
          const o = isPath ? 0.5 : 0.5 - dim * 0.32;
          return (
            <line
              key={i}
              x1={na.x}
              y1={na.y}
              x2={nb.x}
              y2={nb.y}
              stroke={C.ivory}
              strokeOpacity={o}
              strokeWidth={1.4}
              strokeDasharray={len}
              strokeDashoffset={len * (1 - p)}
            />
          );
        })}

        {/* chosen path, drawn one edge per 8th note */}
        {PATH_EDGES.map((ei, k) => {
          const [a, b] = EDGES[ei];
          const na = NODES[a];
          const nb = NODES[b];
          const p = prog(t, HL + k * 2 * STEP, 0.22, ease.inOutCubic);
          if (p <= 0) return null;
          return (
            <g key={`p${k}`}>
              <line
                x1={na.x}
                y1={na.y}
                x2={na.x + (nb.x - na.x) * p}
                y2={na.y + (nb.y - na.y) * p}
                stroke={C.coral}
                strokeOpacity={0.18}
                strokeWidth={16}
                strokeLinecap="round"
              />
              <line
                x1={na.x}
                y1={na.y}
                x2={na.x + (nb.x - na.x) * p}
                y2={na.y + (nb.y - na.y) * p}
                stroke={C.coral}
                strokeWidth={4}
                strokeLinecap="round"
              />
            </g>
          );
        })}

        {/* exploration pulses: three per kick */}
        {KICKS.map((tk, k) =>
          [0, 1, 2].map((j) => {
            const age = t - tk;
            const dur = 0.42;
            if (age < 0 || age > dur) return null;
            const e = EDGES[Math.floor(hash(k * 13.1 + j * 7.7) * EDGES.length)];
            const na = NODES[e[0]];
            const nb = NODES[e[1]];
            const p = ease.inOutCubic(age / dur);
            return (
              <circle
                key={`${k}_${j}`}
                cx={na.x + (nb.x - na.x) * p}
                cy={na.y + (nb.y - na.y) * p}
                r={14}
                fill="url(#pulse)"
                opacity={Math.sin(Math.PI * (age / dur))}
              />
            );
          }),
        )}

        {/* nodes */}
        {NODES.map((n) => {
          const s = springAt(t, APPEAR[n.id], 11, 200);
          if (s <= 0.001) return null;
          const k = PATH.indexOf(n.id);
          const reached = k < 0 ? 0 : prog(t, HL + Math.max(0, k - 1) * 2 * STEP + (k > 0 ? 0.2 : -0.05), 0.15);
          const isAnswer = n.label === "answer";
          const ans = isAnswer ? springAt(t, ANSWER, 9, 180) : 0;
          const r = (n.col === 0 || isAnswer ? 13 : 9) * s * (1 + ans * 0.5);
          const nodeDim = onPath(n.id) ? 1 : 1 - dim * 0.6;
          const flash = Math.exp(-Math.max(0, t - APPEAR[n.id]) / 0.18);
          return (
            <g key={n.id} opacity={nodeDim}>
              {flash > 0.02 && <circle cx={n.x} cy={n.y} r={r + 22 * (1 - flash)} fill="none" stroke={C.coral} strokeOpacity={flash} strokeWidth={2} />}
              <circle
                cx={n.x}
                cy={n.y}
                r={r}
                fill={reached > 0.5 || n.col === 0 ? C.coral : C.bg}
                stroke={reached > 0.5 ? C.coralLight : C.ivory}
                strokeWidth={2}
              />
              {isAnswer && ans > 0 && (
                <>
                  <circle cx={n.x} cy={n.y} r={r + 40 * clamp((t - ANSWER) / 0.6)} fill="none" stroke={C.coral} strokeWidth={2} opacity={1 - clamp((t - ANSWER) / 0.6)} />
                  <path
                    d={`M ${n.x - 7} ${n.y + 1} L ${n.x - 2} ${n.y + 6} L ${n.x + 8} ${n.y - 6}`}
                    stroke={C.ivory}
                    strokeWidth={3}
                    fill="none"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeDasharray={30}
                    strokeDashoffset={30 * (1 - clamp((t - ANSWER) / 0.25))}
                  />
                </>
              )}
              <text
                x={n.x}
                y={n.y + (n.col === 0 || isAnswer ? 42 : 34)}
                textAnchor="middle"
                fontFamily={F.sans}
                fontSize={n.col === 0 || isAnswer ? 20 : 17}
                fontWeight={reached > 0.5 ? 500 : 400}
                fill={reached > 0.5 ? C.coralLight : C.muted}
                opacity={clamp(s)}
                stroke={C.bg}
                strokeWidth={7}
                paintOrder="stroke"
                strokeLinejoin="round"
              >
                {n.label}
              </text>
            </g>
          );
        })}
      </svg>
    </AbsoluteFill>
  );
};
