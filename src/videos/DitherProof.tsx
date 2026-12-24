import React from "react";
import { AbsoluteFill, Sequence, useCurrentFrame } from "remotion";
import { DitherBg, DitherPreset } from "../primitives/DitherBg";

/**
 * Piece #4A Visual Proof — DitherBg.tsx all 12 deterministic monochrome WebGL presets + beat pulse.
 * Split-screen comparison: Left 28% = flat #0A0A0A (before), Right 72% = live DitherBg preset + foreground legibility specimen.
 */

const SEG_LEN = 45; // 0.75s per preset at 60fps -> 9.0s total

interface PresetCase {
  preset: DitherPreset;
  label: string;
  desc: string;
}

const PRESETS: PresetCase[] = [
  { preset: "bayerWarp", label: "01/12 · BAYER WARP", desc: "4x4 ordered 1-bit dithered organic warp" },
  { preset: "bayerSimplex", label: "02/12 · BAYER SIMPLEX", desc: "8x8 fine 1-bit atmospheric noise field" },
  { preset: "bayerSwirl", label: "03/12 · BAYER SWIRL", desc: "4x4 radial 1-bit vortex (gl00m starburst DNA)" },
  { preset: "bayerRipple", label: "04/12 · BAYER RIPPLE", desc: "2x2 concentric 1-bit shockwave rings" },
  { preset: "bayerSphere", label: "05/12 · BAYER SPHERE", desc: "4x4 3D-shaded 1-bit monochrome orb" },
  { preset: "bayerWave", label: "06/12 · BAYER WAVE", desc: "4x4 sweeping 1-bit topographic waves" },
  { preset: "bayerDots", label: "07/12 · BAYER DOTS", desc: "8x8 1-bit dot-matrix interference" },
  { preset: "neuroInk", label: "08/12 · NEURO INK", desc: "tuned monochrome manga-ink filaments (high legibility)" },
  { preset: "grainNoir", label: "09/12 · GRAIN NOIR", desc: "tactile dark film-grain backdrop for code/UI" },
  { preset: "godRays", label: "10/12 · GOD RAYS", desc: "monochrome noir shafts of light" },
  { preset: "smokeRing", label: "11/12 · SMOKE RING", desc: "monochrome eclipse / halo ring" },
  { preset: "dotGrid", label: "12/12 · DOT GRID", desc: "precision engineering dot matrix" },
];

export const DITHER_PROOF_DURATION = PRESETS.length * SEG_LEN;

const PresetSegment: React.FC<{ item: PresetCase }> = ({ item }) => {
  const local = useCurrentFrame();
  // Synthetic beat pulse on frame 15 of each segment so we also prove beat-reactive breathing
  const pulse = local >= 15 ? Math.pow(0.5, (local - 15) / 5) : 0;

  return (
    <AbsoluteFill style={{ backgroundColor: "#060606", fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace" }}>
      <DitherBg preset={item.preset} motionSpeed={1.2} pulse={pulse} vignette={0.4} />

      {/* Left 28% flat #0A0A0A comparison panel */}
      <div
        style={{
          position: "absolute",
          top: 0,
          bottom: 0,
          left: 0,
          width: "28%",
          backgroundColor: "#0A0A0A",
          borderRight: "2px solid rgba(244,244,240,0.4)",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "center",
          padding: 36,
          gap: 12,
        }}
      >
        <div style={{ color: "rgba(244,244,240,0.45)", fontSize: 15, letterSpacing: "0.2em" }}>
          BEFORE // FLAT SOLID
        </div>
        <div style={{ color: "#F4F4F0", fontSize: 34, fontWeight: 700, letterSpacing: "0.06em" }}>
          #0A0A0A
        </div>
        <div style={{ color: "rgba(244,244,240,0.4)", fontSize: 13 }}>
          sterile keynote void
        </div>
      </div>

      {/* Right 72% foreground readability specimen over live WebGL dither */}
      <div
        style={{
          position: "absolute",
          top: 0,
          bottom: 0,
          left: "28%",
          right: 0,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "center",
          gap: 16,
        }}
      >
        <div
          style={{
            color: "rgba(244,244,240,0.65)",
            fontSize: 16,
            letterSpacing: "0.24em",
            textTransform: "uppercase",
          }}
        >
          AFTER // DETERMINISTIC WEBGL SURFACE
        </div>
        <div
          style={{
            color: "#F4F4F0",
            fontSize: 82,
            fontWeight: 800,
            letterSpacing: "0.04em",
            textShadow: "0 4px 28px rgba(0,0,0,0.85)",
          }}
        >
          0x4012A0
        </div>
        <div
          style={{
            color: "rgba(244,244,240,0.82)",
            fontSize: 20,
            letterSpacing: "0.1em",
            backgroundColor: "rgba(6,6,6,0.74)",
            border: "1px solid rgba(244,244,240,0.28)",
            padding: "8px 20px",
          }}
        >
          mov rax, [rbp-0x18] → return x * 2;
        </div>
      </div>

      {/* Minimal telemetry bar */}
      <div
        style={{
          position: "absolute",
          top: 28,
          left: 36,
          right: 36,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          color: "#F4F4F0",
          fontSize: 18,
          letterSpacing: "0.06em",
          textShadow: "0 2px 10px rgba(0,0,0,0.9)",
        }}
      >
        <span>
          <strong style={{ color: "#00E676" }}>PIECE #4A · {item.label}</strong>
          {"  //  "}
          {item.desc}
        </span>
        <span style={{ opacity: 0.78 }}>
          f={String(local).padStart(2, "0")}/{SEG_LEN} · speed=0 · pulse={pulse.toFixed(2)}
        </span>
      </div>
    </AbsoluteFill>
  );
};

export const DitherProof: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: "#060606" }}>
      {PRESETS.map((item, idx) => (
        <Sequence key={item.preset} from={idx * SEG_LEN} durationInFrames={SEG_LEN}>
          <PresetSegment item={item} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
