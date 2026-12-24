import React, { useEffect, useState } from "react";
import {
  AbsoluteFill,
  Easing,
  continueRender,
  delayRender,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { HalftoneDots, ImageDithering } from "@paper-design/shaders-react";

type ImageDitherType = NonNullable<React.ComponentProps<typeof ImageDithering>["type"]>;
type HalftoneType = NonNullable<React.ComponentProps<typeof HalftoneDots>["type"]>;
type HalftoneGrid = NonNullable<React.ComponentProps<typeof HalftoneDots>["grid"]>;

export type DitherImageMode = "bayer" | "halftone";

export interface DitherImageProps {
  /** Image path relative to `public/` (e.g. "footage/ttypurdue_nn.png") or absolute http/data URL. */
  src: string;
  /** Filter mode: 1-bit ordered Bayer dithering ("bayer") or manga halftone screentone ("halftone"). */
  mode?: DitherImageMode;
  /** How the image fits the frame (default: "cover"). */
  fit?: "cover" | "contain";
  /** Base dark ink/background color when `originalColors` is false (default: "#060606"). */
  colorBack?: string;
  /** Foreground ink color when `originalColors` is false (default: "#F0F0EA"). */
  colorFront?: string;
  /** Optional highlight ink color for 3-tone Bayer dithering (defaults to `colorFront` for classic 1-bit). */
  colorHighlight?: string;
  /** Sample original image colors instead of monochrome ink palette (default: false). */
  originalColors?: boolean;
  /** Invert source image luminance (default: false; in `halftone` mode `false` = light-paper manga print, `true` = dark-noir ink). */
  inverted?: boolean;
  /** Zoom scale (default: 1). */
  scale?: number;

  // --- Bayer mode options ---
  /** Bayer matrix type (default: "4x4"). */
  ditherType?: ImageDitherType;
  /** Target dither pixel grid size in px for `bayer` mode (default: 2.5). Locked static when `resolve` is 0. */
  size?: number;
  /** Number of color steps 1..7 for `bayer` mode (default: 2 = crisp 1-bit). */
  colorSteps?: number;
  /**
   * Dither resolve intensity knob (default: 0 = locked static texture).
   * Positive `0..1` resolves coarse -> crisp (`size + resolve * 10` -> `size`).
   * Negative `-1..0` resolves crisp -> coarse (`size` -> `size + |resolve| * 10`).
   */
  resolve?: number;
  /** Discrete stepped snaps for resolve (default: 0 = smooth ease; `>= 2` snaps cleanly on beats with zero moiré crawl). */
  resolveSteps?: number;
  /** Duration of the resolve in frames (default: 36 = 0.6s at 60fps). */
  resolveFrames?: number;
  /** Frame offset before the resolve begins (default: 0). */
  resolveDelay?: number;

  // --- Halftone mode options ---
  /** Halftone dot style (default: "classic"). */
  halftoneType?: HalftoneType;
  /** Halftone grid geometry (default: "hex"). */
  halftoneGrid?: HalftoneGrid;
  /** Halftone cell size 0.01..1 relative to image box (default: 0.18). */
  halftoneSize?: number;
  /** Max dot radius relative to cell 0..2 (default: 1.15). */
  radius?: number;
  /** Image contrast 0..1 for halftone sampling (default: 0.55). */
  contrast?: number;
  /** Subtle print grain overlay 0..1 for halftone mode (default: 0.15). */
  grainOverlay?: number;
}

const WEBGL_ATTRS: WebGLContextAttributes = {
  preserveDrawingBuffer: true,
  antialias: false,
  alpha: false,
};

function resolveSrc(path: string): string {
  if (path.startsWith("data:") || path.startsWith("http://") || path.startsWith("https://")) {
    return path;
  }
  return staticFile(path);
}

export const DitherImage: React.FC<DitherImageProps> = ({
  src,
  mode = "bayer",
  fit = "cover",
  colorBack = "#060606",
  colorFront = "#F0F0EA",
  colorHighlight,
  originalColors = false,
  inverted = false,
  scale = 1,
  ditherType = "4x4",
  size = 2.5,
  colorSteps = 2,
  resolve = 0,
  resolveSteps = 0,
  resolveFrames = 36,
  resolveDelay = 0,
  halftoneType = "classic",
  halftoneGrid = "hex",
  halftoneSize = 0.18,
  radius = 1.15,
  contrast = 0.55,
  grainOverlay = 0.15,
}) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const resolvedUrl = resolveSrc(src);
  const [imgEl, setImgEl] = useState<HTMLImageElement | null>(null);

  const effectiveInverted = inverted;

  // Compute deterministic Bayer pixel size from `resolve` knob (0 = locked static)
  let effectiveSize = size;
  if (mode === "bayer" && Math.abs(resolve) > 0.001) {
    const mag = Math.min(1, Math.abs(resolve));
    const coarseSize = size + mag * 10;
    const rawT = interpolate(frame, [resolveDelay, resolveDelay + Math.max(1, resolveFrames)], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: resolveSteps >= 2 ? Easing.linear : Easing.out(Easing.cubic),
    });
    const t =
      resolveSteps >= 2
        ? Math.min(1, Math.floor(rawT * resolveSteps) / (resolveSteps - 1))
        : rawT;
    effectiveSize = resolve > 0
      ? coarseSize + (size - coarseSize) * t
      : size + (coarseSize - size) * t;
  }

  // Preload HTMLImageElement with delayRender so WebGL sampler2D is guaranteed ready on frame 0
  useEffect(() => {
    const handle = delayRender(`DitherImage load: ${resolvedUrl}`);
    let cancelled = false;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      if (!cancelled) setImgEl(img);
      continueRender(handle);
    };
    img.onerror = () => {
      continueRender(handle);
    };
    img.src = resolvedUrl;
    return () => {
      cancelled = true;
    };
  }, [resolvedUrl]);

  if (!imgEl) {
    return <AbsoluteFill style={{ backgroundColor: colorBack }} />;
  }

  const common = {
    width,
    height,
    speed: 0,
    frame: 0,
    fit,
    scale,
    minPixelRatio: 1,
    webGlContextAttributes: WEBGL_ATTRS,
    style: { width: "100%", height: "100%", display: "block" } as React.CSSProperties,
  };

  return (
    <AbsoluteFill style={{ backgroundColor: colorBack, overflow: "hidden" }}>
      {mode === "halftone" ? (
        <HalftoneDots
          {...common}
          image={imgEl}
          colorBack={colorBack}
          colorFront={colorFront}
          originalColors={originalColors}
          inverted={effectiveInverted}
          type={halftoneType}
          grid={halftoneGrid}
          size={halftoneSize}
          radius={radius}
          contrast={contrast}
          grainMixer={0.1}
          grainOverlay={grainOverlay}
          grainSize={0.4}
        />
      ) : (
        <ImageDithering
          {...common}
          image={imgEl}
          colorBack={colorBack}
          colorFront={colorFront}
          colorHighlight={colorHighlight ?? colorFront}
          originalColors={originalColors}
          inverted={effectiveInverted}
          type={ditherType}
          size={effectiveSize}
          colorSteps={colorSteps}
        />
      )}
    </AbsoluteFill>
  );
};
