// All fonts are bundled from npm (@fontsource) so the render is fully offline/reproducible.
import "@fontsource/instrument-serif/400.css";
import "@fontsource/instrument-serif/400-italic.css";
import "@fontsource/inter/300.css";
import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/600.css";
import "@fontsource/jetbrains-mono/400.css";
import "@fontsource/jetbrains-mono/500.css";
import "@fontsource/noto-sans-jp/300.css";
import "@fontsource/noto-sans-jp/400.css";
import "@fontsource/noto-sans-jp/500.css";
import "@fontsource/noto-sans-kr/400.css";
import "@fontsource/noto-sans-sc/400.css";
import "@fontsource/noto-sans-arabic/400.css";
import "@fontsource/noto-sans-devanagari/400.css";
import { continueRender, delayRender } from "remotion";
import { JP_TEXT, WORLD_TEXT } from "./lib/text";

const LATIN = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789.,:;!?—–-→·×#()[]{}=+*/%<>_'\"@✓▸●";

const loads: [string, string][] = [
  ['400 120px "Instrument Serif"', LATIN],
  ['italic 400 120px "Instrument Serif"', LATIN],
  ['300 40px "Inter"', LATIN],
  ['400 40px "Inter"', LATIN],
  ['500 40px "Inter"', LATIN],
  ['600 40px "Inter"', LATIN],
  ['400 40px "JetBrains Mono"', LATIN],
  ['500 40px "JetBrains Mono"', LATIN],
  ['300 40px "Noto Sans JP"', JP_TEXT],
  ['400 40px "Noto Sans JP"', JP_TEXT],
  ['500 40px "Noto Sans JP"', JP_TEXT],
  ['400 40px "Noto Sans KR"', WORLD_TEXT],
  ['400 40px "Noto Sans SC"', WORLD_TEXT],
  ['400 40px "Noto Sans Arabic"', WORLD_TEXT],
  ['400 40px "Noto Sans Devanagari"', WORLD_TEXT],
];

if (typeof document !== "undefined") {
  const handle = delayRender("Loading fonts");
  Promise.all(loads.map(([font, text]) => document.fonts.load(font, text)))
    .then(() => document.fonts.ready)
    .then(() => continueRender(handle))
    .catch((err) => {
      console.error(err);
      continueRender(handle);
    });
}
