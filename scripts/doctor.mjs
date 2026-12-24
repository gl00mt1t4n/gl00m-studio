#!/usr/bin/env node
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");

function probe(cmd, args = ["--version"]) {
  try {
    const out = execFileSync(cmd, args, {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    }).trim();
    return { ok: true, version: out.split("\n")[0].slice(0, 72) };
  } catch {
    return { ok: false, version: "" };
  }
}

const checks = [
  {
    name: "node",
    required: true,
    ...probe("node", ["-v"]),
    hint: "Install Node 20+: https://nodejs.org (macOS: brew install node | Ubuntu: sudo apt install nodejs | Arch: sudo pacman -S nodejs)",
  },
  {
    name: "pnpm",
    required: true,
    ...probe("pnpm", ["-v"]),
    hint: "npm install -g pnpm  (or corepack enable)",
  },
  {
    name: "ffmpeg",
    required: true,
    ...probe("ffmpeg", ["-version"]),
    hint: "macOS: brew install ffmpeg | Ubuntu: sudo apt install ffmpeg | Arch: sudo pacman -S ffmpeg | Windows: winget install Gyan.FFmpeg",
  },
  {
    name: "ffprobe",
    required: true,
    ...probe("ffprobe", ["-version"]),
    hint: "Included with ffmpeg (see ffmpeg install hint above)",
  },
  {
    name: "dependencies",
    required: true,
    ok: fs.existsSync(path.join(root, "node_modules")),
    version: fs.existsSync(path.join(root, "node_modules")) ? "node_modules present" : "",
    hint: "pnpm install",
  },
  {
    name: "uv",
    required: false,
    purpose: "music beat-tracking & Whisper voiceover/lyric sync",
    ...probe("uv", ["--version"]),
    hint: "curl -LsSf https://astral.sh/uv/install.sh | sh  (or brew install uv)",
  },
  {
    name: "yt-dlp",
    required: false,
    purpose: "optional track fetching in scripts/crate.py",
    ...probe("yt-dlp", ["--version"]),
    hint: "macOS: brew install yt-dlp | Ubuntu: sudo apt install yt-dlp | Arch: sudo pacman -S yt-dlp | pip: uv tool install yt-dlp",
  },
];

let missingRequired = 0;

console.log("\ngl00m-studio doctor\n" + "─".repeat(48));

for (const c of checks) {
  const tag = c.ok ? "OK  " : c.required ? "MISS" : "OPT ";
  const detail = c.ok
    ? c.version
    : c.required
      ? `REQUIRED — ${c.hint}`
      : `optional (${c.purpose}) — ${c.hint}`;
  console.log(`[${tag}] ${c.name.padEnd(13)} ${detail}`);
  if (!c.ok && c.required) missingRequired++;
}

const hasIdentity = fs.existsSync(path.join(root, "IDENTITY.md"));
console.log(
  `[${hasIdentity ? "OK  " : "INIT"}] ${"IDENTITY.md".padEnd(13)} ${
    hasIdentity
      ? "configured"
      : "not set up yet — your agent will create it with you in Stage 0"
  }`,
);

console.log("─".repeat(48));
if (missingRequired > 0) {
  console.log(`Missing ${missingRequired} required item(s). Install them above, then re-run: pnpm doctor\n`);
  process.exit(1);
}
console.log("Ready to direct! Open your coding agent in this folder and tell it what video you want to make.\n");
