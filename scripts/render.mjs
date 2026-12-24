#!/usr/bin/env node
/**
 * Wrapper around `remotion render` that replaces Remotion's cold-start-biased
 * cumulative ETA (which spikes to 40m-1h+ during shader/font warmup) with a
 * rolling-window steady-state ETA.
 *
 * Usage:
 *   pnpm render src/index.ts StudioDropOpusV2 ~/Videos/out.mp4 --concurrency=50%
 */

import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const remotionBin = path.resolve(__dirname, "../node_modules/.bin/remotion");
const args = ["render", ...process.argv.slice(2)];

const child = spawn(remotionBin, args, {
  stdio: ["inherit", "pipe", "pipe"],
  env: { ...process.env, FORCE_COLOR: "0" },
});

const startMs = Date.now();
const WINDOW_MS = 15_000;
const PRINT_INTERVAL_MS = 2_000;

/** @type {Array<{ done: number; t: number }>} */
const samples = [];
let emaFps = null;
let lastPrintMs = 0;
let lastDone = -1;
let firstRenderMs = null;

function fmtDur(sec) {
  const s = Math.max(0, Math.round(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}m${String(rem).padStart(2, "0")}s`;
}

const RENDERED_RE = /^Rendered\s+(\d+)\/(\d+)/;

function handleLine(raw, isErr) {
  const line = raw.trim();
  if (!line) return;

  const m = RENDERED_RE.exec(line);
  if (!m) {
    (isErr ? process.stderr : process.stdout).write(`${line}\n`);
    return;
  }

  const done = Number(m[1]);
  const total = Number(m[2]);
  if (done <= lastDone) return;
  lastDone = done;

  const now = Date.now();
  if (firstRenderMs === null && done > 0) firstRenderMs = now;

  samples.push({ done, t: now });
  while (samples.length > 2 && now - samples[0].t > WINDOW_MS) {
    samples.shift();
  }

  const warmupFrames = Math.min(20, Math.max(8, Math.ceil(total * 0.08)));
  const warmedUp =
    done >= warmupFrames &&
    firstRenderMs !== null &&
    now - firstRenderMs >= 3_000 &&
    samples.length >= 2;

  if (warmedUp) {
    const oldest = samples[0];
    const dtSec = (now - oldest.t) / 1000;
    const df = done - oldest.done;
    if (dtSec >= 1.0 && df > 0) {
      const instantFps = df / dtSec;
      emaFps = emaFps === null ? instantFps : 0.25 * instantFps + 0.75 * emaFps;
    }
  }

  const isFinal = done >= total;
  if (!isFinal && now - lastPrintMs < PRINT_INTERVAL_MS) return;
  lastPrintMs = now;

  const pct = total > 0 ? ((done / total) * 100).toFixed(1) : "0.0";
  const elapsed = fmtDur((now - startMs) / 1000);

  if (isFinal) {
    process.stdout.write(
      `[render] ${done}/${total} (100.0%) | elapsed ${elapsed} | stitching...\n`,
    );
  } else if (emaFps !== null && emaFps > 0.01) {
    const etaSec = (total - done) / emaFps;
    process.stdout.write(
      `[render] ${done}/${total} (${pct}%) | ${emaFps.toFixed(1)} f/s | elapsed ${elapsed} | ETA ~${fmtDur(etaSec)}\n`,
    );
  } else {
    process.stdout.write(
      `[render] ${done}/${total} (${pct}%) | warming up (chromium/shaders)... | elapsed ${elapsed}\n`,
    );
  }
}

function attachStream(stream, isErr) {
  let buf = "";
  stream.on("data", (chunk) => {
    buf += chunk.toString("utf8");
    const parts = buf.split(/[\r\n]+/);
    buf = parts.pop() ?? "";
    for (const part of parts) handleLine(part, isErr);
  });
  stream.on("end", () => {
    if (buf.trim()) handleLine(buf, isErr);
  });
}

attachStream(child.stdout, false);
attachStream(child.stderr, true);

child.on("close", (code) => {
  process.exit(code ?? 1);
});
