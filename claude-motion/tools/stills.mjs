// Render a list of frames to PNG for visual QA:  node tools/stills.mjs 300 900 1500 ...
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition, openBrowser } from "@remotion/renderer";
import fs from "node:fs";
import path from "node:path";

const frames = process.argv.slice(2).map(Number);
const outDir = path.resolve("out/stills");
fs.mkdirSync(outDir, { recursive: true });
const shell = "/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell";
const browserExecutable = fs.existsSync(shell) ? shell : null;

const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts") });
const browser = await openBrowser("chrome", { browserExecutable });
const composition = await selectComposition({ serveUrl, id: "ClaudeFilm", puppeteerInstance: browser, browserExecutable });
for (const frame of frames) {
  const output = path.join(outDir, `f${String(frame).padStart(4, "0")}.png`);
  const t0 = Date.now();
  await renderStill({ composition, serveUrl, frame, output, puppeteerInstance: browser, browserExecutable, overwrite: true });
  console.log(`frame ${frame} -> ${output} (${Date.now() - t0} ms)`);
}
await browser.close({ silent: true });
