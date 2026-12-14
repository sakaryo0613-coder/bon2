import { Config } from "@remotion/cli/config";
import fs from "node:fs";

// Use the pre-installed headless shell when present (no download needed).
const shell =
  "/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell";
if (fs.existsSync(shell)) {
  Config.setBrowserExecutable(shell);
}

Config.setVideoImageFormat("png");
Config.setOverwriteOutput(true);
Config.setPixelFormat("yuv420p");
Config.setCodec("h264");
Config.setCrf(16);
Config.setX264Preset("slow");
