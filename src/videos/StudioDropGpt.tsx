import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, staticFile, useCurrentFrame } from "remotion";
import grid from "../../public/audio/studio_drop.beats.json";
import { beatToFrame, dropToFrame } from "../lib/beats";
import { circlePath, rectPath, starPath } from "../lib/shapes";
import { STUDIO_NOIR, useStudioNoirFonts } from "../lib/themes/studio_noir";
import { MorphShape } from "../primitives/MorphShape";
import { Sfx } from "../primitives/Sfx";

export const STUDIO_DROP_GPT_FPS = 60;
export const STUDIO_DROP_GPT_DURATION = 960;

const { colors: ink, fonts } = STUDIO_NOIR;
const beat = (i: number) => beatToFrame(grid, i, STUDIO_DROP_GPT_FPS);
const drop = (i: number) => dropToFrame(grid, i, STUDIO_DROP_GPT_FPS);
const draw = Easing.bezier(0.76, 0, 0.16, 1);
const move = (f: number, start: number, end: number) =>
  interpolate(f, [start, end], [0, 1], {
    easing: draw, extrapolateLeft: "clamp", extrapolateRight: "clamp",
  });

const mono: React.CSSProperties = {
  fontFamily: fonts.mono, fontSize: 30, letterSpacing: "0.06em", fontWeight: 400,
};
const display: React.CSSProperties = {
  fontWeight: 700, letterSpacing: "-0.082em", lineHeight: 1, whiteSpace: "nowrap",
};
const center: React.CSSProperties = { alignItems: "center", justifyContent: "center" };

// The insertion cursor is also the cutting edge, then the first vector path.
const Opening: React.FC<{ f: number }> = ({ f }) => {
  const slash = move(f, beat(3), beat(4));
  const cut = move(f, beat(5), beat(6));
  const eject = move(f, beat(7), beat(8));
  const fold = move(f, beat(8), drop(1));
  const typing = f >= drop(0);
  const second = f >= beat(2);
  return (
    <>
      {slash < 1 && (
        <AbsoluteFill style={{ transform: `translateX(${-1800 * slash}px)` }}>
          <div style={{ ...mono, position: "absolute", top: 128, left: 146, color: ink.inkBody }}>
            <span style={{ color: ink.accent }}>&gt; </span>DIRECTED BY CODING AGENTS
          </div>
          <div style={{ ...display, position: "absolute", left: 118, top: 210, fontSize: 328, lineHeight: 0.9 }}>
            <div>{typing && "Motion"}{!second && <span style={{ display: "inline-block", width: 24, height: 240, marginLeft: 23, background: ink.accent }} />}</div>
            {second && <div style={{ fontWeight: 300 }}>in code.</div>}
          </div>
        </AbsoluteFill>
      )}
      {slash > 0 && eject < 1 && [-1, 1].map((side) => (
        <AbsoluteFill key={side} style={{
          clipPath: side < 0 ? "polygon(0 0, 61% 0, 39% 100%, 0 100%)" : "polygon(61% 0, 100% 0, 100% 100%, 39% 100%)",
          transform: `translate(${side * (78 * cut + 1020 * eject)}px, ${side * (95 * cut + 460 * eject)}px)`,
        }}>
          <AbsoluteFill style={{ ...center, ...display, fontSize: 766, transform: `translateX(${1900 * (1 - slash) - 28}px)` }}>
            CUT
          </AbsoluteFill>
        </AbsoluteFill>
      ))}
      {second && <div style={{
        position: "absolute", left: 960, top: 540, background: ink.accent,
        width: 24 + 32 * fold, height: 240 + 1060 * slash - 500 * fold,
        transform: `translate(-50%, -50%) translate(${310 * (1 - slash)}px, ${112 * (1 - slash)}px) rotate(${21.36 * slash + 68.64 * fold}deg)`,
      }} />}
    </>
  );
};

const blade = rectPath(960, 540, 800, 56);
const disc = circlePath(960, 540, 310);
const iris = starPath(960, 540, 355, 148, 8);
const Morph: React.FC<{ f: number }> = ({ f }) => {
  const round = f < beat(11);
  return (
    <>
      <MorphShape viewBox="0 0 1920 1080" fill={ink.accent} maxSegmentLength={8}
        from={round ? blade : disc} to={round ? disc : iris}
        progress={round ? move(f, drop(1), beat(10)) : move(f, beat(11), beat(12) + 10)} />
      <div style={{ ...mono, position: "absolute", top: 522, left: 112 }}>MORPH</div>
      <div style={{ ...mono, position: "absolute", top: 522, right: 112, color: ink.inkBody }}>
        {round ? "01 → 02" : "02 → 03"}
      </div>
    </>
  );
};

// One exposure per frame, not a decorative pulse. Repeat the identical path
// on two passes in the next shot, including the same integer sample index.
const samples = Array.from({ length: STUDIO_DROP_GPT_FPS }, (_, i) => {
  const t = i / (STUDIO_DROP_GPT_FPS - 1);
  return `translate(${1200 * t - 600} ${-120 * Math.sin(t * 2 * Math.PI)}) rotate(${135 * t} 960 540)`;
});
const Exposure: React.FC<{ index: number }> = ({ index }) => (
  <g>
    {samples.slice(0, index).map((transform, i) => (
      <use key={transform} href="#gpt-iris" transform={transform} fill={ink.bgScreen}
        stroke={i % 5 === 0 ? ink.inkPrimary : ink.inkDim} strokeWidth={2} />
    ))}
    <use href="#gpt-iris" transform={samples[index]} fill={ink.accent} />
  </g>
);

const Proof: React.FC<{ f: number }> = ({ f }) => {
  const paired = f >= drop(2);
  const start = paired ? beat(19) : beat(14);
  const index = Math.max(0, Math.min(samples.length - 1, f - start));
  const enter = move(f, beat(13), beat(14));
  const count = String(index + 1).padStart(2, "0");
  return (
    <>
      <svg width={1920} height={1080}>
        <defs><path id="gpt-iris" d={iris} /></defs>
        {paired ? (
          <>
            <g id="gpt-pass" transform="translate(24 200) scale(.48)"><Exposure index={index} /></g>
            <use href="#gpt-pass" x={950} />
          </>
        ) : (
          <g transform={`translate(${600 * (1 - enter)} 0)`}><Exposure index={index} /></g>
        )}
      </svg>
      {paired ? (
        <>
          <div style={{ ...display, position: "absolute", width: "100%", textAlign: "center", top: 100, fontSize: 148 }}>
            Same code. Same frames.
          </div>
          {["A", "B"].map((pass, i) => (
            <div key={pass} style={{ ...mono, position: "absolute", width: 950, left: 10 + i * 950, top: 780, textAlign: "center" }}>
              RENDER {pass} <span style={{ color: ink.accentLink }}>/</span> {count}
            </div>
          ))}
          {index === 59 && <div style={{ ...mono, position: "absolute", bottom: 105, width: "100%", textAlign: "center" }}>DETERMINISTIC BY DESIGN</div>}
        </>
      ) : (
        <div style={{ ...mono, position: "absolute", top: 936, width: "100%", textAlign: "center", opacity: enter }}>
          <span style={{ color: ink.accentLink }}>{count}</span> / 60 FRAMES &nbsp;·&nbsp; 1 SECOND
        </div>
      )}
    </>
  );
};

const Signoff: React.FC<{ f: number }> = ({ f }) => {
  const lock = move(f, beat(27), beat(28));
  const spread = move(f, beat(26), beat(27));
  const size = 774 - 547 * lock;
  return (
    <AbsoluteFill style={center}>
      {spread < 1 && (
        <div style={{ ...display, position: "absolute", fontSize: 138, top: 760, opacity: 1 - spread }}>
          After Effects
        </div>
      )}
      <div style={{ ...display, position: "relative", fontSize: size, transform: `translate(${-283 * lock}px, ${-147 * (1 - spread)}px)` }}>
        <span style={{ position: "absolute", right: "100%", opacity: lock }}>gl</span>
        <span style={{ color: ink.accentWordmark }}>0</span>
        {spread > 0 && <span style={{ color: ink.accentWordmark, marginLeft: `${-0.58 * (1 - spread)}em` }}>0</span>}
        <span style={{ position: "absolute", left: "100%", opacity: lock }}>m <span style={{ fontWeight: 300 }}>studio</span></span>
      </div>
      {f >= beat(29) && (
        <div style={{ ...mono, position: "absolute", top: 728, color: ink.inkBright }}>
          REMOTION &nbsp; / &nbsp; 60 FPS &nbsp; / &nbsp;
          <span style={{ color: ink.accentLink, position: "relative" }}>
            gl00m.dev
            <span style={{ position: "absolute", bottom: -6, left: 0, background: ink.accent, height: 4, width: `${100 * move(f, drop(4), beat(32))}%` }} />
          </span>
        </div>
      )}
    </AbsoluteFill>
  );
};

const Edit: React.FC = () => {
  const f = useCurrentFrame();
  if (f < drop(1)) return <Opening f={f} />;
  if (f < beat(13)) return <Morph f={f} />;
  if (f < drop(3)) return <Proof f={f} />;
  return <Signoff f={f} />;
};

export const StudioDropGpt: React.FC = () => {
  useStudioNoirFonts();
  return (
    <AbsoluteFill style={{ backgroundColor: ink.bgScreen, color: ink.inkPrimary, fontFamily: fonts.sans, overflow: "hidden" }}>
      <Audio src={staticFile("audio/studio_drop.wav")} volume={0.88} />
      <Sfx name="mouseClick" atFrame={drop(0)} volume={0.15} />
      <Sfx name="whoosh" atFrame={beat(5)} volume={0.2} />
      <Sfx name="shutterModern" atFrame={drop(2)} volume={0.16} />
      <Sfx name="uiSwitch" atFrame={drop(4)} volume={0.16} />
      <Edit />
    </AbsoluteFill>
  );
};
