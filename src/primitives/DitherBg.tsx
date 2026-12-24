import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import {
  Dithering,
  DotGrid,
  GodRays,
  GrainGradient,
  NeuroNoise,
  SmokeRing,
} from "@paper-design/shaders-react";

type DitheringShape = NonNullable<React.ComponentProps<typeof Dithering>["shape"]>;
type DitheringType = NonNullable<React.ComponentProps<typeof Dithering>["type"]>;

export type DitherPreset =
  | "bayerWarp"
  | "bayerSimplex"
  | "bayerSwirl"
  | "bayerRipple"
  | "bayerSphere"
  | "bayerWave"
  | "bayerDots"
  | "neuroInk"
  | "grainNoir"
  | "godRays"
  | "smokeRing"
  | "dotGrid";

export type DitherPulseMode =
  | "surge"
  | "particles"
  | "glow"
  | "zoom"
  | "surge+particles"
  | "surge+glow";

export interface DitherBgProps {
  /** Curated monochrome noir shader preset (default: "bayerWarp"). */
  preset?: DitherPreset;
  /** Deterministic per-video variation seed (shifts phase, angle, and UV offset so no two videos look recycled). */
  seed?: number | string;
  /** Base animation speed multiplier driven deterministically by `useCurrentFrame()` (default: 0.6; 0 = static). */
  motionSpeed?: number;
  /** Explicit time offset in ms (adds on top of `seed` phase). */
  timeOffsetMs?: number;

  // --- Beat-reactive sliders (100% deterministic, driven by beats.ts) ---
  /** Instantaneous 0..1 beat pulse (from `beatDecay` / `onsetDecay`) for `particles`, `glow`, and `zoom` modes. */
  pulse?: number;
  /** Monotonic integrated beat energy (from `beatIntegral`) for forward-only `surge` velocity kicks (zero backward snap). */
  pulseIntegral?: number;
  /** How the surface reacts to beats (default: "surge"). */
  pulseMode?: DitherPulseMode;
  /** Slider: how many ms of forward shader surge per unit of `pulseIntegral` (default: 2400). */
  surgeMs?: number;
  /** Slider: extra pixel/dot size added on `pulse=1` in `particles` mode (default: 3.0). */
  particlePunch?: number;
  /** Slider: extra luminance/intensity added on `pulse=1` in `glow` mode (default: 0.45). */
  glowPunch?: number;
  /** Slider: extra scale added on `pulse=1` in `zoom` mode (default: 0.06). */
  zoomPunch?: number;

  // --- Visual overrides ---
  /** Base dark background color (default: "#060606"). */
  colorBack?: string;
  /** Foreground ink/dither color (default: preset-tuned monochrome ink). */
  colorFront?: string;
  /** Dither pixel grid size in px for Bayer / DotGrid presets. */
  size?: number;
  /** Pattern scale (default: 1.0). */
  scale?: number;
  /** Optional override for Dithering shape. */
  shape?: DitheringShape;
  /** Optional override for Dithering matrix type ("2x2" | "4x4" | "8x8" | "random"). */
  ditherType?: DitheringType;
  /** Overall shader layer opacity 0..1 (default: 1). */
  opacity?: number;
  /** Radial edge vignette strength 0..1 so foreground typography/diagrams pop cleanly (default: 0.45). */
  vignette?: number;
}

const WEBGL_ATTRS: WebGLContextAttributes = {
  preserveDrawingBuffer: true,
  antialias: false,
  alpha: false,
};

/** Deterministic hash in [0, 1) from a seed + channel salt. */
function hashSeed(seed: number | string, salt: number): number {
  let h = 2166136261 ^ salt;
  const str = String(seed);
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 100000) / 100000;
}

/** Lightens a #RRGGBB hex color toward white by `amount` (0..1) for monochrome ink glow flares. */
function brightenHex(hex: string, amount: number): string {
  const clean = hex.replace("#", "");
  if (clean.length !== 6 || amount <= 0.001) return hex;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const t = Math.max(0, Math.min(1, amount));
  const nr = Math.round(r + (244 - r) * t);
  const ng = Math.round(g + (244 - g) * t);
  const nb = Math.round(b + (240 - b) * t);
  return `#${nr.toString(16).padStart(2, "0")}${ng.toString(16).padStart(2, "0")}${nb.toString(16).padStart(2, "0")}`;
}

export const DitherBg: React.FC<DitherBgProps> = ({
  preset = "bayerWarp",
  seed = 0,
  motionSpeed = 0.6,
  timeOffsetMs = 0,
  pulse = 0,
  pulseIntegral = 0,
  pulseMode = "surge",
  surgeMs = 2400,
  particlePunch = 3.0,
  glowPunch = 0.45,
  zoomPunch = 0.06,
  colorBack = "#060606",
  colorFront,
  size,
  scale = 1.0,
  shape,
  ditherType,
  opacity = 1,
  vignette = 0.45,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();

  const hasSeed = seed !== 0 && seed !== "";
  const seedTimeMs = hasSeed ? hashSeed(seed, 11) * 24000 : 0;
  const seedRotation = hasSeed ? hashSeed(seed, 23) * 360 : 0;
  const seedOffsetX = hasSeed ? (hashSeed(seed, 37) - 0.5) * 0.7 : 0;
  const seedOffsetY = hasSeed ? (hashSeed(seed, 53) - 0.5) * 0.7 : 0;

  const clampedPulse = Math.max(0, Math.min(1, pulse));
  const useSurge = pulseMode === "surge" || pulseMode === "surge+particles" || pulseMode === "surge+glow";
  const useParticles = pulseMode === "particles" || pulseMode === "surge+particles";
  const useGlow = pulseMode === "glow" || pulseMode === "surge+glow";
  const useZoom = pulseMode === "zoom";

  const activeScale = scale * (1 + (useZoom ? clampedPulse * zoomPunch : 0));
  const surgeOffsetMs = useSurge ? pulseIntegral * surgeMs : 0;

  // 100% deterministic shader time driven purely from Remotion's frame clock (speed=0 disables rAF)
  const deterministicMs =
    seedTimeMs + timeOffsetMs + (frame / fps) * 1000 * motionSpeed + surgeOffsetMs;

  const renderShader = () => {
    const base = {
      width,
      height,
      minPixelRatio: 1,
      webGlContextAttributes: WEBGL_ATTRS,
      rotation: seedRotation,
      offsetX: seedOffsetX,
      offsetY: seedOffsetY,
      style: { width: "100%", height: "100%", display: "block" } as React.CSSProperties,
    };

    const animated = {
      ...base,
      speed: 0,
      frame: deterministicMs,
    };

    if (preset === "neuroInk") {
      return (
        <NeuroNoise
          {...animated}
          colorBack={colorBack}
          colorMid={brightenHex(colorFront ?? "#343432", useGlow ? clampedPulse * glowPunch * 0.6 : 0)}
          colorFront={brightenHex("#9A9A94", useGlow ? clampedPulse * glowPunch * 0.5 : 0)}
          brightness={0.11 + (useGlow ? clampedPulse * glowPunch * 0.25 : 0)}
          contrast={0.42}
          scale={activeScale * 1.1}
        />
      );
    }

    if (preset === "grainNoir") {
      const mid = brightenHex(colorFront ?? "#383836", useGlow ? clampedPulse * glowPunch * 0.5 : 0);
      return (
        <GrainGradient
          {...animated}
          colorBack={colorBack}
          colors={["#1B1B1A", mid, "#0D0D0D"]}
          shape="wave"
          softness={0.55}
          intensity={0.45 + (useParticles ? clampedPulse * 0.25 : 0)}
          noise={Math.min(1, 0.72 + (useParticles ? clampedPulse * 0.22 : 0))}
          scale={activeScale}
        />
      );
    }

    if (preset === "godRays") {
      return (
        <GodRays
          {...animated}
          colorBack={colorBack}
          colorBloom={brightenHex(colorFront ?? "#5A5A56", useGlow ? clampedPulse * glowPunch : 0)}
          colors={[
            brightenHex("#3A3A38", useGlow ? clampedPulse * glowPunch * 0.7 : 0),
            brightenHex("#686862", useGlow ? clampedPulse * glowPunch * 0.9 : 0),
            "#222220",
          ]}
          density={0.45}
          spotty={0.42}
          midSize={0.22 + (useGlow ? clampedPulse * 0.12 : 0)}
          midIntensity={0.25 + (useGlow ? clampedPulse * glowPunch * 0.55 : 0)}
          intensity={0.62 + (useGlow ? clampedPulse * glowPunch * 0.45 : 0)}
          bloom={0.35 + (useGlow ? clampedPulse * glowPunch * 0.4 : 0)}
          scale={activeScale}
        />
      );
    }

    if (preset === "smokeRing") {
      return (
        <SmokeRing
          {...animated}
          colorBack={colorBack}
          colors={[
            brightenHex(colorFront ?? "#5E5E5A", useGlow ? clampedPulse * glowPunch * 0.8 : 0),
            "#2C2C2A",
            "#141414",
          ]}
          radius={0.42}
          thickness={0.55 + (useParticles ? clampedPulse * 0.18 : 0)}
          innerShape={0.85}
          noiseScale={2.2}
          noiseIterations={5}
          scale={activeScale}
        />
      );
    }

    if (preset === "dotGrid") {
      const surgeDrift = useSurge ? pulseIntegral * 0.14 : 0;
      const driftOffset = ((frame / fps) * 0.04 * motionSpeed + surgeDrift) % 1;
      const baseDot = size ?? 3;
      const activeDot = baseDot + (useParticles ? clampedPulse * particlePunch : 0);
      return (
        <DotGrid
          {...base}
          colorBack={colorBack}
          colorFill={brightenHex(colorFront ?? "#4A4A46", useGlow ? clampedPulse * glowPunch : 0)}
          colorStroke="#1C1C1B"
          size={activeDot}
          gapX={28}
          gapY={28}
          strokeWidth={0}
          sizeRange={0.35}
          opacityRange={0.55}
          shape="circle"
          scale={activeScale}
          offsetX={seedOffsetX + driftOffset}
          offsetY={seedOffsetY + driftOffset * 0.6}
        />
      );
    }

    // 1-bit ordered Bayer dithering presets (all 7 shapes)
    const presetConfig: Record<
      Exclude<DitherPreset, "neuroInk" | "grainNoir" | "godRays" | "smokeRing" | "dotGrid">,
      { shape: DitheringShape; type: DitheringType; size: number; front: string; scale: number }
    > = {
      bayerWarp: { shape: "warp", type: "4x4", size: 3, front: "#3A3A38", scale: 1.0 },
      bayerSimplex: { shape: "simplex", type: "8x8", size: 2, front: "#424240", scale: 1.2 },
      bayerSwirl: { shape: "swirl", type: "4x4", size: 3, front: "#4A4A46", scale: 0.95 },
      bayerRipple: { shape: "ripple", type: "2x2", size: 3, front: "#454542", scale: 1.05 },
      bayerSphere: { shape: "sphere", type: "4x4", size: 3, front: "#52524E", scale: 0.9 },
      bayerWave: { shape: "wave", type: "4x4", size: 3, front: "#444440", scale: 1.05 },
      bayerDots: { shape: "dots", type: "8x8", size: 2, front: "#4A4A46", scale: 1.1 },
    };

    const cfg = presetConfig[preset];
    const activeSize = (size ?? cfg.size) + (useParticles ? clampedPulse * particlePunch : 0);
    const activeFront = brightenHex(colorFront ?? cfg.front, useGlow ? clampedPulse * glowPunch : 0);

    return (
      <Dithering
        {...animated}
        colorBack={colorBack}
        colorFront={activeFront}
        shape={shape ?? cfg.shape}
        type={ditherType ?? cfg.type}
        size={activeSize}
        scale={activeScale * cfg.scale}
      />
    );
  };

  const clampedVignette = Math.max(0, Math.min(1, vignette));

  return (
    <AbsoluteFill style={{ backgroundColor: colorBack, overflow: "hidden" }}>
      <AbsoluteFill style={{ opacity }}>{renderShader()}</AbsoluteFill>
      {clampedVignette > 0 && (
        <AbsoluteFill
          style={{
            pointerEvents: "none",
            background: `radial-gradient(ellipse at center, rgba(6,6,6,0) 35%, rgba(6,6,6,${(0.88 * clampedVignette).toFixed(2)}) 100%)`,
          }}
        />
      )}
    </AbsoluteFill>
  );
};
