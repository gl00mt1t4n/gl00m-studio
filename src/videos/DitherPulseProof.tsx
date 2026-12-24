import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import closerBeatsJson from "../../public/audio/closer_test.beats.json";
import { BeatMap, beatDecay, beatIntegral } from "../lib/beats";
import { DitherBg, DitherPreset, DitherPulseMode } from "../primitives/DitherBg";

/**
 * Piece #4A Beat-Reactivity Proof — DitherBg.tsx synced to real `closer_test.wav` audio.
 * Proves non-zoom particle/velocity/glow beat reactions + per-video `seed` uniqueness.
 */

const BEATS = closerBeatsJson as BeatMap;
const AUDIO_START_SEC = 10.5; // beats in closer_test.wav begin at 10.6987s!
const SEG_LEN = 120; // 2.0s (~3 full beats) per mode at 60fps -> 8.0s total

interface PulseCase {
  preset: DitherPreset;
  pulseMode: DitherPulseMode;
  seed: string;
  label: string;
  desc: string;
}

const CASES: PulseCase[] = [
  {
    preset: "bayerSwirl",
    pulseMode: "surge",
    seed: "v1_swirl",
    label: "1/4 · SURGE (beatIntegral)",
    desc: "forward-only velocity kick on beats · zero zoom, zero backward snap",
  },
  {
    preset: "dotGrid",
    pulseMode: "particles",
    seed: "v1_dots",
    label: "2/4 · PARTICLES (DotGrid)",
    desc: "individual dots swell 3px → 7.5px in place on every beat",
  },
  {
    preset: "godRays",
    pulseMode: "glow",
    seed: "v1_rays",
    label: "3/4 · GLOW (GodRays)",
    desc: "monochrome shafts & bloom flare on every beat",
  },
  {
    preset: "bayerWarp",
    pulseMode: "surge+particles",
    seed: "hexorcist_ep1",
    label: "4/4 · SURGE + PARTICLES + SEED",
    desc: "combined velocity surge + 1-bit Bayer pixel coarsen + unique seed",
  },
];

export const DITHER_PULSE_PROOF_DURATION = CASES.length * SEG_LEN;

const PulseSegment: React.FC<{ item: PulseCase; globalOffset: number }> = ({ item, globalOffset }) => {
  const local = useCurrentFrame();
  const { fps } = useVideoConfig();
  const audioFrame = Math.round(AUDIO_START_SEC * fps) + globalOffset + local;

  const pulse = beatDecay(BEATS, audioFrame, fps, 7);
  const integral = beatIntegral(BEATS, audioFrame, fps, 8);

  return (
    <AbsoluteFill style={{ backgroundColor: "#060606", fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace" }}>
      <DitherBg
        preset={item.preset}
        seed={item.seed}
        motionSpeed={0.35}
        pulse={pulse}
        pulseIntegral={integral}
        pulseMode={item.pulseMode}
        surgeMs={3200}
        particlePunch={4.5}
        glowPunch={0.65}
        vignette={0.38}
      />

      {/* Minimal center beat meter so you can visually verify exact audio sync */}
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", pointerEvents: "none" }}>
        <div
          style={{
            backgroundColor: "rgba(6,6,6,0.72)",
            border: `1px solid rgba(244,244,240,${(0.22 + pulse * 0.65).toFixed(2)})`,
            padding: "22px 44px",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 12,
          }}
        >
          <div style={{ color: "#F4F4F0", fontSize: 38, fontWeight: 800, letterSpacing: "0.08em" }}>
            {item.pulseMode.toUpperCase()}
          </div>
          <div style={{ color: "rgba(244,244,240,0.68)", fontSize: 15, letterSpacing: "0.14em" }}>
            seed=&quot;{item.seed}&quot; · preset=&quot;{item.preset}&quot;
          </div>
          <div style={{ width: 320, height: 5, backgroundColor: "rgba(255,255,255,0.12)" }}>
            <div style={{ width: `${(pulse * 100).toFixed(1)}%`, height: "100%", backgroundColor: "#00E676" }} />
          </div>
        </div>
      </AbsoluteFill>

      {/* Top HUD */}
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
          pulse={pulse.toFixed(2)} · ∫={integral.toFixed(2)}
        </span>
      </div>
    </AbsoluteFill>
  );
};

export const DitherPulseProof: React.FC = () => {
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill style={{ backgroundColor: "#060606" }}>
      <Audio
        src={staticFile("audio/closer_test.wav")}
        startFrom={Math.round(AUDIO_START_SEC * fps)}
        volume={0.85}
      />
      {CASES.map((item, idx) => (
        <Sequence key={item.label} from={idx * SEG_LEN} durationInFrames={SEG_LEN}>
          <PulseSegment item={item} globalOffset={idx * SEG_LEN} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
