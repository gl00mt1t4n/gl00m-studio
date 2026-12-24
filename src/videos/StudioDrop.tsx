import React from "react";
import {
  AbsoluteFill,
  Audio,
  Easing,
  Sequence,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import beatsRaw from "../../public/audio/studio_drop.beats.json";
import {
  type BeatMap,
  barToFrame,
  beatDecay,
  beatIntegral,
  beatToFrame,
  dropToFrame,
} from "../lib/beats";
import {
  circlePath,
  plusPath,
  polygonPath,
  rectPath,
  starPath,
} from "../lib/shapes";
import { STUDIO_NOIR, useStudioNoirFonts } from "../lib/themes/studio_noir";
import { Camera } from "../primitives/Camera";
import { DitherBg } from "../primitives/DitherBg";
import { DitherImage } from "../primitives/DitherImage";
import { ImpactFlash } from "../primitives/ImpactFlash";
import { MorphShape } from "../primitives/MorphShape";
import { Sfx } from "../primitives/Sfx";
import { Wiper } from "../primitives/Wiper";

const BEATS = beatsRaw as BeatMap;
export const STUDIO_DROP_FPS = 60;
export const STUDIO_DROP_DURATION = Math.round(BEATS.duration * STUDIO_DROP_FPS); // 960 frames (16.0s)

const C = STUDIO_NOIR.colors;
const F = STUDIO_NOIR.fonts;

const PRIMITIVES = [
  { num: "01", name: "BEATS", detail: "librosa · pulseIntegral · 126.05 BPM" },
  { num: "02", name: "CAMERA", detail: "2.5D rig · whip · 3f anime hitStop" },
  { num: "03", name: "IMPACT", detail: "9 modes · slice · shutter · impactCut" },
  { num: "04", name: "DITHER", detail: "1-bit Bayer WebGL · diagonal Wiper" },
  { num: "05", name: "MORPH", detail: "flubber SVG · 1→4 geometric split" },
  { num: "06", name: "SFX", detail: "frame-locked dry foley · -12dB glue" },
] as const;

const VERBS = [
  { step: "01/04", word: "WRITE IT", sub: "TSX + DETERMINISTIC TIMELINE" },
  { step: "02/04", word: "CUT IT", sub: "LIBROSA BEAT & DROP LOCK" },
  { step: "03/04", word: "PASTE IT", sub: "6 COMPOSABLE PRIMITIVES" },
  { step: "04/04", word: "SAVE IT", sub: "60FPS RENDER · ZERO AFTER EFFECTS" },
] as const;

const fmtTime = (frame: number, fps: number): string => {
  const sec = frame / fps;
  const whole = Math.floor(sec);
  const cs = Math.floor((sec - whole) * 100);
  return `00:${String(whole).padStart(2, "0")}.${String(cs).padStart(2, "0")}`;
};

/** Persistent Studio Noir 3-row HUD frame (top telemetry + bottom beat-tick ruler + corner reticles). */
const NoirChrome: React.FC<{
  frame: number;
  fps: number;
  duration: number;
  beat: number;
  sceneTag: string;
}> = ({ frame, fps, duration, beat, sceneTag }) => {
  const progress = Math.min(1, Math.max(0, frame / duration));

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {/* Corner registration reticles */}
      {(
        [
          { top: 10, left: 10, borderWidth: "1px 0 0 1px" },
          { top: 10, right: 10, borderWidth: "1px 1px 0 0" },
          { bottom: 10, left: 10, borderWidth: "0 0 1px 1px" },
          { bottom: 10, right: 10, borderWidth: "0 1px 1px 0" },
        ] as const
      ).map((pos, idx) => (
        <div
          key={idx}
          style={{
            position: "absolute",
            width: 12,
            height: 12,
            borderStyle: "solid",
            borderColor: C.rustNotch,
            ...pos,
          }}
        />
      ))}

      {/* Rationed bottom-center burnt-orange radial glow */}
      <div
        style={{
          position: "absolute",
          left: "50%",
          bottom: "-12%",
          transform: "translateX(-50%)",
          width: "56%",
          height: "42%",
          background: STUDIO_NOIR.gradients.stageGlow,
          opacity: 0.72 + beat * 0.28,
        }}
      />

      {/* Top HUD Bar */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: 54,
          padding: "0 44px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          background: "rgba(17, 17, 17, 0.78)",
          borderBottom: `1px solid ${C.ruleHeader}`,
          fontFamily: F.mono,
          fontSize: 13,
          letterSpacing: "0.08em",
          color: C.inkBody,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
          <span style={{ color: C.inkPrimary, fontWeight: 700 }}>CAM 01</span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 8, color: C.inkBright }}>
            <span
              style={{
                width: 7,
                height: 7,
                background: beat > 0.45 ? C.inkPrimary : C.accent,
                display: "inline-block",
              }}
            />
            REC
          </span>
          <span style={{ color: C.inkMuted }}>{sceneTag}</span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 14, color: C.inkMuted }}>
          <span>GL00M STUDIO</span>
          <span style={{ width: 28, height: 2, background: C.rustNotch, display: "inline-block" }} />
          <span>ZERO AFTER EFFECTS</span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <span>
            <span style={{ color: C.accentLink, fontWeight: 700 }}>60</span> FPS
          </span>
          <span style={{ color: C.ruleDivider }}>|</span>
          <span>126 BPM</span>
          <span style={{ color: C.ruleDivider }}>|</span>
          <span style={{ color: C.inkPrimary }}>gl00m.dev</span>
        </div>
      </div>

      {/* Bottom Beat-Tick Timeline Bar */}
      <div
        style={{
          position: "absolute",
          bottom: 0,
          left: 0,
          right: 0,
          height: 62,
          padding: "0 44px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 32,
          background: "rgba(17, 17, 17, 0.84)",
          borderTop: `1px solid ${C.ruleHeader}`,
          fontFamily: F.mono,
          fontSize: 12,
          letterSpacing: "0.07em",
          color: C.inkMuted,
        }}
      >
        <div style={{ whiteSpace: "nowrap" }}>
          <span style={{ color: C.inkTime, marginRight: 10 }}>AUDIO</span>
          <span style={{ color: C.inkBright }}>DAFT PUNK — TECHNOLOGIC</span>
        </div>

        {/* Live 33-beat tick ruler */}
        <div style={{ position: "relative", flex: 1, height: 26, display: "flex", alignItems: "center" }}>
          <div style={{ position: "absolute", left: 0, right: 0, height: 1, background: C.ruleDivider }} />
          {BEATS.beats.map((t, i) => {
            const pct = (t / BEATS.duration) * 100;
            const isBar = i % 4 === 0;
            const passed = frame >= Math.round(t * fps);
            return (
              <div
                key={i}
                style={{
                  position: "absolute",
                  left: `${pct}%`,
                  width: isBar ? 2 : 1,
                  height: isBar ? 16 : 9,
                  background: passed ? (isBar ? C.accent : C.inkBody) : C.ruleDivider,
                }}
              />
            );
          })}
          {/* Playhead */}
          <div
            style={{
              position: "absolute",
              left: `${progress * 100}%`,
              width: 3,
              height: 24,
              background: C.accentGlow,
              boxShadow: `0 0 12px ${C.accentGlow}`,
            }}
          />
        </div>

        <div style={{ whiteSpace: "nowrap", display: "flex", gap: 16 }}>
          <span style={{ color: C.inkPrimary }}>{fmtTime(frame, fps)}</span>
          <span style={{ color: C.inkTime }}>
            F{String(frame).padStart(3, "0")}/{duration}
          </span>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/** Scene 1 (Bars 0–1): Rapid Technologic verb cuts → Hero gl00m studio title card. */
const SceneHook: React.FC<{ globalFrame: number; fps: number }> = ({ globalFrame, fps }) => {
  const bar1 = barToFrame(BEATS, 1, fps); // ~116
  const beat = beatDecay(BEATS, globalFrame, fps, 5);
  const energy = beatIntegral(BEATS, globalFrame, fps, 6);

  const verbIdx = Math.min(
    VERBS.length - 1,
    Math.max(0, Math.floor((globalFrame / Math.max(1, bar1)) * VERBS.length)),
  );
  const activeVerb = VERBS[verbIdx];
  const isTitleCard = globalFrame >= bar1;

  const titleEnter = interpolate(globalFrame, [bar1, bar1 + 14], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });

  return (
    <AbsoluteFill style={{ backgroundColor: C.bgScreen }}>
      <DitherBg
        preset="bayerWarp"
        seed="studio-drop-hook"
        colorBack={C.bgScreen}
        colorFront={C.ditherFront}
        pulseIntegral={energy}
        pulseMode="surge"
        surgeMs={2200}
        vignette={0.62}
      />

      <Camera
        keyframes={[
          { frame: 0, zoom: 1.08, x: 0, y: 0 },
          { frame: bar1 - 4, zoom: 1.0, ease: "whip" },
          { frame: bar1, zoom: 1.06, ease: "heavy" },
          { frame: 228, zoom: 1.01, ease: "smooth" },
        ]}
        punch={beat}
        punchZoom={0.025}
        drift={0.18}
      >
        <AbsoluteFill
          style={{
            padding: "96px 80px 104px",
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
          }}
        >
          {!isTitleCard ? (
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
              <div
                style={{
                  fontFamily: F.mono,
                  fontSize: 16,
                  letterSpacing: "0.18em",
                  color: C.accent,
                  fontWeight: 700,
                }}
              >
                {activeVerb.step} · AGENT DIRECTIVE
              </div>
              <div
                style={{
                  fontFamily: F.sans,
                  fontSize: 168,
                  fontWeight: 700,
                  lineHeight: 0.92,
                  letterSpacing: "-0.055em",
                  color: C.inkPrimary,
                  transform: `scale(${1 + beat * 0.04})`,
                }}
              >
                {activeVerb.word}
              </div>
              <div
                style={{
                  fontFamily: F.mono,
                  fontSize: 18,
                  letterSpacing: "0.16em",
                  color: C.inkBody,
                }}
              >
                {activeVerb.sub}
              </div>
            </div>
          ) : (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1.2fr 0.8fr",
                gap: 56,
                alignItems: "center",
                opacity: titleEnter,
                transform: `translateY(${(1 - titleEnter) * 18}px)`,
              }}
            >
              <div>
                <div
                  style={{
                    fontFamily: F.mono,
                    fontSize: 13,
                    letterSpacing: "0.12em",
                    color: C.inkTime,
                    marginBottom: 20,
                  }}
                >
                  DETERMINISTIC ENGINE <span style={{ color: C.ruleDivider }}>·</span> 1920×1080 @ 60FPS
                </div>
                <div style={{ display: "flex", alignItems: "baseline", gap: 20, marginBottom: 20 }}>
                  <span
                    style={{
                      fontFamily: F.sans,
                      fontSize: 124,
                      fontWeight: 700,
                      lineHeight: 0.92,
                      letterSpacing: "-0.055em",
                      color: C.inkPrimary,
                    }}
                  >
                    gl00m
                  </span>
                  <span
                    style={{
                      fontFamily: F.sans,
                      fontSize: 56,
                      fontWeight: 300,
                      lineHeight: 1,
                      letterSpacing: "-0.03em",
                      color: C.accentWordmark,
                    }}
                  >
                    studio
                  </span>
                </div>
                <div
                  style={{
                    fontFamily: F.sans,
                    fontSize: 36,
                    fontWeight: 300,
                    lineHeight: 1.24,
                    letterSpacing: "-0.02em",
                    color: C.inkPrimary,
                    maxWidth: "24ch",
                    marginBottom: 18,
                  }}
                >
                  Motion graphics directed by a{" "}
                  <span style={{ color: C.accent }}>coding agent.</span>
                </div>
                <div
                  style={{
                    fontFamily: F.sans,
                    fontSize: 18,
                    fontWeight: 400,
                    lineHeight: 1.5,
                    color: C.inkBody,
                    maxWidth: "46ch",
                  }}
                >
                  Six deterministic primitives, one CLI, zero After Effects.
                </div>
              </div>

              {/* Right: Hairline 6-Primitive Index Panel */}
              <div
                style={{
                  background: "rgba(17, 17, 17, 0.88)",
                  border: `1px solid ${C.ruleFrame}`,
                  padding: "22px 24px",
                  fontFamily: F.mono,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: 12,
                    letterSpacing: "0.1em",
                    color: C.inkMuted,
                    paddingBottom: 12,
                    marginBottom: 14,
                    borderBottom: `1px solid ${C.ruleHeader}`,
                  }}
                >
                  <span>PRIMITIVE STACK</span>
                  <span style={{ color: C.accent }}>6 LOCKED</span>
                </div>
                <div style={{ display: "grid", gap: 10 }}>
                  {PRIMITIVES.map((p) => (
                    <div
                      key={p.num}
                      style={{
                        display: "grid",
                        gridTemplateColumns: "34px 96px 1fr",
                        alignItems: "baseline",
                        fontSize: 13,
                        paddingBottom: 8,
                        borderBottom: `1px solid rgba(255,255,255,0.05)`,
                      }}
                    >
                      <span style={{ color: C.accent, fontWeight: 700 }}>{p.num}</span>
                      <span style={{ color: C.inkPrimary, fontWeight: 700 }}>{p.name}</span>
                      <span style={{ color: C.inkMuted, fontSize: 12 }}>{p.detail}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </AbsoluteFill>
      </Camera>
    </AbsoluteFill>
  );
};

/** Scene 2 (Bars 2–3): Beat Sync + 2.5D Camera Rig + 3f Anime Hit-Stop on Drop 1. */
const SceneCameraBeats: React.FC<{ globalFrame: number; localFrame: number; fps: number }> = ({
  globalFrame,
  localFrame,
  fps,
}) => {
  const drop1Local = Math.max(8, dropToFrame(BEATS, 1, fps) - barToFrame(BEATS, 2, fps)); // ~14
  const beat = beatDecay(BEATS, globalFrame, fps, 5);
  const energy = beatIntegral(BEATS, globalFrame, fps, 6);
  const inHitStop = localFrame >= drop1Local && localFrame < drop1Local + 4;

  return (
    <AbsoluteFill style={{ backgroundColor: C.bgScreen }}>
      <DitherBg
        preset="dotGrid"
        seed="studio-drop-cam"
        colorBack={C.bgScreen}
        colorFront={C.ditherFront}
        pulse={beat}
        pulseMode="particles"
        particlePunch={2.6}
        vignette={0.55}
      />

      <Camera
        keyframes={[
          { frame: 0, x: -90, y: 20, zoom: 1.0, rotate: -1.2 },
          { frame: drop1Local, x: 40, y: -12, zoom: 1.14, rotate: 0.8, ease: "whip" },
          { frame: 130, x: -20, y: 8, zoom: 1.05, rotate: -0.4, ease: "snap" },
          { frame: 227, x: 0, y: 0, zoom: 1.02, rotate: 0, ease: "smooth" },
        ]}
        hitStops={[{ atFrame: drop1Local, durationInFrames: 4 }]}
        punch={beat}
        punchZoom={0.04}
        shake={inHitStop ? 0 : beat * 0.35}
        drift={0.25}
        motionBlur={0.35}
      >
        <AbsoluteFill
          style={{
            padding: "96px 80px 104px",
            display: "grid",
            gridTemplateColumns: "1.05fr 0.95fr",
            gap: 44,
            alignItems: "center",
          }}
        >
          {/* Left: Real deterministic code & telemetry panel */}
          <div
            style={{
              background: "rgba(17, 17, 17, 0.9)",
              border: `1px solid ${inHitStop ? C.accent : C.ruleFrame}`,
              padding: "28px 32px",
              fontFamily: F.mono,
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                fontSize: 12,
                letterSpacing: "0.1em",
                color: C.inkMuted,
                marginBottom: 18,
                paddingBottom: 12,
                borderBottom: `1px solid ${C.ruleHeader}`,
              }}
            >
              <span>01–02 · BEATS + 2.5D CAMERA</span>
              <span style={{ color: inHitStop ? C.accentGlow : C.inkBright }}>
                {inHitStop ? "HIT-STOP LOCK (4F)" : "DETERMINISTIC RIG"}
              </span>
            </div>

            <pre
              style={{
                margin: 0,
                fontSize: 17,
                lineHeight: 1.65,
                color: C.inkBright,
                whiteSpace: "pre-wrap",
              }}
            >
              <span style={{ color: C.inkMuted }}>{"const "}</span>
              {"pulse = "}
              <span style={{ color: C.accent }}>{"beatDecay"}</span>
              {"(beats, frame, 60);\n"}
              <span style={{ color: C.inkMuted }}>{"const "}</span>
              {"surge = "}
              <span style={{ color: C.accent }}>{"beatIntegral"}</span>
              {"(beats, frame, 60);\n\n"}
              {"<"}
              <span style={{ color: C.accent }}>{"Camera"}</span>
              {"\n  keyframes={[{ frame: "}
              {drop1Local}
              {', zoom: 1.14, ease: "whip" }]}\n  hitStops={[{ atFrame: '}
              {drop1Local}
              {", durationInFrames: 4 }]}\n  punch={pulse}\n  motionBlur={0.35}\n/>"}
            </pre>

            {/* Live pulse meter */}
            <div style={{ marginTop: 24, display: "grid", gap: 10 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: C.inkMuted }}>
                <span>BEAT DECAY</span>
                <span style={{ color: C.inkPrimary }}>{beat.toFixed(2)}</span>
              </div>
              <div style={{ height: 6, background: C.ruleHeader }}>
                <div style={{ width: `${Math.round(beat * 100)}%`, height: "100%", background: C.accent }} />
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: C.inkMuted }}>
                <span>FORWARD INTEGRAL</span>
                <span style={{ color: C.inkPrimary }}>{energy.toFixed(2)}</span>
              </div>
            </div>
          </div>

          {/* Right: Precision Camera Reticle & Live Beat Grid */}
          <div
            style={{
              height: 480,
              background: "rgba(17, 17, 17, 0.72)",
              border: `1px solid ${C.ruleFrame}`,
              position: "relative",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              overflow: "hidden",
            }}
          >
            {/* Crosshair lines */}
            <div style={{ position: "absolute", left: 0, right: 0, height: 1, background: C.ruleHeader }} />
            <div style={{ position: "absolute", top: 0, bottom: 0, width: 1, background: C.ruleHeader }} />

            {/* Concentric reactive rings */}
            {[310, 210, 110].map((size, i) => (
              <div
                key={size}
                style={{
                  position: "absolute",
                  width: size,
                  height: size,
                  borderRadius: "50%",
                  border: `1px solid ${i === 1 ? C.accentOrbit : C.ruleDivider}`,
                  transform: `scale(${1 + beat * (0.04 + i * 0.03)})`,
                }}
              />
            ))}

            <div style={{ position: "relative", textAlign: "center", fontFamily: F.mono }}>
              <div style={{ fontSize: 13, letterSpacing: "0.14em", color: C.accent, marginBottom: 8 }}>
                {inHitStop ? "● ANIME HIT-STOP" : "● BEAT LOCKED"}
              </div>
              <div style={{ fontFamily: F.sans, fontSize: 72, fontWeight: 700, letterSpacing: "-0.04em", color: C.inkPrimary }}>
                126.05
              </div>
              <div style={{ fontSize: 13, letterSpacing: "0.14em", color: C.inkMuted }}>BPM · ZERO DRIFT</div>
            </div>
          </div>
        </AbsoluteFill>
      </Camera>
    </AbsoluteFill>
  );
};

/** Scene 3 (Bars 4–5): Manga ImpactFlash (slice + impactCut) + Diagonal DitherImage Wiper. */
const SceneImpactDither: React.FC<{ globalFrame: number; localFrame: number; fps: number }> = ({
  globalFrame,
  localFrame,
  fps,
}) => {
  const sceneStart = barToFrame(BEATS, 4, fps); // 455
  const drop2Local = dropToFrame(BEATS, 2, fps) - sceneStart; // ~58
  const bar5Local = barToFrame(BEATS, 5, fps) - sceneStart; // ~115

  const wipeProgress = interpolate(localFrame, [16, 195], [0.06, 0.94], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.cubic),
  });

  return (
    <AbsoluteFill style={{ backgroundColor: C.bgScreen }}>
      <ImpactFlash atFrame={drop2Local} mode="slice" slicePx={54} durationInFrames={6}>
        <AbsoluteFill style={{ padding: "86px 72px 94px" }}>
          <div
            style={{
              width: "100%",
              height: "100%",
              position: "relative",
              border: `1px solid ${C.ruleFrame}`,
              overflow: "hidden",
            }}
          >
            <Wiper
              axis="diagonal"
              diagonalSkewPct={12}
              progress={wipeProgress}
              dividerColor={C.accentGlow}
              beforeLabel="04 · 1-BIT BAYER WEBGL (4×4)"
              afterLabel="03 · MANGA HALFTONE + SLICE IMPACT"
              before={
                <DitherImage
                  src="footage/eva_red.png"
                  mode="bayer"
                  ditherType="4x4"
                  size={3.5}
                  colorBack={C.bgScreen}
                  colorFront="#e8e8e2"
                />
              }
              after={
                <DitherImage
                  src="footage/eva_red.png"
                  mode="halftone"
                  inverted={true}
                  colorBack={C.bgScreen}
                  colorFront={C.inkPrimary}
                  contrast={0.62}
                />
              }
            />

            {/* Floating minimal label */}
            <div
              style={{
                position: "absolute",
                top: 20,
                left: 24,
                padding: "8px 14px",
                background: "rgba(5, 5, 5, 0.84)",
                border: `1px solid ${C.ruleFrame}`,
                fontFamily: F.mono,
                fontSize: 13,
                letterSpacing: "0.1em",
                color: C.inkPrimary,
              }}
            >
              <span style={{ color: C.accent, marginRight: 10 }}>03–04</span>
              IMPACT FLASH + 1-BIT DITHER WIPER
            </div>
          </div>
        </AbsoluteFill>
      </ImpactFlash>

      {/* Secondary manga impactCut right on Bar 5 */}
      <ImpactFlash atFrame={bar5Local} mode="impactCut" durationInFrames={6} />
    </AbsoluteFill>
  );
};

/** Scene 4 (Bars 6–7): Flubber 1→4 MorphShape + 6-Primitive Stack Beat-Lit Readout. */
const SceneMorphStack: React.FC<{ globalFrame: number; localFrame: number; fps: number }> = ({
  globalFrame,
  localFrame,
  fps,
}) => {
  const beat = beatDecay(BEATS, globalFrame, fps, 5);
  const energy = beatIntegral(BEATS, globalFrame, fps, 6);

  const morphProgress = interpolate(localFrame, [16, 110], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.cubic),
  });

  const fromHex = polygonPath(500, 500, 250, 6, -90);
  const toFour = [
    circlePath(295, 295, 130),
    polygonPath(705, 295, 145, 4, 0),
    plusPath(295, 705, 240, 74),
    starPath(705, 705, 145, 62, 4, -90),
  ];

  // Light up each primitive row sequentially on beats across Bars 6-7
  const activeIdx = Math.min(PRIMITIVES.length - 1, Math.floor(localFrame / 32));

  return (
    <AbsoluteFill style={{ backgroundColor: C.bgScreen }}>
      <DitherBg
        preset="bayerSwirl"
        seed="studio-drop-morph"
        colorBack={C.bgScreen}
        colorFront={C.ditherFront}
        pulseIntegral={energy}
        pulseMode="surge"
        surgeMs={2000}
        vignette={0.6}
      />

      <Camera
        keyframes={[
          { frame: 0, zoom: 1.05 },
          { frame: 28, zoom: 1.0, ease: "snap" },
          { frame: 226, zoom: 1.03, ease: "smooth" },
        ]}
        punch={beat}
        punchZoom={0.025}
      >
        <AbsoluteFill
          style={{
            padding: "96px 80px 104px",
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 56,
            alignItems: "center",
          }}
        >
          {/* Left: 6 Primitives lighting up one by one */}
          <div style={{ display: "grid", gap: 12, fontFamily: F.mono }}>
            <div style={{ fontSize: 13, letterSpacing: "0.14em", color: C.inkMuted, marginBottom: 6 }}>
              05–06 · FLUBBER MORPH + FULL STACK
            </div>
            {PRIMITIVES.map((p, idx) => {
              const lit = idx <= activeIdx;
              const current = idx === activeIdx;
              return (
                <div
                  key={p.num}
                  style={{
                    display: "grid",
                    gridTemplateColumns: "46px 128px 1fr",
                    alignItems: "center",
                    padding: "16px 20px",
                    background: current ? "rgba(214, 77, 43, 0.12)" : "rgba(17, 17, 17, 0.88)",
                    border: `1px solid ${current ? C.accent : C.ruleFrame}`,
                    opacity: lit ? 1 : 0.42,
                  }}
                >
                  <span style={{ color: current ? C.accentGlow : C.inkMuted, fontWeight: 700, fontSize: 15 }}>
                    {p.num}
                  </span>
                  <span style={{ color: C.inkPrimary, fontWeight: 700, fontSize: 17, letterSpacing: "0.06em" }}>
                    {p.name}
                  </span>
                  <span style={{ color: C.inkBody, fontSize: 13 }}>{p.detail}</span>
                </div>
              );
            })}
          </div>

          {/* Right: Flubber 1→4 Monolith Split */}
          <div
            style={{
              height: 560,
              background: "rgba(17, 17, 17, 0.72)",
              border: `1px solid ${C.ruleFrame}`,
              position: "relative",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <div
              style={{
                position: "absolute",
                top: 16,
                left: 20,
                fontFamily: F.mono,
                fontSize: 12,
                letterSpacing: "0.1em",
                color: C.inkMuted,
              }}
            >
              MORPH · 1 → 4 SPLIT ({Math.round(morphProgress * 100)}%)
            </div>
            <div style={{ width: 440, height: 440 }}>
              <MorphShape
                from={fromHex}
                to={toFour}
                progress={morphProgress}
                fill={C.inkPrimary}
                stroke={C.accent}
                strokeWidth={5}
              />
            </div>
          </div>
        </AbsoluteFill>
      </Camera>
    </AbsoluteFill>
  );
};

/** Scene 5 (Drop 4 → End): Stark gl00m studio / gl00m.dev end card. */
const SceneEndCard: React.FC<{ localFrame: number }> = ({ localFrame }) => {
  const scale = interpolate(localFrame, [0, 12], [1.06, 1.0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: C.bgScreen,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <div
        style={{
          textAlign: "center",
          transform: `scale(${scale})`,
        }}
      >
        <div style={{ display: "inline-flex", alignItems: "baseline", gap: 22, marginBottom: 18 }}>
          <span
            style={{
              fontFamily: F.sans,
              fontSize: 148,
              fontWeight: 700,
              lineHeight: 0.92,
              letterSpacing: "-0.055em",
              color: C.inkPrimary,
            }}
          >
            gl00m
          </span>
          <span
            style={{
              fontFamily: F.sans,
              fontSize: 66,
              fontWeight: 300,
              lineHeight: 1,
              letterSpacing: "-0.03em",
              color: C.accentWordmark,
            }}
          >
            studio
          </span>
        </div>
        <div
          style={{
            fontFamily: F.mono,
            fontSize: 20,
            letterSpacing: "0.22em",
            color: C.inkBody,
          }}
        >
          GL00M.DEV <span style={{ color: C.accent }}>·</span> CODE → CINEMA
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const StudioDrop: React.FC = () => {
  useStudioNoirFonts();
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  const fBar1 = barToFrame(BEATS, 1, fps); // ~116
  const fBar2 = barToFrame(BEATS, 2, fps); // ~228
  const fBar4 = barToFrame(BEATS, 4, fps); // ~455
  const fBar5 = barToFrame(BEATS, 5, fps); // ~570
  const fDrop2 = dropToFrame(BEATS, 2, fps); // ~513
  const fDrop3 = dropToFrame(BEATS, 3, fps); // ~681
  const fDrop4 = dropToFrame(BEATS, 4, fps); // ~908

  const beat = beatDecay(BEATS, frame, fps, 5);

  const sceneTag =
    frame < fBar2
      ? "01 · HOOK"
      : frame < fBar4
        ? "02 · CAMERA + BEATS"
        : frame < fDrop3
          ? "03 · IMPACT + DITHER"
          : frame < fDrop4
            ? "04 · MORPH + STACK"
            : "05 · END CARD";

  return (
    <AbsoluteFill style={{ backgroundColor: C.bgScreen }}>
      {/* Backing track: Daft Punk — Technologic (16.0s, 126.05 BPM) */}
      <Audio src={staticFile("audio/studio_drop.wav")} volume={0.86} />

      {/* Subtle dry micro-SFX locked to exact cuts & drops */}
      <Sfx atFrame={beatToFrame(BEATS, 1, fps)} name="mouseClick" volume={0.22} playbackRate={1.05} />
      <Sfx atFrame={beatToFrame(BEATS, 2, fps)} name="mouseClick" volume={0.22} playbackRate={0.95} />
      <Sfx atFrame={beatToFrame(BEATS, 3, fps)} name="uiSwitch" volume={0.24} playbackRate={1.08} />
      <Sfx atFrame={fBar1} name="shutterModern" volume={0.34} />
      <Sfx atFrame={fBar2} name="shutterModern" volume={0.34} playbackRate={0.92} />
      <Sfx atFrame={fDrop2} name="whoosh" volume={0.32} playbackRate={1.15} />
      <Sfx atFrame={fBar5} name="shutterOld" volume={0.34} />
      <Sfx atFrame={fDrop3} name="uiSwitch" volume={0.3} playbackRate={0.85} />
      <Sfx atFrame={fDrop4} name="shutterModern" volume={0.38} playbackRate={1.05} />

      {/* Scene 1: Hook (0 .. fBar2) */}
      <Sequence from={0} durationInFrames={fBar2}>
        <SceneHook globalFrame={frame} fps={fps} />
      </Sequence>

      {/* Scene 2: Beats + Camera (fBar2 .. fBar4) */}
      <Sequence from={fBar2} durationInFrames={fBar4 - fBar2}>
        <SceneCameraBeats globalFrame={frame} localFrame={frame - fBar2} fps={fps} />
      </Sequence>

      {/* Scene 3: Impact + Dither Wiper (fBar4 .. fDrop3) */}
      <Sequence from={fBar4} durationInFrames={fDrop3 - fBar4}>
        <SceneImpactDither globalFrame={frame} localFrame={frame - fBar4} fps={fps} />
      </Sequence>

      {/* Scene 4: Morph + Stack (fDrop3 .. fDrop4) */}
      <Sequence from={fDrop3} durationInFrames={fDrop4 - fDrop3}>
        <SceneMorphStack globalFrame={frame} localFrame={frame - fDrop3} fps={fps} />
      </Sequence>

      {/* Scene 5: End Card (fDrop4 .. end) */}
      <Sequence from={fDrop4} durationInFrames={durationInFrames - fDrop4}>
        <SceneEndCard localFrame={frame - fDrop4} />
      </Sequence>

      {/* Global scene-cut impacts */}
      <ImpactFlash atFrame={fBar1} mode="shutter" durationInFrames={6} />
      <ImpactFlash atFrame={fBar2} mode="shutter" durationInFrames={6} />
      <ImpactFlash atFrame={fDrop3} mode="whiteout" durationInFrames={6} intensity={0.75} />
      <ImpactFlash atFrame={fDrop4} mode="invert" durationInFrames={4} />

      {/* Persistent Studio Noir HUD */}
      <NoirChrome
        frame={frame}
        fps={fps}
        duration={durationInFrames}
        beat={beat}
        sceneTag={sceneTag}
      />
    </AbsoluteFill>
  );
};
