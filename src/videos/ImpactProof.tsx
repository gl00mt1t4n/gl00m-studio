import React from "react";
import { AbsoluteFill, Sequence, interpolate, useCurrentFrame } from "remotion";
import { Camera } from "../primitives/Camera";
import { ImpactFlash, ImpactMode } from "../primitives/ImpactFlash";

/**
 * Piece #3 Visual Proof — ImpactFlash.tsx isolated verification of all 9 modes.
 * Every segment runs the exact same motivated transition (State A -> IMPACT + Camera punch/hitStop -> State B)
 * so every mode can be judged apples-to-apples with zero clutter.
 */

const SEG_LEN = 70; // 1.17s per mode at 60fps
const IMPACT_AT = 30; // exact frame within each segment where impact fires

// Two crisp 1-bit high-contrast SVG data-URI plates so `morph` is verified deterministically with zero external files.
const MORPH_PLATE_1 =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1080">
      <rect width="1920" height="1080" fill="#000"/>
      <polygon points="0,420 1920,300 1920,780 0,660" fill="#FFF"/>
      <line x1="0" y1="540" x2="1920" y2="540" stroke="#000" stroke-width="26"/>
      <rect x="640" y="450" width="640" height="180" fill="#000"/>
      <text x="960" y="565" text-anchor="middle" fill="#FFF" font-family="monospace" font-size="72" font-weight="700" letter-spacing="14">MORPH_01</text>
    </svg>`,
  );

const MORPH_PLATE_2 =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1080">
      <rect width="1920" height="1080" fill="#FFF"/>
      <polygon points="0,340 1920,460 1920,620 0,740" fill="#000"/>
      <rect x="640" y="450" width="640" height="180" fill="#FFF"/>
      <text x="960" y="565" text-anchor="middle" fill="#000" font-family="monospace" font-size="72" font-weight="700" letter-spacing="14">MORPH_02</text>
    </svg>`,
  );

interface ProofCase {
  mode: ImpactMode;
  label: string;
  desc: string;
  duration: number;
  extra?: Partial<React.ComponentProps<typeof ImpactFlash>>;
}

const CASES: ProofCase[] = [
  { mode: "invert", label: "1/9 · INVERT", desc: "4f B&W negative silhouette snap", duration: 4 },
  { mode: "blackout", label: "2/9 · BLACKOUT", desc: "5f dead-black pre-drop void", duration: 5 },
  { mode: "whiteout", label: "3/9 · WHITEOUT", desc: "6f hard camera-flash overexposure burn-down", duration: 6 },
  { mode: "impactCut", label: "4/9 · IMPACT CUT", desc: "3f blackout → 2f invert → 1f land", duration: 6 },
  { mode: "stutter", label: "5/9 · STUTTER", desc: "2f invert → 2f clear → 2f invert double-tap", duration: 6 },
  { mode: "slice", label: "6/9 · SLICE", desc: "5f center razor cleave (44%/56% seams)", duration: 5, extra: { slicePx: 56, sliceSeams: [44, 56] } },
  { mode: "echoSplit", label: "7/9 · ECHO SPLIT", desc: "5f monochrome ink ghost shockwave", duration: 5, extra: { echoPx: 36, chromatic: false } },
  { mode: "shutter", label: "8/9 · SHUTTER", desc: "6f cinema-gate slam shut → hidden cut → open", duration: 6, extra: { shutterAxis: "vertical" } },
  {
    mode: "morph",
    label: "9/9 · MORPH",
    desc: "1f invert lead-in + 2x2f plate sequence",
    duration: 5,
    extra: { frames: [MORPH_PLATE_1, MORPH_PLATE_2], holdFramesPerPlate: 2, leadIn: "invert" },
  },
];

export const IMPACT_PROOF_DURATION = CASES.length * SEG_LEN;

const ModeSegment: React.FC<{ item: ProofCase }> = ({ item }) => {
  const local = useCurrentFrame();
  // For `shutter`, swap State A -> State B right when the gate is fully closed (IMPACT_AT + 2);
  // for all other modes, swap right on IMPACT_AT.
  const swapAt = item.mode === "shutter" ? IMPACT_AT + 2 : IMPACT_AT;
  const isStateB = local >= swapAt;
  const isImpactActive = local >= IMPACT_AT && local < IMPACT_AT + item.duration;

  // Countdown bar leading into the exact impact frame
  const charge = interpolate(local, [0, IMPACT_AT], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Subtle camera zoom punch on landing
  const punch =
    local >= IMPACT_AT + item.duration && local < IMPACT_AT + item.duration + 12
      ? Math.pow(0.5, (local - (IMPACT_AT + item.duration)) / 3.5)
      : 0;

  return (
    <AbsoluteFill style={{ backgroundColor: "#0A0A0A", fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace" }}>
      <ImpactFlash
        atFrame={IMPACT_AT}
        mode={item.mode}
        durationInFrames={item.duration}
        {...item.extra}
      >
        <Camera
          keyframes={[
            { frame: 0, x: 0, y: 0, zoom: 1.0, ease: "smooth" },
            { frame: IMPACT_AT, x: 0, y: 0, zoom: 1.06, ease: "smooth" },
            { frame: IMPACT_AT + 12, x: 0, y: 0, zoom: 1.0, ease: "heavy" },
          ]}
          hitStops={[{ atFrame: IMPACT_AT, durationInFrames: item.duration }]}
          punch={punch}
          punchZoom={0.05}
          backgroundColor="#0A0A0A"
        >
          {/* Subtle world grid */}
          <AbsoluteFill
            style={{
              backgroundImage:
                "linear-gradient(to right, rgba(255,255,255,0.05) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.05) 1px, transparent 1px)",
              backgroundSize: "80px 80px",
              backgroundPosition: "center center",
            }}
          />

          {/* Center subject: State A (tangled raw block) -> State B (resolved clean lock) */}
          <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
            {!isStateB ? (
              <div
                style={{
                  border: "2px solid rgba(244,244,240,0.45)",
                  padding: "44px 72px",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: 18,
                  backgroundColor: "rgba(255,255,255,0.02)",
                }}
              >
                <div style={{ color: "rgba(244,244,240,0.55)", fontSize: 18, letterSpacing: "0.2em" }}>
                  BEFORE IMPACT // STATE A
                </div>
                <div style={{ color: "#F4F4F0", fontSize: 84, fontWeight: 700, letterSpacing: "0.06em" }}>
                  0x4012A0
                </div>
                {/* Charge bar filling toward impact frame */}
                <div style={{ width: 420, height: 4, backgroundColor: "rgba(255,255,255,0.14)" }}>
                  <div style={{ width: `${(charge * 100).toFixed(1)}%`, height: "100%", backgroundColor: "#F4F4F0" }} />
                </div>
              </div>
            ) : (
              <div
                style={{
                  border: "3px solid #F4F4F0",
                  padding: "44px 72px",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: 18,
                  backgroundColor: "#F4F4F0",
                }}
              >
                <div style={{ color: "rgba(10,10,10,0.65)", fontSize: 18, letterSpacing: "0.2em", fontWeight: 700 }}>
                  AFTER IMPACT // STATE B
                </div>
                <div style={{ color: "#0A0A0A", fontSize: 84, fontWeight: 800, letterSpacing: "0.04em" }}>
                  RESOLVED
                </div>
                <div style={{ width: 420, height: 4, backgroundColor: "#0A0A0A" }} />
              </div>
            )}
          </AbsoluteFill>
        </Camera>
      </ImpactFlash>

      {/* Fixed screen-space telemetry bar (outside ImpactFlash so you can read exact timing) */}
      <AbsoluteFill style={{ pointerEvents: "none" }}>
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
            <strong style={{ color: isImpactActive ? "#FF3B30" : "#00E676" }}>
              PIECE #3 · {item.label}
            </strong>
            {"  //  "}
            {item.desc}
          </span>
          <span style={{ color: isImpactActive ? "#FF3B30" : "rgba(244,244,240,0.75)", fontWeight: isImpactActive ? 700 : 400 }}>
            {isImpactActive
              ? `[IMPACT ACTIVE f=${local}/${IMPACT_AT}+${item.duration}]`
              : `f=${String(local).padStart(2, "0")}/${SEG_LEN} · fire@f${IMPACT_AT}`}
          </span>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export const ImpactProof: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: "#0A0A0A" }}>
      {CASES.map((item, idx) => (
        <Sequence key={item.mode} from={idx * SEG_LEN} durationInFrames={SEG_LEN}>
          <ModeSegment item={item} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
