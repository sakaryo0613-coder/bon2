import React from "react";
import { Composition } from "remotion";
import { Film } from "./Film";
import { FPS, DURATION_FRAMES } from "./lib/audio";
import "./fonts";

export const RemotionRoot: React.FC = () => (
  <Composition
    id="ClaudeFilm"
    component={Film}
    durationInFrames={DURATION_FRAMES}
    fps={FPS}
    width={1920}
    height={1080}
  />
);
