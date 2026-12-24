import React from "react";
import {
  AbsoluteFill,
  Audio,
  Easing,
  Sequence,
  interpolate,
  random,
  staticFile,
  useCurrentFrame,
} from "remotion";
import beatsRaw from "../../public/audio/studio_drop_v2.beats.json";
import type { BeatMap } from "../lib/beats";
import { rectPath } from "../lib/shapes";
import { STUDIO_NOIR, useStudioNoirFonts } from "../lib/themes/studio_noir";
import { DitherBg } from "../primitives/DitherBg";
import { DitherImage } from "../primitives/DitherImage";
import { ImpactFlash } from "../primitives/ImpactFlash";
import { MorphShape } from "../primitives/MorphShape";
import { Wiper } from "../primitives/Wiper";

export const STUDIO_DROP_OPUS_V2_FPS = 60;
export const STUDIO_DROP_OPUS_V2_DURATION = 1050;

/**
 * The song is a list of commands; the edit obeys every one of them, on the word, literally.
 * Each shot inherits the object the previous command left behind.
 */

// ---------------------------------------------------------------------------
// Timing
// ---------------------------------------------------------------------------

const BEATS = beatsRaw as BeatMap;
const W = 1920;
const H = 1080;

/** One sung command per beat at 127 BPM. */
const STEP = 60 / 127;
/** Detected onsets trail the actual consonant/kick transient by about this much. */
const ONSET_LAG = 0.025;

/**
 * `beats.json` tracks half a beat away from the voice until ~12.4s, so commands are phased
 * to its `onsets` instead: average offset of the onset nearest to each sung slot.
 */
const VOICE_PHASE = (() => {
  const guess = 0.26;
  let sum = 0;
  for (let i = 1; i <= 32; i++) {
    const slot = guess + i * STEP;
    const nearest = BEATS.onsets.reduce((a, b) => (Math.abs(b - slot) < Math.abs(a - slot) ? b : a));
    sum += nearest - i * STEP;
  }
  return sum / 32 - ONSET_LAG;
})();

const CMD = {
  erase: 0,
  write: 1,
  cut: 2,
  paste: 3,
  save: 4,
  load: 5,
  check: 6,
  quick: 7,
  rewrite: 8,
  plug: 9,
  play: 10,
  burn: 11,
  rip: 12,
  drag: 13,
  drop: 14,
  zip: 15,
  unzip: 16,
  lock: 17,
  fill: 18,
  call: 19,
  find: 20,
  view: 21,
  code: 22,
  jam: 23,
  unlock: 24,
  surf: 25,
  scroll: 26,
  pause: 27,
  click: 28,
  cross: 29,
  crack: 30,
  switch: 31,
  update: 32,
} as const;
type Cmd = keyof typeof CMD;

const at = (cmd: Cmd) => Math.round((VOICE_PHASE + CMD[cmd] * STEP) * STUDIO_DROP_OPUS_V2_FPS);

const EXPO = Easing.bezier(0.16, 1, 0.3, 1);
const WHIP = Easing.bezier(0.85, 0, 0.15, 1);
const FALL = Easing.in(Easing.quad);

/** Clamped tween from `a` to `b` between local frames `f0` and `f1`. */
const tween = (
  t: number,
  f0: number,
  f1: number,
  a = 0,
  b = 1,
  easing: (n: number) => number = EXPO,
) =>
  interpolate(t, [f0, f1], [a, b], {
    easing,
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

/** Mounts a shot from one command until another (default: end of film). */
const Shot: React.FC<{ from: Cmd; until?: Cmd; children: React.ReactNode }> = ({
  from,
  until,
  children,
}) => {
  const start = at(from);
  const end = until ? at(until) : STUDIO_DROP_OPUS_V2_DURATION;
  return (
    <Sequence name={from} from={start} durationInFrames={end - start} premountFor={30}>
      {children}
    </Sequence>
  );
};

// ---------------------------------------------------------------------------
// Shared look
// ---------------------------------------------------------------------------

const C = STUDIO_NOIR.colors;
const F = STUDIO_NOIR.fonts;
const PLATE = "footage/eva_red.png";
const LEFT = 170;
const TYPED = 270;

const type = (size: number, color: string = C.inkPrimary): React.CSSProperties => ({
  fontFamily: F.sans,
  fontWeight: 700,
  fontSize: size,
  lineHeight: 1,
  letterSpacing: "-0.055em",
  whiteSpace: "nowrap",
  color,
});

const Center: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({
  children,
  style,
}) => (
  <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", ...style }}>
    {children}
  </AbsoluteFill>
);

type Pt = [number, number];
const poly = (pts: Pt[]) =>
  `polygon(${pts.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(", ")})`;
const path = (pts: Pt[]) =>
  `M ${pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(" L ")} Z`;

const Overlay: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({
  children,
  style,
}) => (
  <svg
    viewBox={`0 0 ${W} ${H}`}
    style={{ position: "absolute", inset: 0, width: W, height: H, overflow: "visible", ...style }}
  >
    {children}
  </svg>
);

const Cursor: React.FC<{ x: number; y: number; press?: number }> = ({ x, y, press = 0 }) => (
  <Overlay>
    <path
      d="M 0 0 L 0 82 L 20 64 L 34 96 L 50 89 L 36 58 L 62 56 Z"
      transform={`translate(${x} ${y}) scale(${1.35 - press * 0.2})`}
      fill={C.bgScreen}
      stroke={C.inkPrimary}
      strokeWidth={5}
      strokeLinejoin="round"
    />
  </Overlay>
);

/** The plate after BURN: posterised, dithered, in its own colours. */
const BurntPlate: React.FC = () => (
  <DitherImage src={PLATE} originalColors colorSteps={5} size={2} />
);

// ---------------------------------------------------------------------------
// ERASE · WRITE · CUT · PASTE · SAVE · LOAD · CHECK · QUICK · REWRITE
// ---------------------------------------------------------------------------

/** Left-anchored line with the orange block caret; erase, write and rewrite share it. */
const TypedLine: React.FC<{ before: React.ReactNode; after?: string }> = ({ before, after }) => (
  <div
    style={{
      ...type(TYPED),
      position: "absolute",
      left: LEFT,
      top: (H - TYPED) / 2,
      display: "flex",
      whiteSpace: "pre",
    }}
  >
    <span>{before}</span>
    <span
      style={{
        width: 34,
        height: TYPED * 0.82,
        margin: "26px 22px 0",
        background: C.accent,
        flexShrink: 0,
      }}
    />
    {after ? <span>{after}</span> : null}
  </div>
);

const Erase: React.FC = () => {
  const frame = useCurrentFrame();
  const word = "After Effects";
  const gone = Math.ceil(tween(frame, at("erase"), at("erase") + 20, 0, word.length, Easing.linear));
  return <TypedLine before={word.slice(0, word.length - gone)} />;
};

const Write: React.FC = () => {
  const t = useCurrentFrame();
  return <TypedLine before={"WRITE IT".slice(0, 1 + Math.floor(t / 2))} />;
};

const Rewrite: React.FC = () => {
  const t = useCurrentFrame();
  return (
    <TypedLine
      before={<span style={{ color: C.accent }}>{"RE".slice(0, Math.floor(t / 4))}</span>}
      after="WRITE IT"
    />
  );
};

const Cut: React.FC = () => {
  const t = useCurrentFrame();
  const blade = tween(t, 0, 4, 0, W, Easing.linear);
  const part = tween(t, 4, 15);
  const yL = 690;
  const yR = 390;
  const sheet = (
    <Center style={{ backgroundColor: C.inkPrimary }}>
      <div style={type(520, C.bgScreen)}>CUT IT</div>
    </Center>
  );
  return (
    <AbsoluteFill style={{ backgroundColor: C.bgScreen }}>
      {/* Halves mount only after the blade passes, so no seam shows ahead of it */}
      {part === 0 ? sheet : <>
      <AbsoluteFill
        style={{
          clipPath: poly([[-200, -200], [W + 200, -200], [W + 200, yR - 31], [-200, yL + 31]]),
          transform: `translate(${-part * 96}px, ${-part * 44}px)`,
        }}
      >
        {sheet}
      </AbsoluteFill>
      <AbsoluteFill
        style={{
          clipPath: poly([[-200, yL + 31], [W + 200, yR - 31], [W + 200, H + 200], [-200, H + 200]]),
          transform: `translate(${part * 96}px, ${part * 44}px)`,
        }}
      >
        {sheet}
      </AbsoluteFill>
      </>}
      {t < 6 ? (
        <Overlay>
          <line
            x1={0}
            y1={yL}
            x2={blade}
            y2={yL + ((yR - yL) * blade) / W}
            stroke={C.accent}
            strokeWidth={10}
          />
        </Overlay>
      ) : null}
    </AbsoluteFill>
  );
};

const PASTES = 7;
const Pasted: React.FC<{ count: number }> = ({ count }) => (
  <AbsoluteFill style={{ backgroundColor: C.bgScreen }}>
    {Array.from({ length: count }, (_, i) => (
      <div
        key={i}
        style={{
          position: "absolute",
          left: 90 + i * 92,
          top: 60 + i * 92,
          width: 1190,
          height: 408,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: C.inkPrimary,
          border: `4px solid ${C.bgScreen}`,
        }}
      >
        <div style={type(262, C.bgScreen)}>PASTE IT</div>
      </div>
    ))}
  </AbsoluteFill>
);

const Paste: React.FC = () => (
  <Pasted count={Math.min(PASTES, 1 + Math.floor(useCurrentFrame() / 3))} />
);

/** Shutter blades carry half the word each; it only exists once they meet. */
const Save: React.FC = () => {
  const t = useCurrentFrame();
  const open = tween(t, 0, 5, 1, 0, FALL) * (H / 2);
  const word = (
    <Center style={{ backgroundColor: C.bgStage }}>
      <div style={type(440)}>SAVE IT</div>
    </Center>
  );
  return (
    <AbsoluteFill>
      <Pasted count={PASTES} />
      <AbsoluteFill style={{ clipPath: "inset(0 0 50% 0)", transform: `translateY(${-open}px)` }}>
        {word}
      </AbsoluteFill>
      <AbsoluteFill style={{ clipPath: "inset(50% 0 0 0)", transform: `translateY(${open}px)` }}>
        {word}
      </AbsoluteFill>
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: H / 2 - 3,
          height: 6,
          background: C.inkPrimary,
          opacity: t < 5 ? 0 : tween(t, 5, 14, 1, 0),
        }}
      />
    </AbsoluteFill>
  );
};

const BAR = { cx: W / 2, cy: 800, w: 1500, h: 26 };

const Load: React.FC = () => {
  const t = useCurrentFrame();
  const p = interpolate(t, [0, 6, 11, 17, 24], [0, 0.36, 0.44, 0.86, 1], {
    extrapolateRight: "clamp",
  });
  const word = (color: string, outline?: string) => (
    <div style={{ ...type(440, color), WebkitTextStroke: outline }}>LOAD IT</div>
  );
  const x0 = BAR.cx - BAR.w / 2;
  return (
    <AbsoluteFill>
      <Center style={{ top: -70 }}>{word("transparent", `3px ${C.inkDim}`)}</Center>
      <Center style={{ top: -70, clipPath: `inset(0 ${W - x0 - BAR.w * p}px 0 0)` }}>
        {word(C.inkPrimary)}
      </Center>
      <div
        style={{
          position: "absolute",
          left: x0,
          top: BAR.cy - BAR.h / 2,
          width: BAR.w,
          height: BAR.h,
          background: C.ruleDivider,
        }}
      >
        <div style={{ width: `${p * 100}%`, height: "100%", background: C.inkPrimary }} />
      </div>
    </AbsoluteFill>
  );
};

const TICK = path([[180, 560], [246, 494], [340, 588], [534, 372], [600, 432], [344, 716]]);

const Check: React.FC = () => {
  const t = useCurrentFrame();
  return (
    <AbsoluteFill>
      <MorphShape
        from={rectPath(BAR.cx, BAR.cy, BAR.w, BAR.h)}
        to={TICK}
        progress={tween(t, 0, 10)}
        viewBox={`0 0 ${W} ${H}`}
        fill={t < 10 ? C.inkPrimary : C.accent}
        style={{ position: "absolute", inset: 0 }}
      />
      <div style={{ ...type(256), position: "absolute", left: 680, top: 412 }}>CHECK IT</div>
    </AbsoluteFill>
  );
};

const Quick: React.FC = () => {
  const t = useCurrentFrame();
  const xAt = (f: number) => tween(f, 0, 9, 1900, 0);
  const speed = xAt(t - 1) - xAt(t);
  return (
    <AbsoluteFill style={{ backgroundColor: C.inkPrimary, overflow: "hidden" }}>
      {[4, 3, 2, 1, 0].map((lag) => (
        <Center key={lag} style={{ transform: `translateX(${xAt(t - lag * 2)}px)` }}>
          <div
            style={{
              ...type(560, lag === 0 ? C.bgScreen : "transparent"),
              WebkitTextStroke: lag === 0 ? undefined : `3px ${C.inkMuted}`,
              transform: `skewX(${-10 - Math.min(18, Math.max(0, speed) * 0.06)}deg)`,
            }}
          >
            QUICK
          </div>
        </Center>
      ))}
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// PLUG · PLAY · BURN · RIP · DRAG · DROP · ZIP · UNZIP
// ---------------------------------------------------------------------------

const PLUG_BOX = { x: 330, y: 330, w: 1260, h: 420, joint: 1170 };

const Plug: React.FC = () => {
  const t = useCurrentFrame();
  const gap = tween(t, 0, 7, 420, 0, FALL);
  const surge = tween(t, 7, 17);
  const { x, y, w, h, joint } = PLUG_BOX;
  const midY = y + h / 2;
  const box: React.CSSProperties = {
    position: "absolute",
    top: y,
    height: h,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background: C.inkPrimary,
  };
  return (
    <AbsoluteFill>
      <Overlay>
        <line x1={-500} x2={x - gap + 4} y1={midY} y2={midY} stroke={C.inkPrimary} strokeWidth={26} />
        <line x1={x + w + gap - 4} x2={W + 500} y1={midY} y2={midY} stroke={C.inkPrimary} strokeWidth={26} />
        {/* current: leaves the joint only once contact is made */}
        <line x1={x} x2={x - surge * x} y1={midY} y2={midY} stroke={C.accent} strokeWidth={surge > 0 ? 26 : 0} />
        <line
          x1={x + w}
          x2={x + w + surge * (W - x - w)}
          y1={midY}
          y2={midY}
          stroke={C.accent}
          strokeWidth={surge > 0 ? 26 : 0}
        />
      </Overlay>
      {[y + 100, y + h - 140].map((py) => (
        <div
          key={py}
          style={{
            position: "absolute",
            left: joint - gap,
            top: py,
            width: 120,
            height: 40,
            background: C.inkMuted,
          }}
        />
      ))}
      <div style={{ ...box, left: x - gap, width: joint - x }}>
        <div style={type(300, C.bgScreen)}>PLUG</div>
      </div>
      <div style={{ ...box, left: joint + gap, width: x + w - joint }}>
        <div style={type(300, C.bgScreen)}>IT</div>
        {gap > 0
          ? [100, h - 140].map((py) => (
              <div
                key={py}
                style={{ position: "absolute", left: 0, top: py, width: 54, height: 40, background: C.bgScreen }}
              />
            ))
          : null}
      </div>
      {surge > 0 ? (
        <div
          style={{
            position: "absolute",
            left: joint - 4,
            top: y,
            width: 8,
            height: h,
            background: C.accent,
          }}
        />
      ) : null}
    </AbsoluteFill>
  );
};

const tri = (s: number): Pt[] => [
  [W / 2 - 260 * s, H / 2 - 400 * s],
  [W / 2 + 440 * s, H / 2],
  [W / 2 - 260 * s, H / 2 + 400 * s],
];

const MonoPlate: React.FC = () => (
  <DitherImage src={PLATE} colorBack={C.bgScreen} colorFront="#8e8e94" size={3} />
);

/** Connected plug becomes the play button, the button becomes the picture. */
const Play: React.FC = () => {
  const t = useCurrentFrame();
  const opens = 11;
  const scale = tween(t, opens, 26, 1, 5.5, Easing.inOut(Easing.cubic));
  return (
    <AbsoluteFill>
      {t < opens ? (
        <MorphShape
          from={rectPath(
            PLUG_BOX.x + PLUG_BOX.w / 2,
            PLUG_BOX.y + PLUG_BOX.h / 2,
            PLUG_BOX.w,
            PLUG_BOX.h,
          )}
          to={path(tri(1))}
          progress={tween(t, 0, 8)}
          viewBox={`0 0 ${W} ${H}`}
          fill={C.inkPrimary}
          style={{ position: "absolute", inset: 0 }}
        />
      ) : null}
      <AbsoluteFill style={{ clipPath: poly(tri(scale)), opacity: t < opens ? 0 : 1 }}>
        <MonoPlate />
      </AbsoluteFill>
      <Center style={{ mixBlendMode: t < opens ? "difference" : "normal" }}>
        <div style={type(400)}>PLAY IT</div>
      </Center>
    </AbsoluteFill>
  );
};

const Burn: React.FC = () => {
  const t = useCurrentFrame();
  const cols = 60;
  const colW = W / cols;
  const level = tween(t, 0, 24, -120, H + 260, Easing.inOut(Easing.quad));
  const flicker = Math.floor(t / 3);
  /** Pixel-stepped flame front; `lead` pushes it ahead for the ember and char bands. */
  const front = (lead: number) => {
    const pts: Pt[] = [[0, H]];
    for (let i = 0; i < cols; i++) {
      const lick = random(`lick-${i >> 1}`) * 150 + random(`burn-${i}-${flicker}`) * 90;
      const y = Math.round((H - level - lick - lead) / 12) * 12;
      pts.push([i * colW, y], [(i + 1) * colW, y]);
    }
    pts.push([W, H]);
    return poly(pts.map(([x, y]): Pt => [x, Math.min(H, y)]));
  };
  return (
    <AbsoluteFill>
      <MonoPlate />
      <AbsoluteFill style={{ clipPath: front(96), backgroundColor: C.bgScreen }} />
      <AbsoluteFill style={{ clipPath: front(36), backgroundColor: C.accentGlow }} />
      <AbsoluteFill style={{ clipPath: front(0) }}>
        <BurntPlate />
      </AbsoluteFill>
      <Center>
        <div style={type(400)}>BURN IT</div>
      </Center>
    </AbsoluteFill>
  );
};

const TEAR: Pt[] = Array.from({ length: 28 }, (_, i) => [
  W / 2 + 40 + (random(`tear-${i}`) - 0.5) * 84 - (i - 14) * 7,
  -20 + (i * (H + 40)) / 27,
]);

const Rip: React.FC = () => {
  const t = useCurrentFrame();
  const tilt = tween(t, 1, 9, 0, 7, Easing.out(Easing.quad));
  const pull = tween(t, 6, 24, 0, 250);
  const half = (side: -1 | 1) => {
    const edgeX = side < 0 ? 0 : W;
    const outline = (fibre: number): Pt[] => [
      [edgeX, -20],
      ...TEAR.map(([x, y], i): Pt => [x - side * fibre * (0.4 + random(`fibre-${i}`)), y]),
      [edgeX, H + 20],
    ];
    return (
      <AbsoluteFill
        style={{
          transformOrigin: `${W / 2}px ${H + 120}px`,
          transform: `translateX(${side * pull}px) rotate(${side * tilt}deg)`,
        }}
      >
        {t > 0 ? (
          <AbsoluteFill style={{ clipPath: poly(outline(26)), backgroundColor: C.inkPrimary }} />
        ) : null}
        <AbsoluteFill style={{ clipPath: poly(outline(0)) }}>
          <BurntPlate />
          <Center>
            <div style={type(520)}>RIP IT</div>
          </Center>
        </AbsoluteFill>
      </AbsoluteFill>
    );
  };
  return (
    <AbsoluteFill style={{ backgroundColor: C.bgScreen }}>
      {half(-1)}
      {half(1)}
    </AbsoluteFill>
  );
};

const CARD = { w: 1280, h: 720 };

const Slot: React.FC<{ filled: boolean }> = ({ filled }) => (
  <Overlay>
    <rect
      x={(W - CARD.w) / 2 - 14}
      y={(H - CARD.h) / 2 - 14}
      width={CARD.w + 28}
      height={CARD.h + 28}
      fill="none"
      stroke={filled ? C.inkPrimary : C.inkDim}
      strokeWidth={filled ? 8 : 4}
      strokeDasharray={filled ? undefined : "28 20"}
    />
  </Overlay>
);

const Card: React.FC<{ word: string; style?: React.CSSProperties }> = ({ word, style }) => (
  <div
    style={{
      position: "absolute",
      left: (W - CARD.w) / 2,
      top: (H - CARD.h) / 2,
      width: CARD.w,
      height: CARD.h,
      overflow: "hidden",
      ...style,
    }}
  >
    <BurntPlate />
    <Center>
      <div style={type(300)}>{word}</div>
    </Center>
  </div>
);

const DragDrop: React.FC = () => {
  const t = useCurrentFrame();
  const land = at("drop") - at("drag");
  const p = tween(t, 0, land - 3, 0, 1, Easing.inOut(Easing.cubic));
  const x = (1 - p) * 560;
  const y = (1 - p) * -330 - Math.sin(p * Math.PI) * 50;
  const down = tween(t, land - 3, land, 0, 1, FALL);
  const dropped = t >= land;
  const away = tween(t, land + 6, land + 22, 0, 1, Easing.inOut(Easing.cubic));
  return (
    <AbsoluteFill>
      <Slot filled={dropped} />
      <Card
        word={dropped ? "DROP IT" : "DRAG"}
        style={{
          transform: `translate(${x}px, ${y}px) rotate(${(1 - p) * 6}deg) scale(${1.07 - down * 0.07})`,
        }}
      />
      <Cursor
        x={W / 2 + 360 + x + away * 500}
        y={H / 2 + 170 + y + away * 380}
        press={dropped ? 0 : 1}
      />
    </AbsoluteFill>
  );
};

/** How far a zip jaw stands off the centreline at `x`. `bulge` is the seam straining from behind. */
const jawGap = (x: number, slider: number, bulge: number) => {
  const d = Math.max(0, Math.min(1, (x - slider) / 820));
  return 640 * d * d * (3 - 2 * d) + bulge * Math.exp(-(((x - W / 2) / 420) ** 2));
};

const SLICE = 40;

/**
 * Two charcoal jaws meshing at y=540. Each jaw carries half of the word, so the zipper is what
 * makes the word whole and what tears it apart. Transparent wherever the jaws stand open.
 */
const Zipper: React.FC<{ slider: number; bulge?: number; children: React.ReactNode }> = ({
  slider,
  bulge = 0,
  children,
}) => {
  const gapAt = (x: number) => jawGap(x, slider, bulge);
  const xs = Array.from({ length: 81 }, (_, i) => i * 24);
  const edge = (side: -1 | 1) => xs.map((x): Pt => [x, H / 2 + side * gapAt(x)]);
  const line = (side: -1 | 1) => `M ${edge(side).map(([x, y]) => `${x} ${y.toFixed(1)}`).join(" L ")}`;
  return (
    <AbsoluteFill>
      <Overlay>
        <path d={path([[0, -120], ...edge(-1), [W, -120]])} fill={C.bgStage} />
        <path d={path([[0, H + 120], ...edge(1), [W, H + 120]])} fill={C.bgStage} />
      </Overlay>
      {([-1, 1] as const).map((side) =>
        Array.from({ length: W / SLICE }, (_, i) => {
          const x = i * SLICE;
          const near = gapAt(x);
          const rise = gapAt(x + SLICE) - near;
          if (near > H / 2 && near + rise > H / 2) return null;
          return (
            <div
              key={`${side}-${x}`}
              style={{
                position: "absolute",
                left: x,
                top: side < 0 ? 0 : H / 2,
                // Overlaps the next slice so antialiased edges never open a hairline
                width: SLICE + 3,
                height: H / 2,
                overflow: "hidden",
                transformOrigin: "0 0",
                transform: `translateY(${side * near}px) skewY(${side * Math.atan(rise / SLICE)}rad)`,
              }}
            >
              <div
                style={{
                  position: "absolute",
                  left: -x,
                  top: side < 0 ? 0 : -H / 2,
                  width: W,
                  height: H,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {children}
              </div>
            </div>
          );
        }),
      )}
      <Overlay>
        <path d={line(-1)} fill="none" stroke={C.bgScreen} strokeWidth={44} />
        <path d={line(1)} fill="none" stroke={C.bgScreen} strokeWidth={44} />
        {xs.map((x, i) => {
          const side = i % 2 === 0 ? -1 : 1;
          return (
            <rect
              key={x}
              x={x - 9}
              y={H / 2 + side * gapAt(x) - 16 + side * 4}
              width={18}
              height={32}
              rx={4}
              fill={C.inkBody}
            />
          );
        })}
        <g transform={`translate(${slider} ${H / 2})`}>
          <rect x={-58} y={-64} width={116} height={128} rx={18} fill={C.accent} />
          <rect x={-190} y={-24} width={164} height={48} rx={24} fill={C.inkPrimary} />
        </g>
      </Overlay>
    </AbsoluteFill>
  );
};

/** Closes by t=16, then the seam strains: vermilion leaks through until UNZIP lets go. */
const Zip: React.FC = () => {
  const t = useCurrentFrame();
  const strain = tween(t, 16, 28, 0, 1, FALL);
  const shake = (t % 2 === 0 ? 1 : -1) * strain * 7;
  return (
    <AbsoluteFill style={{ transform: `translateX(${shake}px) scale(${1 + strain * GEAR.base})` }}>
      {t < 16 ? (
        <>
          <Slot filled />
          <Card word="DROP IT" />
        </>
      ) : (
        <AbsoluteFill style={{ backgroundColor: C.accent }} />
      )}
      <Zipper slider={tween(t, 0, 16, -840, W + 220, Easing.inOut(Easing.quad))} bulge={strain * 34}>
        <div style={type(560)}>ZIP IT</div>
      </Zipper>
    </AbsoluteFill>
  );
};

const RIP_T0 = 2;
const RIP_LEN = 17;
const RIP_FROM = W + 220;
const RIP_TO = -860;

const Unzip: React.FC = () => {
  const t = useCurrentFrame();
  const slider = tween(t, RIP_T0, RIP_T0 + RIP_LEN, RIP_FROM, RIP_TO, FALL);
  return (
    <ImpactFlash atFrame={0} mode="whiteout" durationInFrames={5} intensity={0.7}>
      <AbsoluteFill style={{ backgroundColor: C.accent }}>
        {/* Only behind the slider, so the straining seam ahead of it leaks pure vermilion */}
        <AbsoluteFill style={{ clipPath: `inset(0 0 0 ${Math.max(0, slider)}px)` }}>
          <Padlock word="LOCK IT" lift={1} y={LIFTED_Y} shackle={C.bgScreen} />
        </AbsoluteFill>
        <Zipper slider={slider} bulge={34 + t * 5}>
          <div style={type(380)}>UNZIP IT</div>
        </Zipper>
        {/* Teeth the slider rips loose on its way through */}
        <Overlay>
          {Array.from({ length: 26 }, (_, i) => {
            const x = W - i * 74;
            const age = t - (RIP_T0 + RIP_LEN * Math.sqrt((RIP_FROM - x) / (RIP_FROM - RIP_TO)));
            if (age < 0) return null;
            const side = i % 2 === 0 ? -1 : 1;
            const px = x + (18 + random(`tooth-x-${i}`) * 26) * age;
            const py = H / 2 + side * (22 + random(`tooth-y-${i}`) * 34) * age + 1.6 * age * age;
            return (
              <rect
                key={i}
                x={-15}
                y={-28}
                width={30}
                height={56}
                rx={6}
                fill={C.inkPrimary}
                transform={`translate(${px} ${py}) rotate(${side * age * (16 + random(`tooth-r-${i}`) * 26)})`}
              />
            );
          })}
        </Overlay>
      </AbsoluteFill>
    </ImpactFlash>
  );
};

// ---------------------------------------------------------------------------
// The higher gear: UNZIP → CRACK
// ---------------------------------------------------------------------------

/**
 * Snare and pickup hits measured on the 1.8–9 kHz spectral flux of `studio_drop_v2.wav`.
 * `beats.json` onsets are full-band and do not separate them from the voice.
 */
const SNARES = [
  8.04, 8.51, 8.64, 8.99, 9.13, 9.45, 9.93, 10.4, 10.87, 11.34, 11.79, 12.28, 12.42, 12.75, 13.22,
  13.68, 14.17, 14.64,
];
/** Local frame of the backbeat snare inside every command: each shot lands a second hit on it. */
const SNARE = 13;

const GEAR = { base: 0.045, push: 0.07, kick: 0.04 };

const KICKS = [
  ...SNARES.map((s) => ({ frame: Math.round(s * STUDIO_DROP_OPUS_V2_FPS), power: 1 })),
  ...(Object.keys(CMD) as Cmd[])
    .filter((cmd) => CMD[cmd] >= CMD.unzip && CMD[cmd] <= CMD.crack)
    .map((cmd) => ({ frame: at(cmd), power: 0.7 })),
].sort((a, b) => a.frame - b.frame);

/**
 * Drives every shot of the second half: the frame never stops pushing in or pulling out
 * (direction flips per command) and every snare knocks it. PAUSE is the one freeze.
 */
const Gear: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const frame = useCurrentFrame();
  const slot = Math.max(0, (frame / STUDIO_DROP_OPUS_V2_FPS - VOICE_PHASE) / STEP - CMD.unzip);
  const index = Math.floor(slot);
  const within = slot - index;
  const p = index === CMD.pause - CMD.unzip ? Math.max(0, (within - 0.45) / 0.55) : within;
  const ramp = index % 2 === 0 ? p : 1 - p;

  const last = KICKS.filter((k) => k.frame <= frame).length - 1;
  const env = last < 0 ? 0 : KICKS[last].power * 0.5 ** ((frame - KICKS[last].frame) / 3);
  const side = last % 2 === 0 ? 1 : -1;

  const scale = 1 + GEAR.base + GEAR.push * ramp + GEAR.kick * env;
  return (
    <AbsoluteFill
      style={{
        transform: `translate(${side * 15 * env}px, ${-9 * env}px) rotate(${side * 0.6 * env}deg) scale(${scale})`,
      }}
    >
      {children}
    </AbsoluteFill>
  );
};

/** Decaying left-right shudder, fired at local frame `hit`. */
const rattle = (t: number, hit: number, px: number) =>
  t < hit ? 0 : (Math.floor((t - hit) / 2) % 2 === 0 ? 1 : -1) * px * 0.5 ** ((t - hit) / 3);

// ---------------------------------------------------------------------------
// LOCK · FILL · CALL · FIND · VIEW · CODE · JAM · UNLOCK
// ---------------------------------------------------------------------------

/** Drop that keeps the raised shackle inside the frame at full push-in. */
const LIFTED_Y = 60;

const Padlock: React.FC<{
  word: string;
  lift: number;
  size?: number;
  y?: number;
  swing?: number;
  shackle?: string;
  body?: string;
  ink?: string;
}> = ({
  word,
  lift,
  size = 220,
  y = 0,
  swing = 0,
  shackle = C.inkMuted,
  body = C.inkPrimary,
  ink = C.bgScreen,
}) => (
  <AbsoluteFill style={{ transform: `translateY(${y}px)` }}>
    <Overlay>
      <path
        d="M 740 560 L 740 370 A 220 220 0 0 1 1180 370 L 1180 560"
        transform={`translate(0 ${-lift * 100}) rotate(${swing} 1180 560)`}
        fill="none"
        stroke={shackle}
        strokeWidth={84}
      />
      <rect x={480} y={490} width={960} height={450} fill={body} />
    </Overlay>
    <div
      style={{
        position: "absolute",
        left: 480,
        top: 490,
        width: 960,
        height: 450,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <div style={type(size, ink)}>{word}</div>
    </div>
  </AbsoluteFill>
);

const LOCK_HIT = 4;

const Lock: React.FC = () => {
  const t = useCurrentFrame();
  const flash = t >= LOCK_HIT && t < LOCK_HIT + 2;
  const shock = tween(t, LOCK_HIT, LOCK_HIT + 11);
  // Slams shut, then one failed tug on the snare.
  const tug = t < SNARE ? 0 : 0.28 * 0.5 ** ((t - SNARE) / 2.5);
  return (
    <AbsoluteFill style={{ backgroundColor: flash ? C.inkPrimary : C.accent }}>
      {shock > 0 && shock < 1 ? (
        <Overlay>
          <rect
            x={480 - shock * 420}
            y={490 - shock * 420}
            width={960 + shock * 840}
            height={450 + shock * 840}
            fill="none"
            stroke={C.bgScreen}
            strokeWidth={46 * (1 - shock)}
          />
        </Overlay>
      ) : null}
      <Padlock
        word="LOCK IT"
        lift={tween(t, 0, LOCK_HIT, 1, 0, FALL) + tug}
        y={tween(t, LOCK_HIT, 12, LIFTED_Y, 16)}
        shackle={C.bgScreen}
        body={flash ? C.bgScreen : C.inkPrimary}
        ink={flash ? C.inkPrimary : C.bgScreen}
      />
    </AbsoluteFill>
  );
};

/** Two pours: half on the word, the rest on the snare. */
const Fill: React.FC = () => {
  const t = useCurrentFrame();
  const level = H + 60 - 560 * tween(t, 0, 9) - 700 * tween(t, SNARE - 1, 21, 0, 1, FALL);
  const slosh = 64 * 0.5 ** ((t < SNARE ? t : t - SNARE) / 9);
  const surface = Array.from({ length: 49 }, (_, i): Pt => {
    const x = i * 40;
    return [x, level + Math.sin(x / 230 + t * 0.5) * slosh];
  });
  const word = (color: string) => (
    <Center>
      <div style={type(530, color)}>FILL IT</div>
    </Center>
  );
  return (
    <AbsoluteFill style={{ backgroundColor: C.inkPrimary }}>
      {word(C.bgScreen)}
      <AbsoluteFill
        style={{ clipPath: poly([[0, H], ...surface, [W, H]]), backgroundColor: C.accent }}
      >
        {word(C.inkPrimary)}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

const NameTag: React.FC<{ rotate: number; scale: number }> = ({ rotate, scale }) => (
  <Center>
    <div
      style={{
        width: 1600,
        background: C.bgScreen,
        padding: 14,
        transform: `rotate(${rotate}deg) scale(${scale})`,
      }}
    >
      <div style={{ ...type(170), padding: "20px 44px 40px" }}>CALL IT</div>
      <div
        style={{
          background: C.inkPrimary,
          height: 430,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <div style={type(262, C.bgScreen)}>gl00m studio</div>
      </div>
    </div>
  </Center>
);

/** "Call it" as in naming it: the tag is slapped on the paint FILL just poured, twice. */
const Call: React.FC = () => {
  const t = useCurrentFrame();
  return (
    <AbsoluteFill style={{ backgroundColor: C.accent }}>
      <NameTag rotate={-4} scale={tween(t, 0, 4, 1.5, 1, FALL)} />
      {t >= SNARE - 2 ? (
        <NameTag rotate={3} scale={tween(t, SNARE - 2, SNARE + 1, 1.35, 1, FALL)} />
      ) : null}
    </AbsoluteFill>
  );
};

/** Real identifiers from the studio source. */
const SYMBOLS = [
  "beatToFrame", "Camera", "hitStops", "secToFrame", "DitherBg", "bayerWarp", "pulseDecay",
  "MorphShape", "flubber", "separate", "combine", "ImpactFlash", "echoSplit", "shutter",
  "Wiper", "progress", "DitherImage", "halftone", "Sfx", "atFrame", "onsetDecay",
  "starPath", "rectPath", "keyframes", "motionBlur", "beatIntegral", "polygonPath", "drift",
] as const;
const FIELD_ROWS = 9;

/** The source whips past behind the search hit; on the snare everything else is thrown away. */
const Find: React.FC = () => {
  const t = useCurrentFrame();
  const whip = 1100 * tween(t, 0, 6) + 1300 * tween(t, 6, SNARE);
  const purge = tween(t, SNARE, 25, 0, 1, FALL);
  const punch = t < SNARE ? tween(t, 0, 5, 1.45, 1, FALL) : tween(t, SNARE, 20, 1.24, 1.1);
  // Collapses to the slit the eye opens from.
  const slit = tween(t, 24, 28, 0, 1, FALL);
  return (
    <AbsoluteFill style={{ backgroundColor: C.bgScreen, overflow: "hidden" }}>
      {Array.from({ length: FIELD_ROWS }, (_, r) => {
        const dir = r % 2 === 0 ? -1 : 1;
        const fromMid = r - (FIELD_ROWS - 1) / 2;
        return (
          <div
            key={r}
            style={{
              position: "absolute",
              left: -2700,
              top: H / 2 + fromMid * 132 * (1 + purge * 3) - 62,
              fontFamily: F.mono,
              fontWeight: 700,
              fontSize: 124,
              lineHeight: 1,
              whiteSpace: "nowrap",
              color: C.inkDim,
              transform: `translateX(${dir * (whip - 1200)}px)`,
            }}
          >
            {Array.from({ length: 12 }, (_, i) => SYMBOLS[(r * 5 + i) % SYMBOLS.length]).join("  ")}
          </div>
        );
      })}
      <Center>
        <div
          style={{
            width: 1500,
            height: 480,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: C.accent,
            border: `18px solid ${C.bgScreen}`,
            transform: `scale(${punch * (1 + slit * 0.4)}, ${punch * (1 - slit * 0.96)})`,
          }}
        >
          <div style={type(400, C.bgScreen)}>FIND IT</div>
        </div>
      </Center>
    </AbsoluteFill>
  );
};

/** Pupil centre in the plate. */
const EYE = { x: 1275, y: 346 };

/** Lids part on the plate's own eye; VIEW above and IT below share the pupil's axis. */
const Eye: React.FC<{ open: number; zoom: number }> = ({ open, zoom }) => {
  const lid = 1240 * open;
  const word: React.CSSProperties = {
    ...type(330),
    position: "absolute",
    left: 0,
    right: 0,
    textAlign: "center",
    textIndent: "-0.055em",
  };
  return (
    <AbsoluteFill style={{ backgroundColor: C.bgScreen }}>
      <AbsoluteFill
        style={{
          clipPath: `path("M -80 540 Q 960 ${540 - lid} 2000 540 Q 960 ${540 + lid} -80 540 Z")`,
        }}
      >
        <AbsoluteFill
          style={{
            transformOrigin: "0 0",
            transform: `translate(${W / 2}px, ${H / 2}px) scale(${zoom}) translate(${-EYE.x}px, ${-EYE.y}px)`,
          }}
        >
          <BurntPlate />
        </AbsoluteFill>
        <div style={{ ...word, top: 46 }}>VIEW</div>
        <div style={{ ...word, top: 704 }}>IT</div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/** Snaps open, blinks on the snare, and comes back closer. */
const View: React.FC = () => {
  const t = useCurrentFrame();
  const open =
    t < SNARE - 2
      ? tween(t, 0, 6, 0.04, 1)
      : t < SNARE
        ? tween(t, SNARE - 2, SNARE, 1, 0.2, Easing.linear)
        : tween(t, SNARE, SNARE + 6, 0.2, 1);
  return <Eye open={open} zoom={t < SNARE ? 5 : 6.2} />;
};

/** What the film does, in three lines. The middle one is the command. */
const LISTING = [
  { text: "while (beat) {", size: 184, y: 84, at: 0 },
  { text: "code(it);", size: 292, y: 340, at: 3 },
  { text: "}", size: 184, y: 806, at: SNARE - 3 },
] as const;
const LISTING_BAR = 400;

const Listing: React.FC<{ t: number; jam?: number; ink?: string }> = ({
  t,
  jam = 0,
  ink = C.inkPrimary,
}) => (
  <>
    {LISTING.map((line, i) => {
      const hero = i === 1;
      if (t < line.at) return null;
      const slide = tween(t, line.at, line.at + 5, i % 2 === 0 ? -900 : 1500, 0);
      return (
        <div
          key={line.text}
          style={{
            position: "absolute",
            left: hero ? -200 : LEFT,
            right: hero ? -200 : undefined,
            top: line.y + (330 - line.y) * jam * 0.5,
            height: hero ? LISTING_BAR : undefined,
            paddingLeft: hero ? LEFT + 200 : 0,
            display: "flex",
            alignItems: "center",
            background: hero ? C.accent : undefined,
            fontFamily: F.mono,
            fontWeight: 700,
            fontSize: line.size,
            lineHeight: 1,
            letterSpacing: "-0.03em",
            whiteSpace: "pre",
            color: hero ? C.bgScreen : ink,
            transform: `translateX(${slide + jam * (i - 1) * -160}px) rotate(${[9, -13, 24][i] * jam}deg)`,
          }}
        >
          {line.text}
          {i === 2 ? (
            <span style={{ width: 96, height: 172, marginLeft: 44, background: C.accent }} />
          ) : null}
        </div>
      );
    })}
  </>
);

const Code: React.FC = () => {
  const t = useCurrentFrame();
  return (
    <Wiper
      axis="diagonal"
      progress={tween(t, 0, 6, 0.15, 1, Easing.linear)}
      dividerColor={C.accent}
      before={<Eye open={1} zoom={6.2} />}
      after={
        <AbsoluteFill style={{ backgroundColor: C.bgScreen }}>
          <Listing t={t} />
        </AbsoluteFill>
      }
    />
  );
};

const JAM_HIT = 4;

/** The listing buckles, something heavy gets wedged in it, and it only shudders. */
const Jam: React.FC = () => {
  const t = useCurrentFrame();
  const wedge = tween(t, 0, JAM_HIT, -1000, 0, FALL);
  const deeper = tween(t, SNARE, SNARE + 3);
  const x = rattle(t, JAM_HIT, 26) + rattle(t, SNARE, 34);
  const hit = t >= JAM_HIT;
  return (
    <AbsoluteFill
      style={{ backgroundColor: hit ? C.inkPrimary : C.bgScreen, overflow: "hidden" }}
    >
      <AbsoluteFill style={{ transform: `translateX(${-x * 0.6}px)` }}>
        <Listing
          t={99}
          jam={tween(t, 0, JAM_HIT, 0, 0.8, FALL) + deeper * 0.35}
          ink={hit ? C.bgScreen : C.inkPrimary}
        />
      </AbsoluteFill>
      <Center>
        <div
          style={{
            background: C.bgScreen,
            padding: "30px 90px 54px",
            transform: `translate(${x}px, ${wedge + deeper * 26}px) rotate(${-7 - deeper * 4}deg) scale(${1 + deeper * 0.08})`,
          }}
        >
          <div style={type(520)}>JAM</div>
        </div>
      </Center>
    </AbsoluteFill>
  );
};

/** One swell shared by UNLOCK and SURF; `s` counts frames from the SURF cut. */
const swell = (x: number, s: number) =>
  720 + 560 * (1 - tween(s, -16, -1)) + Math.sin(x / 280 - s * 0.2) * 92;
const swellSlope = (x: number, s: number) => (Math.cos(x / 280 - s * 0.2) * 92) / 280;

const Swell: React.FC<{ s: number }> = ({ s }) => (
  <Overlay>
    <path
      d={path([
        [-100, H + 100],
        ...Array.from({ length: 107 }, (_, i): Pt => [i * 20 - 100, swell(i * 20 - 100, s)]),
        [W + 100, H + 100],
      ])}
      fill={C.accent}
    />
  </Overlay>
);

/** Pops on the word; the swell that SURF rides is already flooding in underneath it. */
const Unlock: React.FC = () => {
  const t = useCurrentFrame();
  const s = t - (at("surf") - at("unlock"));
  return (
    <AbsoluteFill style={{ backgroundColor: C.bgScreen }}>
      <Padlock
        word="UNLOCK IT"
        size={176}
        lift={tween(t, 0, 4)}
        swing={tween(t, 3, 11, 0, 26) + tween(t, SNARE, SNARE + 7, 0, 16)}
        y={LIFTED_Y - 290 * tween(s, -16, -1)}
        shackle={C.accent}
      />
      <Swell s={s} />
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// SURF · SCROLL · PAUSE · CLICK · CROSS · CRACK · SWITCH · UPDATE
// ---------------------------------------------------------------------------

/** Letter centres (em) for "SURF IT" in Inter Bold, relative to the word's middle. */
const SURF_LETTERS: Array<[string, number]> = [
  ["S", -1.76],
  ["U", -1.06],
  ["R", -0.34],
  ["F", 0.34],
  ["I", 1.18],
  ["T", 1.68],
];

const Surf: React.FC = () => {
  const t = useCurrentFrame();
  const size = 390;
  const ride = tween(t, 0, 28, -40, 50, Easing.linear);
  return (
    <AbsoluteFill style={{ backgroundColor: C.inkPrimary }}>
      {SURF_LETTERS.map(([letter, em], i) => {
        const x = W / 2 + ride + em * size;
        const surface = tween(t, i * 0.7 - 2, i * 0.7 + 5, 210, 0);
        const leap = Math.sin(tween(t, SNARE - 2 + i, SNARE + 8 + i, 0, 1, Easing.linear) * Math.PI);
        return (
          <div
            key={letter}
            style={{
              ...type(size, C.bgScreen),
              letterSpacing: 0,
              position: "absolute",
              left: x,
              top: swell(x, t) - size * 0.86 + surface - leap * 120,
              transformOrigin: "50% 87.5%",
              // Under-rotated: at full slope the letter tops collide in the trough
              transform: `translateX(-50%) rotate(${Math.atan(swellSlope(x, t)) * 0.5 - leap * 0.16}rad)`,
            }}
          >
            {letter}
          </div>
        );
      })}
      <Swell s={t} />
    </AbsoluteFill>
  );
};

const FEED = [
  "SCROLL IT",
  "WRITE IT",
  "CUT IT",
  "PASTE IT",
  "SAVE IT",
  "LOAD IT",
  "PLAY IT",
  "BURN IT",
  "PAUSE IT",
  "CLICK IT",
  "CROSS IT",
] as const;
const PAUSE_ROW = FEED.indexOf("PAUSE IT");
const ROW_H = 330;
const BAR_X = [1500, 1660] as const;
const PAUSE_BARS = BAR_X.map((x) => rectPath(x, H / 2, 96, 270));

/** Feed runs until the word PAUSE hits the brakes: polarity flips and the film freezes. */
const ScrollPause: React.FC = () => {
  const t = useCurrentFrame();
  const stop = at("pause") - at("scroll");
  const paused = t >= stop;
  const run = tween(t, 1, stop, 0, 1, Easing.bezier(0.45, 0, 0.6, 1));
  const pos = PAUSE_ROW * run + (paused ? 0.22 * 0.5 ** ((t - stop) / 1.6) : 0);
  const pump = paused && t >= stop + SNARE ? 0.3 * 0.5 ** ((t - stop - SNARE) / 3) : 0;
  return (
    <AbsoluteFill style={{ backgroundColor: paused ? C.accent : C.bgScreen }}>
      {FEED.map((word, i) => {
        const y = (i - pos) * ROW_H;
        if (Math.abs(y) > H) return null;
        const focused = Math.abs(y) < ROW_H / 2;
        return (
          <div
            key={word}
            style={{
              ...type(TYPED, paused ? C.bgScreen : focused ? C.inkPrimary : C.ruleDivider),
              opacity: paused && !focused ? 0.16 : 1,
              position: "absolute",
              left: LEFT,
              top: (H - TYPED) / 2 + y,
            }}
          >
            {word}
          </div>
        );
      })}
      <Overlay>
        {paused ? (
          PAUSE_BARS.map((d, i) => (
            <path
              key={d}
              d={d}
              fill={C.inkPrimary}
              transform={`translate(${BAR_X[i]} ${H / 2}) scale(1 ${1 + pump}) translate(${-BAR_X[i]} ${-H / 2})`}
            />
          ))
        ) : (
          <>
            <rect x={1564} y={-60} width={32} height={H + 120} fill={C.ruleFrame} />
            <rect x={1540} y={60 + run * (H / 2 - 195)} width={80} height={270} fill={C.accent} />
          </>
        )}
      </Overlay>
    </AbsoluteFill>
  );
};

const CLICKS = [7, SNARE] as const;

const Click: React.FC = () => {
  const t = useCurrentFrame();
  const arrive = tween(t, 0, CLICKS[0] - 1);
  const pressed = CLICKS.some((hit) => t >= hit && t < hit + 3);
  const bloom = tween(t, SNARE + 4, 27, 0, 1, WHIP);
  const w = 1300 + bloom * 900;
  const h = 390 + bloom * 900;
  const squash = `scale(${pressed ? 0.93 : 1})`;
  return (
    <AbsoluteFill style={{ backgroundColor: C.accent }}>
      <Overlay>
        {CLICKS.map((hit) => {
          const p = tween(t, hit, hit + 12);
          if (p <= 0 || p >= 1) return null;
          return (
            <rect
              key={hit}
              x={W / 2 - 650 - p * 230}
              y={H / 2 - 195 - p * 230}
              width={1300 + p * 460}
              height={390 + p * 460}
              rx={195 + p * 230}
              fill="none"
              stroke={C.bgScreen}
              strokeWidth={40 * (1 - p)}
            />
          );
        })}
      </Overlay>
      {t < 5 ? (
        // Both pause bars swell into the same button, so they merge without a seam
        <Overlay>
          {BAR_X.map((x) => (
            <path
              key={x}
              d={rectPath(
                tween(t, 0, 5, x, W / 2),
                H / 2,
                tween(t, 0, 5, 96, 1300),
                tween(t, 0, 5, 270, 390),
                tween(t, 0, 5, 0, 195),
              )}
              fill={C.inkPrimary}
            />
          ))}
        </Overlay>
      ) : (
        <div
          style={{
            position: "absolute",
            left: (W - w) / 2,
            top: (H - h) / 2,
            width: w,
            height: h,
            borderRadius: 195,
            background: pressed ? C.bgScreen : C.inkPrimary,
            transform: squash,
          }}
        />
      )}
      <Center style={{ transform: squash, opacity: t < 3 ? 0 : 1 }}>
        <div style={type(270, pressed ? C.inkPrimary : C.bgScreen)}>CLICK IT</div>
      </Center>
      <Cursor
        x={1490 + (1 - arrive) * 520}
        y={640 + (1 - arrive) * 420}
        press={pressed ? 1 : 0}
      />
    </AbsoluteFill>
  );
};

const X_STROKE = 72;

/** One stroke per snare hit. */
const Cross: React.FC = () => {
  const t = useCurrentFrame();
  const a = tween(t, 1, 5, 0, 1, FALL);
  const b = tween(t, SNARE - 3, SNARE + 1, 0, 1, FALL);
  return (
    <Center style={{ backgroundColor: C.inkPrimary }}>
      <div style={type(370, C.bgScreen)}>CROSS IT</div>
      <Overlay>
        {a > 0 ? (
          <line x1={0} y1={0} x2={W * a} y2={H * a} stroke={C.accent} strokeWidth={X_STROKE} />
        ) : null}
        {b > 0 ? (
          <line x1={W} y1={0} x2={W - W * b} y2={H * b} stroke={C.accent} strokeWidth={X_STROKE} />
        ) : null}
      </Overlay>
    </Center>
  );
};

/** Jagged fracture rays from the point of impact out to the frame edge, sorted by angle. */
const RAYS = (() => {
  const corner = Math.atan2(H, W);
  // The four corners are rays so that every shard polygon closes on the frame edge.
  const angles = [
    corner, Math.PI - corner, Math.PI + corner, 2 * Math.PI - corner,
    0.12, 1.25, 1.95, 3.0, 4.45, 5.05,
  ].sort((p, q) => p - q);
  return angles.map((a, i) => {
    const reach = Math.min(
      W / 2 / Math.max(1e-6, Math.abs(Math.cos(a))),
      H / 2 / Math.max(1e-6, Math.abs(Math.sin(a))),
    );
    const kink = 0.17 * (i % 2 === 0 ? 1 : -1);
    const point = (r: number, off: number): Pt => [
      W / 2 + Math.cos(a + off) * r * reach,
      H / 2 + Math.sin(a + off) * r * reach,
    ];
    return { a, pts: [point(0.32, kink), point(0.6, -kink * 0.6), point(1, 0)] };
  });
})();

/** Polyline drawn as a filled ribbon whose width changes along its length. */
const ribbon = (pts: Pt[], widths: number[]) => {
  const [first, last] = [pts[0], pts[pts.length - 1]];
  const len = Math.hypot(last[0] - first[0], last[1] - first[1]);
  const n: Pt = [-(last[1] - first[1]) / len, (last[0] - first[0]) / len];
  const side = (sign: number) =>
    pts.map(([x, y], i): Pt => [x + (n[0] * sign * widths[i]) / 2, y + (n[1] * sign * widths[i]) / 2]);
  return path([...side(1), ...side(-1).reverse()]);
};

const SHARDS = RAYS.flatMap((ray, i) => {
  const next = RAYS[(i + 1) % RAYS.length];
  const mid = (ray.a + (next.a > ray.a ? next.a : next.a + Math.PI * 2)) / 2;
  return [
    { mid, inner: true, pts: [[W / 2, H / 2] as Pt, ray.pts[0], ray.pts[1], next.pts[1], next.pts[0]] },
    { mid, inner: false, pts: [ray.pts[1], ray.pts[2], next.pts[2], next.pts[1]] },
  ];
});

const FRACTURES = RAYS.flatMap((ray, i) => [
  ribbon([[W / 2, H / 2], ...ray.pts], [20, 34, 22, 30]),
  ribbon([ray.pts[1], RAYS[(i + 1) % RAYS.length].pts[1]], [20, 14]),
]);

/** The X, already in pieces: chunks sit exactly on the strokes at age 0, then fly off. */
const XDebris: React.FC<{ t: number }> = ({ t }) => {
  if (t >= 9) return null;
  const corner = Math.atan2(H, W);
  const reach = Math.hypot(W, H) / 2;
  const n = 7;
  return (
    <Overlay>
      {[corner, Math.PI - corner, Math.PI + corner, 2 * Math.PI - corner].flatMap((a, arm) =>
        Array.from({ length: n }, (_, i) => {
          const r = ((i + 0.5) / n) * reach + t * (70 + random(`x-v-${arm}-${i}`) * 90);
          const deg = (a * 180) / Math.PI + (random(`x-r-${arm}-${i}`) - 0.5) * 44 * t;
          return (
            <rect
              key={`${arm}-${i}`}
              x={-reach / n / 2}
              y={-X_STROKE / 2}
              width={reach / n + 1}
              height={X_STROKE}
              fill={C.accent}
              transform={`translate(${W / 2 + Math.cos(a) * r} ${H / 2 + Math.sin(a) * r}) rotate(${deg}) scale(${1 - t / 9})`}
            />
          );
        }),
      )}
    </Overlay>
  );
};

const Crack: React.FC = () => {
  const t = useCurrentFrame();
  const reach = tween(t, 0, 4, 260, 1150, Easing.linear);
  const sheet = (
    <Center style={{ backgroundColor: C.inkPrimary }}>
      <div style={type(370, C.accent)}>CRACK IT</div>
      <Overlay style={{ clipPath: `circle(${reach}px at 50% 50%)` }}>
        {FRACTURES.map((d) => (
          <path key={d} d={d} fill={C.bgScreen} />
        ))}
      </Overlay>
    </Center>
  );
  const loose = tween(t, 4, 8, 0, 14);
  const fly = tween(t, SNARE, 27, 0, 1, FALL);
  return (
    <AbsoluteFill>
      {t < 4
        ? sheet
        : SHARDS.map(({ mid, inner, pts }, i) => {
            const push = loose * (inner ? 0.6 : 1.4) + fly * (inner ? 1500 : 1250);
            const spin = (random(`spin-${i}`) - 0.5) * (4 * (loose / 14) + 90 * fly);
            return (
              <AbsoluteFill
                key={i}
                style={{
                  clipPath: poly(pts),
                  transformOrigin: `${W / 2 + Math.cos(mid) * (inner ? 280 : 640)}px ${
                    H / 2 + Math.sin(mid) * (inner ? 160 : 400)
                  }px`,
                  transform: `translate(${Math.cos(mid) * push}px, ${Math.sin(mid) * push}px) rotate(${spin}deg)`,
                }}
              >
                {sheet}
              </AbsoluteFill>
            );
          })}
      <XDebris t={t} />
    </AbsoluteFill>
  );
};

/** Lockup complete here; nothing on screen changes again until `FADE`. */
const SETTLED = 929;
const FADE = { from: 1030, to: 1040 };

const TOGGLE = { w: 250, h: 136 };
const PILL = { cy: 800, w: 640, h: 148 };

/**
 * Sits behind the shards unlit. SWITCH turns it on and the switch opens onto its command; on UPDATE
 * the knob wipes across "UPDATE IT" and snaps home, leaving the address. Runs on film time: it
 * outlives its commands.
 */
const EndCard: React.FC = () => {
  const frame = useCurrentFrame() + at("crack");
  const on = at("switch");
  const lock = at("update");
  const thrown = tween(frame, on, on + 4, 0, 1, FALL);
  const lit = frame >= on + 4;
  const grow = tween(frame, on + 4, on + 13);
  const w = TOGGLE.w + (PILL.w - TOGGLE.w) * grow;
  const h = TOGGLE.h + (PILL.h - TOGGLE.h) * grow;
  const covered = lock + 2;
  const stretch =
    frame < covered
      ? tween(frame, lock - 1, covered, 0, 1, Easing.linear)
      : tween(frame, covered, SETTLED, 1, 0);
  const knob = h - 24;
  const travel = thrown * (w - h);
  const reach = travel * stretch;
  /** Pill's left edge relative to its open position: keeps the label still while the pill opens. */
  const inset = (PILL.w - w) / 2;
  const punch = frame < lock ? 1 : tween(frame, lock, SETTLED, 1.07, 1);
  return (
    <AbsoluteFill style={{ backgroundColor: C.bgScreen }}>
      {lit ? (
        <div
          style={{
            position: "absolute",
            left: 160,
            right: 160,
            top: 470,
            height: 760,
            background: STUDIO_NOIR.gradients.stageGlow,
          }}
        />
      ) : null}
      <div
        style={{
          ...type(290, lit ? C.inkPrimary : C.ruleFrame),
          position: "absolute",
          left: 0,
          right: 0,
          top: 172,
          textAlign: "center",
        }}
      >
        gl00m studio
      </div>
      <div
        style={{
          fontFamily: F.sans,
          fontWeight: 400,
          fontSize: 58,
          lineHeight: 1,
          letterSpacing: "-0.02em",
          position: "absolute",
          left: 0,
          right: 0,
          top: 574,
          textAlign: "center",
          color: lit ? C.inkBright : C.ruleFrame,
        }}
      >
        Videos directed by coding agents. Zero After Effects.
      </div>
      <div
        style={{
          position: "absolute",
          left: (W - w) / 2,
          top: PILL.cy - h / 2,
          width: w,
          height: h,
          borderRadius: h / 2,
          overflow: "hidden",
          background: lit ? C.accent : C.ruleDivider,
          transform: `scale(${punch})`,
        }}
      >
        {grow > 0 ? (
          <div
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              width: h / 2 + travel,
              height: h,
              overflow: "hidden",
            }}
          >
            <div
              style={{
                ...type(88, C.bgScreen),
                position: "absolute",
                left: 12 - inset,
                top: 0,
                width: PILL.w - PILL.h,
                height: h,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              {frame < covered ? "UPDATE IT" : "gl00m.dev"}
            </div>
          </div>
        ) : null}
        <div
          style={{
            position: "absolute",
            left: 12 + travel - reach,
            top: 12,
            width: knob + reach,
            height: knob,
            borderRadius: knob / 2,
            background: lit ? C.inkPrimary : C.inkMuted,
          }}
        />
      </div>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// Film
// ---------------------------------------------------------------------------

export const StudioDropOpusV2: React.FC = () => {
  useStudioNoirFonts();
  const frame = useCurrentFrame();
  const black = tween(frame, FADE.from, FADE.to, 0, 1, Easing.linear);
  return (
    <AbsoluteFill style={{ backgroundColor: C.bgScreen, overflow: "hidden" }}>
      <Audio src={staticFile("audio/studio_drop_v2.wav")} volume={1.0} />

      {frame < at("crack") ? (
        <DitherBg
          preset="bayerWarp"
          seed="studio-drop-opus"
          colorBack={C.bgScreen}
          colorFront={C.ditherFront}
          motionSpeed={0.35}
          vignette={0.6}
        />
      ) : null}

      <Sequence name="erase" durationInFrames={at("write")}>
        <Erase />
      </Sequence>
      <Shot from="write" until="cut"><Write /></Shot>
      <Shot from="cut" until="paste"><Cut /></Shot>
      <Shot from="paste" until="save"><Paste /></Shot>
      <Shot from="save" until="load"><Save /></Shot>
      <Shot from="load" until="check"><Load /></Shot>
      <Shot from="check" until="quick"><Check /></Shot>
      <Shot from="quick" until="rewrite"><Quick /></Shot>
      <Shot from="rewrite" until="plug"><Rewrite /></Shot>

      <Shot from="plug" until="play"><Plug /></Shot>
      <Shot from="play" until="burn"><Play /></Shot>
      <Shot from="burn" until="rip"><Burn /></Shot>
      <Shot from="rip" until="drag"><Rip /></Shot>
      <Shot from="drag" until="zip"><DragDrop /></Shot>
      <Shot from="zip" until="unzip"><Zip /></Shot>

      {/* Outside the gear: the lockup must not move */}
      <Shot from="crack"><EndCard /></Shot>

      <Gear>
        <Shot from="unzip" until="lock"><Unzip /></Shot>
        <Shot from="lock" until="fill"><Lock /></Shot>
        <Shot from="fill" until="call"><Fill /></Shot>
        <Shot from="call" until="find"><Call /></Shot>
        <Shot from="find" until="view"><Find /></Shot>
        <Shot from="view" until="code"><View /></Shot>
        <Shot from="code" until="jam"><Code /></Shot>
        <Shot from="jam" until="unlock"><Jam /></Shot>
        <Shot from="unlock" until="surf"><Unlock /></Shot>
        <Shot from="surf" until="scroll"><Surf /></Shot>
        <Shot from="scroll" until="click"><ScrollPause /></Shot>
        <Shot from="click" until="cross"><Click /></Shot>
        <Shot from="cross" until="crack"><Cross /></Shot>
        <Shot from="crack" until="switch"><Crack /></Shot>
      </Gear>

      <AbsoluteFill style={{ backgroundColor: "#000000", opacity: black }} />
    </AbsoluteFill>
  );
};
