import React from "react";
import { AbsoluteFill, Html5Audio, Img, staticFile, useCurrentFrame } from "remotion";
import { FPS } from "./lib/audio";
import { C } from "./lib/theme";
import { Flash, HUD, Vignette } from "./components/Common";
import { Intro } from "./scenes/Intro";
import { Reason } from "./scenes/Reason";
import { Code } from "./scenes/Code";
import { Data } from "./scenes/Data";
import { Understand } from "./scenes/Understand";
import { Create } from "./scenes/Create";
import { Montage } from "./scenes/Montage";
import { Outro } from "./scenes/Outro";

type Scene = { from: number; to: number; C: React.FC<{ t: number }> };

// Scene boundaries sit on the bar lines of the 128 BPM soundtrack (1 bar = 1.875 s).
const SCENES: Scene[] = [
  { from: 0, to: 7.62, C: Intro }, //        bars  0-3   intro
  { from: 7.42, to: 15.0, C: Reason }, //    bars  4-7   build
  { from: 15.0, to: 22.6, C: Code }, //      bars  8-11  groove
  { from: 22.5, to: 30.05, C: Data }, //     bars 12-15  groove + data blips
  { from: 29.95, to: 37.5, C: Understand }, // bars 16-19 breakdown, riser, silence
  { from: 37.5, to: 45.0, C: Create }, //    bars 20-23  drop
  { from: 45.0, to: 52.5, C: Montage }, //   bars 24-27  drop, one word per beat
  { from: 52.5, to: 60.01, C: Outro }, //    bars 28-31  final hit + resolve
];

export const Film: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const montage = t >= 45 && t < 52.5;
  return (
    <AbsoluteFill style={{ background: C.bg }}>
      {/* soundtrack for Studio preview; the final render is --muted and the WAV is muxed by ffmpeg */}
      <Html5Audio src={staticFile("music.wav")} />
      {SCENES.filter((s) => t >= s.from && t < s.to).map((s, i) => (
        <s.C key={i} t={t} />
      ))}
      <Flash t={t} />
      <Vignette strength={montage ? 0.15 : 0.6} />
      <HUD t={t} />
      {/* static dither: breaks up 8-bit banding in the dark gradients */}
      <Img src={staticFile("grain.png")} style={{ position: "absolute", inset: 0, width: 1920, height: 1080, mixBlendMode: "soft-light", opacity: 0.14 }} />
    </AbsoluteFill>
  );
};
