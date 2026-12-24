import React from "react";
import { AbsoluteFill, Audio, Img, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";

export type ImpactMode =
  | "invert"
  | "blackout"
  | "whiteout"
  | "impactCut"
  | "stutter"
  | "slice"
  | "echoSplit"
  | "shutter"
  | "morph";

export interface ImpactFlashProps {
  /** Exact frame when the impact fires. */
  atFrame: number;
  /** Duration in frames (defaults to a tuned frame count per mode if omitted). */
  durationInFrames?: number;
  /** Visual hit style (default: "invert"). */
  mode?: ImpactMode;
  /** Peak opacity / strength 0..1 (default: 1). */
  intensity?: number;
  /** Optional scene children — required for scene-manipulation modes (`slice`, `echoSplit`), optional for overlays. */
  children?: React.ReactNode;

  // --- `slice` options ---
  /** Max horizontal strip displacement in px for `slice` mode (default: 44). */
  slicePx?: number;
  /** Vertical percentage seam positions `[topPct, bottomPct]` for `slice` (default: `[44, 56]` so center subjects get cleaved). */
  sliceSeams?: [number, number];

  // --- `echoSplit` options ---
  /** Max horizontal ghost-echo offset in px for `echoSplit` mode (default: 28). */
  echoPx?: number;
  /** Add subtle red/cyan chromatic aberration to `echoSplit` instead of pure B&W ink ghosting (default: false). */
  chromatic?: boolean;

  // --- `shutter` options ---
  /** Cinema-gate close axis for `shutter` mode (default: "vertical" = top/bottom bars). */
  shutterAxis?: "vertical" | "horizontal";

  // --- `morph` options ---
  /** Single plate path relative to `public/` (or data:/http URI). Shorthand for `frames: [src]`. */
  src?: string;
  /** Ordered multi-frame sakuga sequence (paths relative to `public/` or data:/http URIs). */
  frames?: string[];
  /** How many timeline frames each morph plate holds (default: 2 = crisp on-2s anime crunch at 60fps). */
  holdFramesPerPlate?: number;
  /** Optional 1-frame anticipation flash right before morph plates ("invert" | "blackout" | "none"). */
  leadIn?: "invert" | "blackout" | "none";
  /** Blend mode for `morph` impact frames (default: "normal"). */
  blendMode?: "normal" | "screen" | "difference" | "lighten";
  /** Subtle zoom kick across the morph sequence (default: 1.02). */
  scaleKickEnd?: number;

  // --- Micro-SFX options ---
  /** Optional micro-SFX path relative to `public/` (e.g. "sfx/sub_impact.wav"). */
  sfx?: string;
  /** Micro-SFX volume 0..1 (default: 0.7). */
  sfxVolume?: number;
}

const DEFAULT_DURATIONS: Record<Exclude<ImpactMode, "morph">, number> = {
  invert: 4,
  blackout: 5,
  whiteout: 6,
  impactCut: 6,
  stutter: 6,
  slice: 5,
  echoSplit: 5,
  shutter: 6,
};

function resolveAsset(path: string): string {
  if (path.startsWith("data:") || path.startsWith("http://") || path.startsWith("https://")) {
    return path;
  }
  return staticFile(path);
}

export const ImpactFlash: React.FC<ImpactFlashProps> = ({
  atFrame,
  durationInFrames,
  mode = "invert",
  intensity = 1,
  children,
  slicePx = 44,
  sliceSeams = [44, 56],
  echoPx = 28,
  chromatic = false,
  shutterAxis = "vertical",
  src,
  frames,
  holdFramesPerPlate = 2,
  leadIn = "invert",
  blendMode = "normal",
  scaleKickEnd = 1.02,
  sfx,
  sfxVolume = 0.7,
}) => {
  const frame = useCurrentFrame();
  const plateList = frames && frames.length > 0 ? frames : src ? [src] : [];
  const leadFrames = mode === "morph" && leadIn !== "none" ? 1 : 0;

  const totalDuration =
    durationInFrames ??
    (mode === "morph"
      ? plateList.length > 0
        ? leadFrames + plateList.length * holdFramesPerPlate
        : 3
      : DEFAULT_DURATIONS[mode]);

  const local = frame - atFrame;
  const active = local >= 0 && local < totalDuration;
  const progress = active
    ? totalDuration <= 1
      ? 0
      : local / (totalDuration - 1)
    : 0;
  const clampedIntensity = Math.max(0, Math.min(1, intensity));

  // --- Scene-manipulation rendering (`slice`, `echoSplit`) ---
  const renderScene = () => {
    if (!children) return null;

    if (active && mode === "slice") {
      // Sharp exponential decay across the slice frames: cleaves right through center subject
      const decay = Math.pow(1 - progress, 1.35) * clampedIntensity;
      const shift = slicePx * decay;
      const [s1, s2] = sliceSeams;
      const bands = [
        { clip: `inset(0% 0% ${100 - s1}% 0%)`, dx: -shift },
        { clip: `inset(${s1}% 0% ${100 - s2}% 0%)`, dx: shift * 1.35 },
        { clip: `inset(${s2}% 0% 0% 0%)`, dx: -shift * 0.85 },
      ];
      return (
        <AbsoluteFill style={{ overflow: "hidden" }}>
          {bands.map((b, i) => (
            <AbsoluteFill
              key={i}
              style={{
                clipPath: b.clip,
                transform: `translateX(${b.dx.toFixed(2)}px)`,
              }}
            >
              {children}
            </AbsoluteFill>
          ))}
          {/* Razor seam lines on the first 2 frames */}
          {local <= 1 && (
            <>
              <div
                style={{
                  position: "absolute",
                  left: 0,
                  right: 0,
                  top: `${s1}%`,
                  height: 2,
                  backgroundColor: "#FFFFFF",
                  mixBlendMode: "difference",
                  opacity: 0.95 * clampedIntensity,
                }}
              />
              <div
                style={{
                  position: "absolute",
                  left: 0,
                  right: 0,
                  top: `${s2}%`,
                  height: 2,
                  backgroundColor: "#FFFFFF",
                  mixBlendMode: "difference",
                  opacity: 0.95 * clampedIntensity,
                }}
              />
            </>
          )}
        </AbsoluteFill>
      );
    }

    if (active && mode === "echoSplit") {
      const decay = Math.pow(1 - progress, 1.35) * clampedIntensity;
      const offset = echoPx * decay;
      const echoOpacity = 0.55 * decay;
      return (
        <AbsoluteFill style={{ overflow: "hidden" }}>
          {children}
          <AbsoluteFill
            style={{
              transform: `translateX(${(-offset).toFixed(2)}px)`,
              opacity: echoOpacity,
              mixBlendMode: "screen",
              filter: chromatic ? "sepia(1) saturate(4) hue-rotate(-50deg)" : "contrast(1.3)",
              pointerEvents: "none",
            }}
          >
            {children}
          </AbsoluteFill>
          <AbsoluteFill
            style={{
              transform: `translateX(${offset.toFixed(2)}px)`,
              opacity: echoOpacity,
              mixBlendMode: "screen",
              filter: chromatic ? "sepia(1) saturate(4) hue-rotate(150deg)" : "contrast(1.3)",
              pointerEvents: "none",
            }}
          >
            {children}
          </AbsoluteFill>
        </AbsoluteFill>
      );
    }

    return <AbsoluteFill>{children}</AbsoluteFill>;
  };

  // --- Overlay rendering ---
  const renderOverlay = () => {
    if (!active) return null;

    if (mode === "invert") {
      return (
        <AbsoluteFill
          style={{
            backgroundColor: "#FFFFFF",
            mixBlendMode: "difference",
            opacity: clampedIntensity,
            pointerEvents: "none",
          }}
        />
      );
    }

    if (mode === "blackout") {
      return (
        <AbsoluteFill
          style={{
            backgroundColor: "#000000",
            opacity: clampedIntensity,
            pointerEvents: "none",
          }}
        />
      );
    }

    if (mode === "whiteout") {
      // Hard overexposure spike on frame 0 -> smooth exponential camera-flash burn-down
      const op = clampedIntensity * Math.pow(1 - progress, 1.8);
      return (
        <AbsoluteFill
          style={{
            backgroundColor: "#FFFFFF",
            opacity: op,
            pointerEvents: "none",
          }}
        />
      );
    }

    if (mode === "impactCut") {
      // 3f blackout (real anticipation void) -> 2f invert (negative snap) -> 1f bright release
      const blackEnd = Math.max(1, Math.round(totalDuration * 0.5));
      const invertEnd = Math.max(blackEnd + 1, Math.round(totalDuration * 0.83));
      if (local < blackEnd) {
        return (
          <AbsoluteFill
            style={{ backgroundColor: "#000000", opacity: clampedIntensity, pointerEvents: "none" }}
          />
        );
      }
      if (local < invertEnd) {
        return (
          <AbsoluteFill
            style={{
              backgroundColor: "#FFFFFF",
              mixBlendMode: "difference",
              opacity: clampedIntensity,
              pointerEvents: "none",
            }}
          />
        );
      }
      return (
        <AbsoluteFill
          style={{
            backgroundColor: "#FFFFFF",
            opacity: 0.32 * clampedIntensity,
            pointerEvents: "none",
          }}
        />
      );
    }

    if (mode === "stutter") {
      // 2f invert -> 2f clear -> 2f invert (unmistakable rhythmic double-tap at 60fps)
      const third = Math.max(1, Math.floor(totalDuration / 3));
      const isClearBeat = local >= third && local < third * 2;
      if (isClearBeat) return null;
      return (
        <AbsoluteFill
          style={{
            backgroundColor: "#FFFFFF",
            mixBlendMode: "difference",
            opacity: clampedIntensity,
            pointerEvents: "none",
          }}
        />
      );
    }

    if (mode === "shutter") {
      // Fast cinema-gate slam shut -> 1f hold -> snap open
      const closePct = interpolate(progress, [0, 0.35, 0.58, 1], [0, 50, 50, 0], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      });
      const vertical = shutterAxis === "vertical";
      return (
        <AbsoluteFill style={{ pointerEvents: "none" }}>
          <div
            style={{
              position: "absolute",
              backgroundColor: "#000000",
              opacity: clampedIntensity,
              ...(vertical
                ? { top: 0, left: 0, right: 0, height: `${closePct}%` }
                : { top: 0, bottom: 0, left: 0, width: `${closePct}%` }),
            }}
          />
          <div
            style={{
              position: "absolute",
              backgroundColor: "#000000",
              opacity: clampedIntensity,
              ...(vertical
                ? { bottom: 0, left: 0, right: 0, height: `${closePct}%` }
                : { top: 0, bottom: 0, right: 0, width: `${closePct}%` }),
            }}
          />
        </AbsoluteFill>
      );
    }

    if (mode === "morph") {
      const isLeadInFrame = leadFrames > 0 && local === 0;
      const plateIdx =
        !isLeadInFrame && plateList.length > 0
          ? Math.min(plateList.length - 1, Math.floor((local - leadFrames) / Math.max(1, holdFramesPerPlate)))
          : -1;
      const currentPlate = plateIdx >= 0 ? plateList[plateIdx] : undefined;
      const scaleKick = interpolate(progress, [0, 1], [1.0, scaleKickEnd], {
        extrapolateRight: "clamp",
      });

      return (
        <AbsoluteFill style={{ pointerEvents: "none", overflow: "hidden" }}>
          {isLeadInFrame && leadIn === "invert" && (
            <AbsoluteFill
              style={{
                backgroundColor: "#FFFFFF",
                mixBlendMode: "difference",
                opacity: clampedIntensity,
              }}
            />
          )}
          {isLeadInFrame && leadIn === "blackout" && (
            <AbsoluteFill
              style={{
                backgroundColor: "#000000",
                opacity: clampedIntensity,
              }}
            />
          )}
          {currentPlate && (
            <AbsoluteFill style={{ mixBlendMode: blendMode, opacity: clampedIntensity }}>
              <Img
                src={resolveAsset(currentPlate)}
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                  transform: `scale(${scaleKick})`,
                  filter: plateIdx === 0 ? "contrast(1.2) brightness(1.04)" : "contrast(1.12)",
                }}
              />
            </AbsoluteFill>
          )}
        </AbsoluteFill>
      );
    }

    return null;
  };

  return (
    <>
      {sfx ? (
        <Sequence from={atFrame} durationInFrames={90}>
          <Audio src={resolveAsset(sfx)} volume={sfxVolume} />
        </Sequence>
      ) : null}
      {renderScene()}
      {renderOverlay()}
    </>
  );
};
