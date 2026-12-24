import React from "react";
import { AbsoluteFill, Easing, Sequence, interpolate, useCurrentFrame } from "remotion";
import { Camera } from "../primitives/Camera";
import { ImpactFlash } from "../primitives/ImpactFlash";
import { MorphShape } from "../primitives/MorphShape";
import { Sfx } from "../primitives/Sfx";
import { Wiper } from "../primitives/Wiper";
import { rectPath } from "../lib/shapes";

/**
 * Piece #6 Visual + Audio Proof — Sfx.tsx (`@remotion/sfx`) paired with Pieces #2–#5.
 *  1. Beat 1 (0–90f):   Camera whip-pan + `whip`
 *  2. Beat 2 (90–180f): ImpactFlash `slice` + `shutterModern` + `dramaticBoomer`
 *  3. Beat 3 (180–270f): 4-step geometric cadence + 4x pitched `uiSwitch`
 *  4. Beat 4 (270–360f): Wiper diagonal sweep + `whoosh` + `shutterOld`
 *  5. Beat 5 (360–450f): MorphShape 1->4 split + `mouseClick` + `ding`
 */

const BEAT_LEN = 90; // 1.5s per beat at 60fps -> 7.5s total
export const SFX_PROOF_DURATION = BEAT_LEN * 5;

const GridBg: React.FC = () => (
  <AbsoluteFill
    style={{
      backgroundColor: "#060606",
      backgroundImage:
        "linear-gradient(to right, rgba(244,244,240,0.05) 1px, transparent 1px), linear-gradient(to bottom, rgba(244,244,240,0.05) 1px, transparent 1px)",
      backgroundSize: "64px 64px",
    }}
  />
);

const Hud: React.FC<{ title: string; sfxLabel: string; local: number }> = ({
  title,
  sfxLabel,
  local,
}) => (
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
      {sfxLabel}
    </span>
    <span style={{ opacity: 0.78 }}>{`f=${local}/${BEAT_LEN}`}</span>
  </div>
);

const Beat1Whip: React.FC = () => {
  const local = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Sfx atFrame={18} name="whoosh" volume={0.45} playbackRate={1.25} />
      <Camera
        keyframes={[
          { frame: 0, x: -380, y: 0, zoom: 1.0, ease: "smooth" },
          { frame: 20, x: -380, y: 0, zoom: 1.05, ease: "smooth" },
          { frame: 44, x: 380, y: 0, zoom: 1.15, ease: "whip" },
          { frame: 89, x: 380, y: 0, zoom: 1.15, ease: "smooth" },
        ]}
        motionBlur={0.9}
        backgroundColor="#060606"
      >
        <GridBg />
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
          <div style={{ display: "flex", gap: 520, alignItems: "center" }}>
            <div
              style={{
                padding: "36px 56px",
                border: "2px solid rgba(244,244,240,0.35)",
                color: "#F4F4F0",
                fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
                fontSize: 44,
                letterSpacing: "0.14em",
              }}
            >
              NODE_A
            </div>
            <div
              style={{
                padding: "36px 56px",
                backgroundColor: "#F4F4F0",
                color: "#060606",
                fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
                fontSize: 44,
                fontWeight: 700,
                letterSpacing: "0.14em",
              }}
            >
              NODE_B
            </div>
          </div>
        </AbsoluteFill>
      </Camera>
      <Hud title="PIECE #6 · 1/5 · CAMERA WHIP" sfxLabel="SFX: whoosh (1.25x) @ f=18" local={local} />
    </AbsoluteFill>
  );
};

const Beat2Impact: React.FC = () => {
  const local = useCurrentFrame();
  const isAfter = local >= 32;
  return (
    <AbsoluteFill>
      <Sfx atFrame={32} name="shutterModern" volume={0.6} />
      <ImpactFlash atFrame={32} mode="slice" slicePx={56} durationInFrames={6}>
        <GridBg />
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
          <div
            style={{
              padding: "44px 72px",
              backgroundColor: isAfter ? "#F4F4F0" : "#111111",
              color: isAfter ? "#060606" : "#F4F4F0",
              border: "2px solid #F4F4F0",
              fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
              fontSize: 54,
              fontWeight: 700,
              letterSpacing: "0.14em",
            }}
          >
            {isAfter ? "LOCKED" : "UNVERIFIED"}
          </div>
        </AbsoluteFill>
      </ImpactFlash>
      <Hud
        title="PIECE #6 · 2/5 · IMPACT SLICE"
        sfxLabel="SFX: shutterModern @ f=32"
        local={local}
      />
    </AbsoluteFill>
  );
};

const Beat3SteppedClicks: React.FC = () => {
  const local = useCurrentFrame();
  // 4-step resolve starting at frame 10 over 40 frames -> step boundaries at 10, 20, 30, 40
  return (
    <AbsoluteFill style={{ backgroundColor: "#060606" }}>
      <Sfx atFrame={10} name="uiSwitch" volume={0.6} playbackRate={0.92} />
      <Sfx atFrame={20} name="uiSwitch" volume={0.62} playbackRate={1.0} />
      <Sfx atFrame={30} name="uiSwitch" volume={0.65} playbackRate={1.08} />
      <Sfx atFrame={40} name="uiSwitch" volume={0.72} playbackRate={1.16} />
      <AbsoluteFill
        style={{
          justifyContent: "center",
          alignItems: "center",
          flexDirection: "row",
          gap: 36,
        }}
      >
        {[10, 20, 30, 40].map((t, idx) => (
          <div
            key={t}
            style={{
              width: 180,
              height: 180,
              borderRadius: 16,
              border: "2px solid #F0F0EA",
              backgroundColor: local >= t ? "#F0F0EA" : "transparent",
              color: local >= t ? "#060606" : "#666",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontFamily: "monospace",
              fontSize: 42,
              fontWeight: 700,
            }}
          >
            0{idx + 1}
          </div>
        ))}
      </AbsoluteFill>
      <Hud
        title="PIECE #6 · 3/5 · STEPPED RESOLVE"
        sfxLabel="SFX: 4× pitched uiSwitch (0.92 → 1.16)"
        local={local}
      />
    </AbsoluteFill>
  );
};

const Beat4WiperWhoosh: React.FC = () => {
  const local = useCurrentFrame();
  const progress = interpolate(local, [16, 72], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.cubic),
  });
  return (
    <AbsoluteFill style={{ backgroundColor: "#060606" }}>
      <Sfx atFrame={16} name="whoosh" volume={0.7} />
      <Sfx atFrame={70} name="shutterOld" volume={0.55} />
      <Wiper
        axis="diagonal"
        progress={progress}
        before={
          <AbsoluteFill
            style={{
              backgroundColor: "#0B0B0D",
              justifyContent: "center",
              alignItems: "center",
              fontFamily: "monospace",
              fontSize: 72,
              color: "#F0F0EA",
              letterSpacing: "0.18em",
            }}
          >
            PLATE A
          </AbsoluteFill>
        }
        after={
          <AbsoluteFill
            style={{
              backgroundColor: "#EFECE4",
              justifyContent: "center",
              alignItems: "center",
              fontFamily: "monospace",
              fontSize: 72,
              color: "#0B0B0D",
              letterSpacing: "0.18em",
            }}
          >
            PLATE B
          </AbsoluteFill>
        }
        beforeLabel="PLATE A"
        afterLabel="PLATE B"
      />
      <Hud
        title="PIECE #6 · 4/5 · DIAGONAL WIPER"
        sfxLabel="SFX: whoosh @ f=16 + shutterOld @ f=70"
        local={local}
      />
    </AbsoluteFill>
  );
};

const MONOLITH = rectPath(500, 500, 360, 360, 26);
const SHARDS = [
  rectPath(320, 320, 170, 170, 20),
  rectPath(680, 320, 170, 170, 20),
  rectPath(320, 680, 170, 170, 20),
  rectPath(680, 680, 170, 170, 20),
];

const Beat5MorphClicks: React.FC = () => {
  const local = useCurrentFrame();
  const t = interpolate(local, [18, 66], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.cubic),
  });
  return (
    <AbsoluteFill>
      <Sfx atFrame={18} name="mouseClick" volume={0.5} />
      <Sfx atFrame={66} name="uiSwitch" volume={0.45} playbackRate={0.85} />
      <GridBg />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
        <div style={{ width: 660, height: 660 }}>
          <MorphShape from={MONOLITH} to={SHARDS} progress={t} fill="#F4F4F0" stroke="#00E676" strokeWidth={4} />
        </div>
      </AbsoluteFill>
      <Hud
        title="PIECE #6 · 5/5 · MORPH SPLIT"
        sfxLabel="SFX: mouseClick @ f=18 + uiSwitch (0.85x) @ f=66"
        local={local}
      />
    </AbsoluteFill>
  );
};

export const SfxProof: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "#060606" }}>
    <Sequence from={0} durationInFrames={BEAT_LEN}>
      <Beat1Whip />
    </Sequence>
    <Sequence from={BEAT_LEN} durationInFrames={BEAT_LEN}>
      <Beat2Impact />
    </Sequence>
    <Sequence from={BEAT_LEN * 2} durationInFrames={BEAT_LEN}>
      <Beat3SteppedClicks />
    </Sequence>
    <Sequence from={BEAT_LEN * 3} durationInFrames={BEAT_LEN}>
      <Beat4WiperWhoosh />
    </Sequence>
    <Sequence from={BEAT_LEN * 4} durationInFrames={BEAT_LEN}>
      <Beat5MorphClicks />
    </Sequence>
  </AbsoluteFill>
);
