// Single source of truth for timing: the score + analysis written by audio/synth.py.
import raw from "../data/audio.json";

export type AudioData = {
  bpm: number;
  beat: number;
  bar: number;
  step: number;
  duration: number;
  fps: number;
  sections: { name: string; start: number; end: number; bars: number[] }[];
  events: {
    kick: number[];
    clap: number[];
    hat: number[];
    openhat: number[];
    crash: number[];
    impact: number[];
    snare: [number, number][];
    bell: [number, number][];
    arp: [number, number][];
    lead: [number, number, number][];
    bass: [number, number, number][];
    blip: [number, number][];
    riser: [number, number][];
    chord: [number, string][];
  };
  analysis: {
    bands: number;
    spectrum: number[][];
    rms: number[];
    low: number[];
    high: number[];
    wavePerSec: number;
    wave: number[];
  };
};

export const AUDIO = raw as unknown as AudioData;
export const FPS = 60;
export const DURATION_FRAMES = Math.round(AUDIO.duration * FPS);
export const BEAT = AUDIO.beat;
export const BAR = AUDIO.bar;
export const STEP = AUDIO.step;
export const E = AUDIO.events;

/** seconds of (bar, 16th-step) */
export const T = (bar: number, step = 0) => bar * BAR + step * STEP;

const firsts = (arr: (number | (number | string)[])[]) =>
  arr.map((e) => (Array.isArray(e) ? (e[0] as number) : e));

export const TIMES = {
  kick: firsts(E.kick),
  clap: firsts(E.clap),
  hat: firsts(E.hat),
  openhat: firsts(E.openhat),
  crash: firsts(E.crash),
  impact: firsts(E.impact),
  snare: firsts(E.snare),
  bell: firsts(E.bell),
  arp: firsts(E.arp),
  lead: firsts(E.lead),
  bass: firsts(E.bass),
  blip: firsts(E.blip),
  chord: firsts(E.chord),
};

/** index of the last event at or before t (-1 if none) */
export function idxBefore(ts: number[], t: number): number {
  let lo = 0;
  let hi = ts.length - 1;
  let ans = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (ts[mid] <= t + 1e-6) {
      ans = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return ans;
}

/** seconds since the last event (Infinity if none yet) */
export function since(ts: number[], t: number, after = -Infinity): number {
  const i = idxBefore(ts, t);
  if (i < 0 || ts[i] < after) return Infinity;
  return t - ts[i];
}

/** exponential decay envelope triggered by events */
export function env(ts: number[], t: number, decay: number, after = -Infinity): number {
  const s = since(ts, t, after);
  return s === Infinity ? 0 : Math.exp(-s / decay);
}

export function count(ts: number[], t: number, after = -Infinity): number {
  const i = idxBefore(ts, t);
  if (i < 0) return 0;
  if (after === -Infinity) return i + 1;
  return i + 1 - (idxBefore(ts, after - 1e-6) + 1);
}

export function frameOf(t: number) {
  return Math.max(0, Math.min(DURATION_FRAMES - 1, Math.round(t * FPS)));
}

export const spectrumAt = (t: number) => AUDIO.analysis.spectrum[frameOf(t)];
export const rmsAt = (t: number) => AUDIO.analysis.rms[frameOf(t)];
export const lowAt = (t: number) => AUDIO.analysis.low[frameOf(t)];
export const highAt = (t: number) => AUDIO.analysis.high[frameOf(t)];

export function waveSlice(t0: number, t1: number): number[] {
  const w = AUDIO.analysis.wave;
  const k = AUDIO.analysis.wavePerSec;
  const a = Math.max(0, Math.floor(t0 * k));
  const b = Math.min(w.length, Math.ceil(t1 * k));
  return w.slice(a, b);
}

export const NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
export const noteName = (m: number) => `${NOTE_NAMES[m % 12]}${Math.floor(m / 12) - 1}`;
export const mtof = (m: number) => 440 * Math.pow(2, (m - 69) / 12);
