import React from "react";
import { AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";

export type CameraEase = "smooth" | "whip" | "snap" | "heavy" | "linear";

export interface CameraKeyframe {
  frame: number;
  x?: number;
  y?: number;
  zoom?: number;
  rotate?: number;
  /** 2.5D perspective tilt around X axis (degrees). */
  tiltX?: number;
  /** 2.5D perspective tilt around Y axis (degrees). */
  tiltY?: number;
  /** Easing used to transition FROM the previous keyframe INTO this one. */
  ease?: CameraEase;
}

export interface CameraHitStop {
  /** Exact frame where the camera freezes for an impact hit-stop. */
  atFrame: number;
  /** Number of frames to hold the frozen camera pose before resuming seamlessly. */
  durationInFrames: number;
}

export interface CameraProps {
  keyframes: CameraKeyframe[];
  /** Optional anime hit-stops: freezes camera pose during impact frames, then resumes seamlessly with zero teleport and zero beat drift. */
  hitStops?: CameraHitStop[];
  /** Optional 0..1 micro-shake intensity (seeded per-frame, no Math.random). */
  shake?: number;
  /** Max shake translation in pixels when shake=1 (default: 10). */
  shakePx?: number;
  /** Max shake rotation in degrees when shake=1 (default: 0.6). */
  shakeDeg?: number;
  /** Optional 0..1 zoom-punch kick (classic edit move, distinct from shake). */
  punch?: number;
  /** Extra zoom added when punch=1 (default: 0.06 = +6%). */
  punchZoom?: number;
  /** Optional 0..1 slow ambient handheld drift so still holds feel alive. */
  drift?: number;
  /** Optional 0..1 velocity-proportional motion blur during fast whips/zooms. */
  motionBlur?: number;
  /** Max blur radius in px at high velocity when motionBlur=1 (default: 8). */
  maxBlurPx?: number;
  /** CSS perspective distance in px when tiltX/tiltY are used (default: 1200). */
  perspective?: number;
  /** Optional backdrop color behind the transformed canvas (default: "transparent"). */
  backgroundColor?: string;
  children: React.ReactNode;
}

interface ResolvedKF {
  frame: number;
  x: number;
  y: number;
  zoom: number;
  rotate: number;
  tiltX: number;
  tiltY: number;
  ease: CameraEase;
}

interface Pose {
  x: number;
  y: number;
  zoom: number;
  rotate: number;
  tiltX: number;
  tiltY: number;
}

function resolveKeyframes(kfs: CameraKeyframe[]): ResolvedKF[] {
  const sorted = [...kfs].sort((a, b) => a.frame - b.frame);
  const out: ResolvedKF[] = [];
  let prev: ResolvedKF = {
    frame: 0,
    x: 0,
    y: 0,
    zoom: 1,
    rotate: 0,
    tiltX: 0,
    tiltY: 0,
    ease: "smooth",
  };
  for (const kf of sorted) {
    const next: ResolvedKF = {
      frame: kf.frame,
      x: kf.x ?? prev.x,
      y: kf.y ?? prev.y,
      zoom: kf.zoom ?? prev.zoom,
      rotate: kf.rotate ?? prev.rotate,
      tiltX: kf.tiltX ?? prev.tiltX,
      tiltY: kf.tiltY ?? prev.tiltY,
      ease: kf.ease ?? "smooth",
    };
    out.push(next);
    prev = next;
  }
  return out;
}

function computeProgress(
  frame: number,
  fromFrame: number,
  toFrame: number,
  ease: CameraEase,
  fps: number,
): number {
  const duration = Math.max(1, toFrame - fromFrame);
  if (ease === "snap") {
    return spring({
      frame: frame - fromFrame,
      fps,
      durationInFrames: duration,
      config: { damping: 14, stiffness: 220, mass: 0.8 },
    });
  }
  const t = interpolate(frame, [fromFrame, toFrame], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  if (ease === "linear") return t;
  if (ease === "heavy") return Easing.out(Easing.exp)(t);
  if (ease === "whip") {
    // Aggressive speed-ramp: slow anticipation -> violent fast middle -> soft settle
    return Easing.bezier(0.85, 0, 0.15, 1)(t);
  }
  // smooth (3Blue1Brown glide)
  return Easing.inOut(Easing.cubic)(t);
}

function samplePose(resolved: ResolvedKF[], frame: number, fps: number): Pose {
  if (resolved.length === 0) {
    return { x: 0, y: 0, zoom: 1, rotate: 0, tiltX: 0, tiltY: 0 };
  }
  if (resolved.length === 1 || frame <= resolved[0].frame) {
    const r = resolved[0];
    return { x: r.x, y: r.y, zoom: r.zoom, rotate: r.rotate, tiltX: r.tiltX, tiltY: r.tiltY };
  }
  const last = resolved[resolved.length - 1];
  if (frame >= last.frame) {
    return { x: last.x, y: last.y, zoom: last.zoom, rotate: last.rotate, tiltX: last.tiltX, tiltY: last.tiltY };
  }
  for (let i = 0; i < resolved.length - 1; i++) {
    const a = resolved[i];
    const b = resolved[i + 1];
    if (frame >= a.frame && frame <= b.frame) {
      const p = computeProgress(frame, a.frame, b.frame, b.ease, fps);
      return {
        x: a.x + (b.x - a.x) * p,
        y: a.y + (b.y - a.y) * p,
        zoom: a.zoom + (b.zoom - a.zoom) * p,
        rotate: a.rotate + (b.rotate - a.rotate) * p,
        tiltX: a.tiltX + (b.tiltX - a.tiltX) * p,
        tiltY: a.tiltY + (b.tiltY - a.tiltY) * p,
      };
    }
  }
  return { x: 0, y: 0, zoom: 1, rotate: 0, tiltX: 0, tiltY: 0 };
}

function seededNoise(frame: number, salt: number): number {
  const v = Math.sin(frame * 12.9898 + salt * 78.233) * 43758.5453;
  return (v - Math.floor(v)) * 2 - 1; // [-1, 1]
}

function remapFrameForHitStops(
  frame: number,
  hitStops: CameraHitStop[],
  resolved: ResolvedKF[],
): { effectiveFrame: number; isFrozen: boolean } {
  if (hitStops.length === 0) return { effectiveFrame: frame, isFrozen: false };
  const sorted = [...hitStops].sort((a, b) => a.atFrame - b.atFrame);

  for (let i = 0; i < sorted.length; i++) {
    const hs = sorted[i];
    const start = hs.atFrame;
    const end = hs.atFrame + Math.max(0, hs.durationInFrames);
    if (frame >= start && frame < end) {
      return { effectiveFrame: start, isFrozen: true };
    }
    // Find the next anchor (either the next hit-stop start or the next camera keyframe strictly after `start`)
    const nextHsStart = i + 1 < sorted.length ? sorted[i + 1].atFrame : Infinity;
    const nextKf = resolved.find((k) => k.frame > start)?.frame ?? Infinity;
    const anchor = Math.min(nextHsStart, nextKf);

    if (frame >= end && frame < anchor && Number.isFinite(anchor) && anchor > end) {
      const t = (frame - end) / (anchor - end);
      return { effectiveFrame: start + t * (anchor - start), isFrozen: false };
    }
  }
  return { effectiveFrame: frame, isFrozen: false };
}

export const Camera: React.FC<CameraProps> = ({
  keyframes,
  hitStops = [],
  shake = 0,
  shakePx = 10,
  shakeDeg = 0.6,
  punch = 0,
  punchZoom = 0.06,
  drift = 0,
  motionBlur = 0,
  maxBlurPx = 8,
  perspective = 1200,
  backgroundColor = "transparent",
  children,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const resolved = resolveKeyframes(keyframes);
  const { effectiveFrame, isFrozen } = remapFrameForHitStops(frame, hitStops, resolved);
  const pose = samplePose(resolved, effectiveFrame, fps);

  // Ambient handheld breathing drift (freezes cleanly on hit-stops so stills match 1:1)
  const clampedDrift = Math.max(0, Math.min(1, drift));
  const tSec = effectiveFrame / fps;
  const dx = clampedDrift > 0 ? Math.sin(tSec * 1.1) * 5 * clampedDrift : 0;
  const dy = clampedDrift > 0 ? Math.cos(tSec * 0.85) * 4 * clampedDrift : 0;
  const dr = clampedDrift > 0 ? Math.sin(tSec * 0.6) * 0.25 * clampedDrift : 0;

  // Seeded micro-shake (suppressed during hit-stop freeze so impact plates align cleanly)
  const clampedShake = isFrozen ? 0 : Math.max(0, Math.min(1, shake));
  const sx = clampedShake > 0 ? seededNoise(frame, 1) * shakePx * clampedShake : 0;
  const sy = clampedShake > 0 ? seededNoise(frame, 2) * shakePx * clampedShake : 0;
  const sr = clampedShake > 0 ? seededNoise(frame, 3) * shakeDeg * clampedShake : 0;

  // Zoom-punch kick
  const clampedPunch = isFrozen ? 0 : Math.max(0, Math.min(1, punch));
  const finalZoom = pose.zoom + clampedPunch * punchZoom;

  // Velocity-based motion blur (disabled when frozen; computed in effectiveFrame space)
  let blurPx = 0;
  const clampedBlur = isFrozen ? 0 : Math.max(0, Math.min(1, motionBlur));
  if (clampedBlur > 0 && frame > 0) {
    const prevEff = remapFrameForHitStops(frame - 1, hitStops, resolved).effectiveFrame;
    const prev = samplePose(resolved, prevEff, fps);
    const speed =
      Math.hypot(pose.x - prev.x, pose.y - prev.y) +
      Math.abs(pose.zoom - prev.zoom) * 450 +
      Math.abs(pose.rotate - prev.rotate) * 18;
    // Deadzone below 8 px/frame so slow glides stay razor-sharp
    const norm = Math.max(0, Math.min(1, (speed - 8) / 80));
    blurPx = norm * maxBlurPx * clampedBlur;
  }

  const hasTilt = Math.abs(pose.tiltX) > 0.001 || Math.abs(pose.tiltY) > 0.001;
  const tiltTransform = hasTilt
    ? `perspective(${perspective}px) rotateX(${pose.tiltX}deg) rotateY(${pose.tiltY}deg) `
    : "";

  return (
    <AbsoluteFill style={{ overflow: "hidden", backgroundColor }}>
      <AbsoluteFill
        style={{
          transformOrigin: "center center",
          transform: `${tiltTransform}scale(${finalZoom}) rotate(${pose.rotate + dr + sr}deg) translate(${-pose.x + (dx + sx) / Math.max(0.01, finalZoom)}px, ${-pose.y + (dy + sy) / Math.max(0.01, finalZoom)}px)`,
          filter: blurPx > 0.15 ? `blur(${blurPx.toFixed(2)}px)` : undefined,
          willChange: "transform, filter",
        }}
      >
        {children}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
