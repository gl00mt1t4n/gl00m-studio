import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const studioDir = path.resolve(import.meta.dirname, "..");

const CHECKS = [
  { id: "CameraProof", frame: 120 },
  { id: "ImpactProof", frame: 380 }, // peak `slice` frame
  { id: "DitherProof", frame: 22 },
  { id: "DitherWiperProof", frame: 225 }, // mid horizontal wiper
  { id: "MorphProof", frame: 225 }, // mid 1->4 split
  { id: "SfxProof", frame: 122 }, // impact slice + sfx
];

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "gl00m-studio-smoke-"));

try {
  for (const { id, frame } of CHECKS) {
    const outPath = path.join(tmpDir, `${id}-f${frame}.png`);
    execFileSync(
      "pnpm",
      [
        "exec",
        "remotion",
        "still",
        id,
        outPath,
        `--frame=${frame}`,
        "--scale=0.5",
        "--log=error",
      ],
      { cwd: studioDir, stdio: "inherit" },
    );

    if (!fs.existsSync(outPath)) {
      throw new Error(`Missing output PNG for ${id} @ f=${frame}: ${outPath}`);
    }

    const { size } = fs.statSync(outPath);
    if (size <= 1000) {
      throw new Error(
        `Output PNG too small for ${id} @ f=${frame}: ${size} bytes`,
      );
    }

    const kb = (size / 1024).toFixed(1);
    console.log(`PASS ${id} @ f=${frame} (${kb} KB)`);
  }
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
