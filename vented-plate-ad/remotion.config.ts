import { existsSync } from "node:fs";
import { Config } from "@remotion/cli/config";

Config.setEntryPoint("src/index.ts");
Config.setVideoImageFormat("png"); // flat colours and outlined text band under JPEG
Config.setCrf(17);
Config.setOverwriteOutput(true);
Config.setChromiumOpenGlRenderer("swangle"); // software WebGL: same picture with or without a GPU

// Cloud containers ship their own browser; anywhere else Remotion fetches one.
const bundled = "/opt/pw-browsers/chromium_headless_shell";
if (existsSync(bundled)) Config.setBrowserExecutable(bundled);
