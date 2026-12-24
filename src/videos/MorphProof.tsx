import React from "react";
import { AbsoluteFill, Easing, Sequence, interpolate, useCurrentFrame } from "remotion";
import { MorphShape } from "../primitives/MorphShape";
import { circlePath, plusPath, polygonPath, rectPath, starPath } from "../lib/shapes";

/**
 * Piece #5 Visual Proof — MorphShape.tsx (`flubber`) across all 3 morph patterns:
 *  1. Segment 1 (0–2.5s): 1 -> 1 continuous geometric chain (Circle -> Pill -> Hexagon -> 4-pt Starburst).
 *  2. Segment 2 (2.5–5.0s): 1 -> 4 monolith split (`separate`) into 4 worker shards.
 *  3. Segment 3 (5.0–7.5s): 4 -> 1 shard combine (`combine`) into a bold Swiss cross emblem.
 */

const SEG_LEN = 150; // 2.5s per segment at 60fps -> 7.5s total
export const MORPH_PROOF_DURATION = SEG_LEN * 3;

const GridBackdrop: React.FC = () => (
  <AbsoluteFill
    style={{
      backgroundColor: "#060606",
      backgroundImage:
        "linear-gradient(to right, rgba(244,244,240,0.045) 1px, transparent 1px), linear-gradient(to bottom, rgba(244,244,240,0.045) 1px, transparent 1px)",
      backgroundSize: "64px 64px",
    }}
  />
);

const Hud: React.FC<{ title: string; desc: string; right: string; bottomTag: string }> = ({
  title,
  desc,
  right,
  bottomTag,
}) => (
  <>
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
        fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
        fontSize: 18,
        letterSpacing: "0.06em",
        pointerEvents: "none",
      }}
    >
      <span>
        <strong style={{ color: "#00E676" }}>{title}</strong>
        {"  //  "}
        {desc}
      </span>
      <span style={{ opacity: 0.78 }}>{right}</span>
    </div>
    <div
      style={{
        position: "absolute",
        bottom: 36,
        left: 0,
        right: 0,
        textAlign: "center",
        color: "#F4F4F0",
        fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
        fontSize: 16,
        letterSpacing: "0.22em",
        opacity: 0.72,
        pointerEvents: "none",
      }}
    >
      {bottomTag}
    </div>
  </>
);

// --- Segment 1: 1 -> 1 multi-step chain ---
const CHAIN_SHAPES = [
  circlePath(500, 500, 210),
  rectPath(500, 500, 520, 240, 120),
  polygonPath(500, 500, 240, 6, 0),
  starPath(500, 500, 270, 95, 4, -90),
];
const CHAIN_LABELS = ["CIRCLE", "PILL", "HEXAGON", "STARBURST"];

const Seg1Chain: React.FC = () => {
  const local = useCurrentFrame();
  // 3 transitions across 150 frames (~42 frames each + brief holds)
  const stepDur = 44;
  const idx = Math.min(2, Math.floor(Math.max(0, local - 8) / stepDur));
  const stepStart = 8 + idx * stepDur;
  const t = interpolate(local, [stepStart, stepStart + 32], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.cubic),
  });

  const from = CHAIN_SHAPES[idx];
  const to = CHAIN_SHAPES[idx + 1];

  return (
    <AbsoluteFill>
      <GridBackdrop />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
        <div style={{ width: 680, height: 680, position: "relative" }}>
          {/* Outer wireframe echo */}
          <div style={{ position: "absolute", inset: 0, transform: "scale(1.16)", opacity: 0.25 }}>
            <MorphShape
              from={from}
              to={to}
              progress={t}
              fill="none"
              stroke="#F4F4F0"
              strokeWidth={3}
            />
          </div>
          {/* Hero solid morph */}
          <MorphShape from={from} to={to} progress={t} fill="#F4F4F0" />
        </div>
      </AbsoluteFill>
      <Hud
        title="PIECE #5 · 1/3 · 1→1 MORPH CHAIN"
        desc="flubber interpolate() · continuous contour warp"
        right={`t=${t.toFixed(2)} · f=${local}/${SEG_LEN}`}
        bottomTag={`${CHAIN_LABELS[idx]}  →  ${CHAIN_LABELS[idx + 1]}`}
      />
    </AbsoluteFill>
  );
};

// --- Segment 2: 1 -> 4 Monolith Split ---
const MONOLITH = rectPath(500, 500, 380, 380, 28);
const SHARDS_4 = [
  rectPath(320, 320, 175, 175, 22),
  rectPath(680, 320, 175, 175, 22),
  rectPath(320, 680, 175, 175, 22),
  rectPath(680, 680, 175, 175, 22),
];

const Seg2Split: React.FC = () => {
  const local = useCurrentFrame();
  const t = interpolate(local, [22, 118], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.cubic),
  });

  return (
    <AbsoluteFill>
      <GridBackdrop />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
        <div style={{ width: 720, height: 720 }}>
          <MorphShape
            from={MONOLITH}
            to={SHARDS_4}
            progress={t}
            maxSegmentLength={4}
            fill="#F4F4F0"
            stroke="#00E676"
            strokeWidth={4}
          />
        </div>
      </AbsoluteFill>
      <Hud
        title="PIECE #5 · 2/3 · 1→4 SPLIT (SEPARATE)"
        desc="flubber separate() · 1 monolith → 4 worker shards"
        right={`split=${Math.round(t * 100)}% · f=${local}/${SEG_LEN}`}
        bottomTag={t < 0.5 ? "SINGLE MONOLITH" : "4× PARALLEL SHARDS"}
      />
    </AbsoluteFill>
  );
};

// --- Segment 3: 4 -> 1 Combine ---
const CORNER_DIAMONDS = [
  polygonPath(260, 260, 95, 4, 0),
  polygonPath(740, 260, 95, 4, 0),
  polygonPath(260, 740, 95, 4, 0),
  polygonPath(740, 740, 95, 4, 0),
];
const SWISS_CROSS = plusPath(500, 500, 440, 150);

const Seg3Combine: React.FC = () => {
  const local = useCurrentFrame();
  const t = interpolate(local, [20, 116], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.cubic),
  });

  return (
    <AbsoluteFill>
      <GridBackdrop />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
        <div style={{ width: 720, height: 720 }}>
          <MorphShape
            from={CORNER_DIAMONDS}
            to={SWISS_CROSS}
            progress={t}
            maxSegmentLength={4}
            fill="#F4F4F0"
          />
        </div>
      </AbsoluteFill>
      <Hud
        title="PIECE #5 · 3/3 · 4→1 COMBINE"
        desc="flubber combine() · 4 nodes → 1 unified emblem"
        right={`fuse=${Math.round(t * 100)}% · f=${local}/${SEG_LEN}`}
        bottomTag={t < 0.5 ? "4× SCATTERED NODES" : "UNIFIED CORE"}
      />
    </AbsoluteFill>
  );
};

export const MorphProof: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: "#060606" }}>
      <Sequence from={0} durationInFrames={SEG_LEN}>
        <Seg1Chain />
      </Sequence>
      <Sequence from={SEG_LEN} durationInFrames={SEG_LEN}>
        <Seg2Split />
      </Sequence>
      <Sequence from={SEG_LEN * 2} durationInFrames={SEG_LEN}>
        <Seg3Combine />
      </Sequence>
    </AbsoluteFill>
  );
};
