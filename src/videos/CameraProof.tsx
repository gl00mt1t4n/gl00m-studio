import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Camera, CameraHitStop, CameraKeyframe } from "../primitives/Camera";

/**
 * Piece #2 Visual Proof — Camera.tsx precision verification.
 * Proves:
 *  1. World-space targeting: scale -> rotate -> translate lands off-center (x, y) targets
 *     dead-center on the fixed screen-space crosshair even at zoom=2.8 and rotate=-4deg.
 *  2. All 4 easing curves: smooth, whip (+ velocity motionBlur), snap, heavy (+ 2.5D tilt).
 *  3. Seamless hitStops: freezes mid-move and resumes with zero teleport.
 *  4. Screen-normalized drift & zoom punch.
 */

const TARGETS = [
  { id: "ORIGIN", x: 0, y: 0, label: "(0, 0)" },
  { id: "TARGET A", x: 460, y: -220, label: "(+460, -220) · whip + 2.8x" },
  { id: "TARGET B", x: -480, y: 200, label: "(-480, +200) · snap + rot -4° + hitStop" },
  { id: "TARGET C", x: 320, y: 210, label: "(+320, +210) · heavy + 2.5D tilt" },
];

const KEYFRAMES: CameraKeyframe[] = [
  { frame: 0, x: 0, y: 0, zoom: 1.0, rotate: 0, tiltX: 0, tiltY: 0, ease: "smooth" },
  { frame: 45, x: 0, y: 0, zoom: 1.08, rotate: 0, tiltX: 0, tiltY: 0, ease: "smooth" },
  // Whip pan + 2.8x zoom onto off-center Target A
  { frame: 95, x: 460, y: -220, zoom: 2.8, rotate: 0, tiltX: 0, tiltY: 0, ease: "whip" },
  { frame: 140, x: 460, y: -220, zoom: 2.8, rotate: 0, tiltX: 0, tiltY: 0, ease: "smooth" },
  // Snap spring + rotation onto Target B (with mid-flight hit-stop at frame 165)
  { frame: 195, x: -480, y: 200, zoom: 2.4, rotate: -4, tiltX: 0, tiltY: 0, ease: "snap" },
  { frame: 235, x: -480, y: 200, zoom: 2.4, rotate: -4, tiltX: 0, tiltY: 0, ease: "smooth" },
  // Heavy exponential settle + 2.5D tilt onto Target C
  { frame: 285, x: 320, y: 210, zoom: 2.1, rotate: 0, tiltX: 6, tiltY: -7, ease: "heavy" },
  { frame: 320, x: 320, y: 210, zoom: 2.1, rotate: 0, tiltX: 6, tiltY: -7, ease: "smooth" },
  // Return cleanly to origin
  { frame: 360, x: 0, y: 0, zoom: 1.0, rotate: 0, tiltX: 0, tiltY: 0, ease: "heavy" },
];

const HIT_STOPS: CameraHitStop[] = [{ atFrame: 165, durationInFrames: 8 }];

const phaseLabel = (f: number): string => {
  if (f < 45) return "1/5 · SMOOTH + DRIFT → ORIGIN";
  if (f < 140) return "2/5 · WHIP + MOTION BLUR → TARGET A (+460, -220) @ 2.8x";
  if (f >= 165 && f < 173) return "3/5 · HIT-STOP FROZEN (8f) — ZERO TELEPORT CHECK";
  if (f < 235) return "3/5 · SNAP + ROTATE -4° → TARGET B (-480, +200) @ 2.4x";
  if (f < 320) return "4/5 · HEAVY + 2.5D TILT → TARGET C (+320, +210) @ 2.1x";
  return "5/5 · HEAVY RESET → ORIGIN (0, 0) @ 1.0x";
};

export const CameraProof: React.FC = () => {
  const frame = useCurrentFrame();
  const isHitStop = frame >= 165 && frame < 173;
  // Subtle single zoom punch right on frame 140 hold & frame 235 hold
  const punch =
    frame >= 115 && frame < 125
      ? Math.pow(0.5, (frame - 115) / 3)
      : frame >= 210 && frame < 220
        ? Math.pow(0.5, (frame - 210) / 3)
        : 0;

  return (
    <AbsoluteFill style={{ backgroundColor: "#0A0A0A", fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace" }}>
      <Camera
        keyframes={KEYFRAMES}
        hitStops={HIT_STOPS}
        drift={0.25}
        motionBlur={0.75}
        punch={punch}
        punchZoom={0.08}
        backgroundColor="#0A0A0A"
      >
        {/* World-space coordinate grid */}
        <AbsoluteFill
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(255,255,255,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.06) 1px, transparent 1px)",
            backgroundSize: "80px 80px",
            backgroundPosition: "center center",
          }}
        />

        {/* World axes through (0, 0) */}
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: "50%",
            height: 1,
            backgroundColor: "rgba(255,255,255,0.16)",
          }}
        />
        <div
          style={{
            position: "absolute",
            top: 0,
            bottom: 0,
            left: "50%",
            width: 1,
            backgroundColor: "rgba(255,255,255,0.16)",
          }}
        />

        {/* Precision world targets (dot centered on exact world coordinate (t.x, t.y)) */}
        {TARGETS.map((t) => (
          <div
            key={t.id}
            style={{
              position: "absolute",
              left: `calc(50% + ${t.x}px)`,
              top: `calc(50% + ${t.y}px)`,
              width: 0,
              height: 0,
            }}
          >
            {/* Target ring + center dot */}
            <div
              style={{
                position: "absolute",
                left: -22,
                top: -22,
                width: 44,
                height: 44,
                borderRadius: "50%",
                border: "2px solid #F4F4F0",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <div
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: "50%",
                  backgroundColor: "#F4F4F0",
                }}
              />
            </div>
            <div
              style={{
                position: "absolute",
                top: 30,
                left: 0,
                transform: "translateX(-50%)",
                textAlign: "center",
                whiteSpace: "nowrap",
              }}
            >
              <div
                style={{
                  color: "#F4F4F0",
                  fontSize: 16,
                  fontWeight: 700,
                  letterSpacing: "0.08em",
                }}
              >
                {t.id}
              </div>
              <div
                style={{
                  color: "rgba(244,244,240,0.6)",
                  fontSize: 12,
                }}
              >
                {t.label}
              </div>
            </div>
          </div>
        ))}
      </Camera>

      {/* Fixed screen-space viewport center reticle (proves targets land dead-center) */}
      <AbsoluteFill style={{ pointerEvents: "none" }}>
        <div
          style={{
            position: "absolute",
            left: "50%",
            top: "50%",
            width: 64,
            height: 2,
            backgroundColor: isHitStop ? "#FF3B30" : "#00E676",
            transform: "translate(-50%, -50%)",
            opacity: 0.85,
          }}
        />
        <div
          style={{
            position: "absolute",
            left: "50%",
            top: "50%",
            width: 2,
            height: 64,
            backgroundColor: isHitStop ? "#FF3B30" : "#00E676",
            transform: "translate(-50%, -50%)",
            opacity: 0.85,
          }}
        />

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
          }}
        >
          <span>
            <strong style={{ color: isHitStop ? "#FF3B30" : "#00E676" }}>PIECE #2 · CAMERA PROOF</strong>
            {"  //  "}
            {phaseLabel(frame)}
          </span>
          <span style={{ opacity: 0.75 }}>
            f={String(frame).padStart(3, "0")}/360 · green crosshair = exact screen center
          </span>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
