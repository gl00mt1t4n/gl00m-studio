import React from "react";
import { AbsoluteFill } from "remotion";

export type WiperAxis = "horizontal" | "vertical" | "diagonal";

export interface WiperProps {
  /** Base ("before") layer visible before the wipe sweeps over it. */
  before: React.ReactNode;
  /** Revealed ("after") layer uncovered as `progress` goes 0 -> 1. */
  after: React.ReactNode;
  /** Deterministic wipe progress in [0, 1] (0 = 100% before, 1 = 100% after). */
  progress: number;
  /** Wipe sweep direction (default: "horizontal"). */
  axis?: WiperAxis;
  /** Horizontal slant offset (%) for `"diagonal"` mode (default: 14). */
  diagonalSkewPct?: number;
  /** Show crisp glowing monochrome hairline along the wipe seam (default: true). */
  showDivider?: boolean;
  /** Divider line color (default: "#F4F4F0"). */
  dividerColor?: string;
  /** Optional subtle tag for the `before` side (e.g. "1-BIT BAYER"). */
  beforeLabel?: string;
  /** Optional subtle tag for the `after` side (e.g. "LIVE RENDER"). */
  afterLabel?: string;
}

export const Wiper: React.FC<WiperProps> = ({
  before,
  after,
  progress,
  axis = "horizontal",
  diagonalSkewPct = 14,
  showDivider = true,
  dividerColor = "#F4F4F0",
  beforeLabel,
  afterLabel,
}) => {
  const p = Math.max(0, Math.min(1, progress));
  const pct = p * 100;

  let afterClip = "";
  let lineCoords: { x1: number; y1: number; x2: number; y2: number } | null = null;

  if (axis === "horizontal") {
    // Sweeps left -> right revealing `after`
    afterClip = `inset(0% ${(100 - pct).toFixed(3)}% 0% 0%)`;
    lineCoords = { x1: pct, y1: 0, x2: pct, y2: 100 };
  } else if (axis === "vertical") {
    // Sweeps top -> bottom revealing `after`
    afterClip = `inset(0% 0% ${(100 - pct).toFixed(3)}% 0%)`;
    lineCoords = { x1: 0, y1: pct, x2: 100, y2: pct };
  } else {
    // Diagonal razor sweep across the frame (extends by skew so p=0 is fully hidden and p=1 is fully revealed)
    const span = 100 + diagonalSkewPct;
    const topX = p * span;
    const botX = p * span - diagonalSkewPct;
    afterClip = `polygon(0% 0%, ${topX.toFixed(3)}% 0%, ${botX.toFixed(3)}% 100%, 0% 100%)`;
    lineCoords = { x1: topX, y1: 0, x2: botX, y2: 100 };
  }

  const dividerVisible = showDivider && p > 0.002 && p < 0.998 && lineCoords !== null;

  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      {/* Before layer */}
      <AbsoluteFill>{before}</AbsoluteFill>

      {/* Clipped After layer */}
      <AbsoluteFill style={{ clipPath: afterClip }}>{after}</AbsoluteFill>

      {/* Crisp glowing hairline seam */}
      {dividerVisible && lineCoords && (
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            pointerEvents: "none",
            overflow: "visible",
          }}
        >
          <line
            x1={lineCoords.x1}
            y1={lineCoords.y1}
            x2={lineCoords.x2}
            y2={lineCoords.y2}
            stroke={dividerColor}
            strokeWidth={2.5}
            vectorEffect="non-scaling-stroke"
            style={{ filter: "drop-shadow(0 0 8px rgba(255,255,255,0.85))" }}
          />
        </svg>
      )}

      {/* Optional corner labels */}
      {beforeLabel && p < 0.92 && (
        <div
          style={{
            position: "absolute",
            bottom: 32,
            right: 36,
            padding: "6px 14px",
            backgroundColor: "rgba(6,6,6,0.78)",
            border: "1px solid rgba(244,244,240,0.3)",
            color: "#F4F4F0",
            fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
            fontSize: 14,
            letterSpacing: "0.14em",
            pointerEvents: "none",
          }}
        >
          {beforeLabel}
        </div>
      )}
      {afterLabel && p > 0.08 && (
        <div
          style={{
            position: "absolute",
            bottom: 32,
            left: 36,
            padding: "6px 14px",
            backgroundColor: "rgba(6,6,6,0.78)",
            border: "1px solid rgba(244,244,240,0.3)",
            color: "#00E676",
            fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
            fontSize: 14,
            letterSpacing: "0.14em",
            pointerEvents: "none",
          }}
        >
          {afterLabel}
        </div>
      )}
    </AbsoluteFill>
  );
};
