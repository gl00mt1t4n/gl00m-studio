import React from "react";
import { AbsoluteFill, Easing, Img, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import { DitherImage } from "../primitives/DitherImage";
import { Wiper } from "../primitives/Wiper";

/**
 * Piece #4B + #4C Visual Proof — DitherImage.tsx + Wiper.tsx on Evangelion wallpaper (`eva_red.png`).
 *  1. Segment 1 (0–2.5s): DitherImage stepped 4-beat resolve (`resolve=1, resolveSteps=4`) settling into locked 2.5px ink.
 *  2. Segment 2 (2.5–5.0s): Wiper horizontal sweep from default locked-static 1-bit Bayer (`resolve=0`) -> full color.
 *  3. Segment 3 (5.0–7.5s): Wiper diagonal sweep from dark-noir B&W manga HalftoneDots -> full color.
 */

const IMG_PATH = "footage/eva_red.png";
const SEG_LEN = 150; // 2.5s per segment at 60fps -> 7.5s total
export const DITHER_WIPER_PROOF_DURATION = SEG_LEN * 3;

const FullColorLayer: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "#060606" }}>
    <Img
      src={staticFile(IMG_PATH)}
      style={{ width: "100%", height: "100%", objectFit: "cover" }}
    />
  </AbsoluteFill>
);

const Hud: React.FC<{ title: string; desc: string; right: string }> = ({ title, desc, right }) => (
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
      textShadow: "0 2px 12px rgba(0,0,0,0.95)",
      pointerEvents: "none",
    }}
  >
    <span>
      <strong style={{ color: "#00E676" }}>{title}</strong>
      {"  //  "}
      {desc}
    </span>
    <span style={{ opacity: 0.82 }}>{right}</span>
  </div>
);

const Seg1Resolve: React.FC = () => {
  const local = useCurrentFrame();

  return (
    <AbsoluteFill style={{ backgroundColor: "#060606" }}>
      <DitherImage
        src={IMG_PATH}
        mode="bayer"
        fit="cover"
        ditherType="4x4"
        size={2.5}
        resolve={1}
        resolveSteps={4}
        resolveFrames={42}
        resolveDelay={12}
        colorBack="#060606"
        colorFront="#F0F0EA"
      />
      <Hud
        title="PIECE #4B · 1/3 · STEPPED DITHER RESOLVE"
        desc="resolve=1 · resolveSteps=4 · snaps to locked 2.5px ink"
        right={`f=${local}/${SEG_LEN}`}
      />
    </AbsoluteFill>
  );
};

const Seg2HorizontalWipe: React.FC = () => {
  const local = useCurrentFrame();
  const progress = interpolate(local, [15, 130], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.cubic),
  });

  return (
    <AbsoluteFill style={{ backgroundColor: "#060606" }}>
      <Wiper
        axis="horizontal"
        progress={progress}
        before={
          <DitherImage
            src={IMG_PATH}
            mode="bayer"
            fit="cover"
            ditherType="4x4"
            size={2.5}
            colorBack="#060606"
            colorFront="#F0F0EA"
          />
        }
        after={<FullColorLayer />}
        beforeLabel="1-BIT BAYER INK"
        afterLabel="FULL COLOR ORIGINAL"
      />
      <Hud
        title="PIECE #4B+C · 2/3 · HORIZONTAL WIPER"
        desc="Default locked static Bayer (resolve=0) → full color"
        right={`wipe=${Math.round(progress * 100)}% · f=${local}/${SEG_LEN}`}
      />
    </AbsoluteFill>
  );
};

const Seg3DiagonalHalftoneWipe: React.FC = () => {
  const local = useCurrentFrame();
  const progress = interpolate(local, [15, 130], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.cubic),
  });

  return (
    <AbsoluteFill style={{ backgroundColor: "#060606" }}>
      <Wiper
        axis="diagonal"
        diagonalSkewPct={16}
        progress={progress}
        before={
          <DitherImage
            src={IMG_PATH}
            mode="halftone"
            fit="cover"
            halftoneType="classic"
            halftoneGrid="hex"
            halftoneSize={0.14}
            radius={1.2}
            contrast={0.62}
            grainOverlay={0.18}
            colorBack="#060606"
            colorFront="#F0F0EA"
          />
        }
        after={<FullColorLayer />}
        beforeLabel="B&W MANGA HALFTONE"
        afterLabel="FULL COLOR ORIGINAL"
      />
      <Hud
        title="PIECE #4B+C · 3/3 · DIAGONAL WIPER + HALFTONE"
        desc="Light-paper manga halftone (inverted=false default) → full color"
        right={`wipe=${Math.round(progress * 100)}% · f=${local}/${SEG_LEN}`}
      />
    </AbsoluteFill>
  );
};

export const DitherWiperProof: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: "#060606" }}>
      <Sequence from={0} durationInFrames={SEG_LEN}>
        <Seg1Resolve />
      </Sequence>
      <Sequence from={SEG_LEN} durationInFrames={SEG_LEN}>
        <Seg2HorizontalWipe />
      </Sequence>
      <Sequence from={SEG_LEN * 2} durationInFrames={SEG_LEN}>
        <Seg3DiagonalHalftoneWipe />
      </Sequence>
    </AbsoluteFill>
  );
};
