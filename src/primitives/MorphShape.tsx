import React, { useMemo } from "react";
import { combine, interpolate, interpolateAll, separate } from "flubber";

export interface MorphShapeProps {
  /** Starting SVG path string (or array of path strings for N->1 combine / N->N morph). */
  from: string | string[];
  /** Target SVG path string (or array of path strings for 1->N split / N->N morph). */
  to: string | string[];
  /** Deterministic morph progress in [0, 1] (0 = `from`, 1 = `to`). */
  progress: number;
  /** Flubber resampling smoothness (default: 4; smaller = smoother curves, larger = sharper geometric facets). */
  maxSegmentLength?: number;
  /** SVG viewBox coordinate system (default: "0 0 1000 1000"). */
  viewBox?: string;
  /** Rendered SVG width (default: "100%"). */
  width?: number | string;
  /** Rendered SVG height (default: "100%"). */
  height?: number | string;
  /** Fill color (default: "#F4F4F0"). */
  fill?: string;
  /** Stroke color (default: "none"). */
  stroke?: string;
  /** Stroke width in viewBox units (default: 0). */
  strokeWidth?: number;
  /** SVG stroke-linejoin (default: "round"). */
  strokeLinejoin?: "miter" | "round" | "bevel";
  /** Overall SVG opacity 0..1 (default: 1). */
  opacity?: number;
  /** Optional inline styles on the outer `<svg>` element. */
  style?: React.CSSProperties;
}

type PathFn = (t: number) => string | string[];

export const MorphShape: React.FC<MorphShapeProps> = ({
  from,
  to,
  progress,
  maxSegmentLength = 4,
  viewBox = "0 0 1000 1000",
  width = "100%",
  height = "100%",
  fill = "#F4F4F0",
  stroke = "none",
  strokeWidth = 0,
  strokeLinejoin = "round",
  opacity = 1,
  style,
}) => {
  const fromKey = Array.isArray(from) ? from.join("|") : from;
  const toKey = Array.isArray(to) ? to.join("|") : to;

  const interpolator = useMemo<PathFn>(() => {
    const opts = { maxSegmentLength };
    const fromArr = Array.isArray(from);
    const toArr = Array.isArray(to);

    const wrap = (res: unknown): PathFn => {
      if (Array.isArray(res)) {
        const fns = res as Array<(t: number) => string>;
        return (t: number) => fns.map((fn) => fn(t));
      }
      return res as PathFn;
    };

    if (!fromArr && !toArr) {
      return wrap(interpolate(from, to, opts));
    }
    if (!fromArr && toArr) {
      return wrap(separate(from, to, { ...opts, single: false }));
    }
    if (fromArr && !toArr) {
      return wrap(combine(from, to, { ...opts, single: false }));
    }
    return wrap(interpolateAll(from as string[], to as string[], opts));
  }, [fromKey, toKey, maxSegmentLength]);

  const clamped = Math.max(0, Math.min(1, progress));
  // Snap resting endpoints to exact source/target paths so separate/combine never show 1px SVG sub-polygon seams
  let paths: string[];
  if (clamped <= 0.001) {
    paths = Array.isArray(from) ? from : [from];
  } else if (clamped >= 0.999) {
    paths = Array.isArray(to) ? to : [to];
  } else {
    const raw = interpolator(clamped);
    paths = Array.isArray(raw) ? raw : [raw];
  }

  return (
    <svg
      viewBox={viewBox}
      width={width}
      height={height}
      style={{ display: "block", overflow: "visible", opacity, ...style }}
    >
      {paths.map((d, i) => (
        <path
          key={i}
          d={d}
          fill={fill}
          stroke={stroke}
          strokeWidth={strokeWidth}
          strokeLinejoin={strokeLinejoin}
        />
      ))}
    </svg>
  );
};
