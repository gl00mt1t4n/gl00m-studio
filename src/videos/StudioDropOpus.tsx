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
import beatsRaw from "../../public/audio/studio_drop.beats.json";
import type { BeatMap } from "../lib/beats";
import { rectPath } from "../lib/shapes";
import { STUDIO_NOIR, useStudioNoirFonts } from "../lib/themes/studio_noir";
import { Camera } from "../primitives/Camera";
import { DitherBg } from "../primitives/DitherBg";
import { DitherImage } from "../primitives/DitherImage";
import { ImpactFlash } from "../primitives/ImpactFlash";
import { MorphShape } from "../primitives/MorphShape";
import { Sfx } from "../primitives/Sfx";
import { Wiper } from "../primitives/Wiper";

export const STUDIO_DROP_OPUS_FPS = 60;
export const STUDIO_DROP_OPUS_DURATION = 960;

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

const at = (cmd: Cmd) => Math.round((VOICE_PHASE + CMD[cmd] * STEP) * STUDIO_DROP_OPUS_FPS);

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
  const end = until ? at(until) : STUDIO_DROP_OPUS_DURATION;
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

/** Two dark fabric jaws meshing at y=540 behind the slider. Transparent where still open. */
const Zipper: React.FC<{ slider: number; word: string }> = ({ slider, word }) => {
  const gapAt = (x: number) => {
    const d = Math.max(0, Math.min(1, (x - slider) / 820));
    return 620 * d * d * (3 - 2 * d);
  };
  const xs = Array.from({ length: 81 }, (_, i) => i * 24);
  const top: Pt[] = [[0, -90], ...xs.map((x): Pt => [x, H / 2 - gapAt(x)]), [W, -90]];
  const bottom: Pt[] = [[0, H + 90], ...xs.map((x): Pt => [x, H / 2 + gapAt(x)]), [W, H + 90]];
  return (
    <AbsoluteFill>
      <Overlay>
        <path d={path(top)} fill={C.bgStage} />
        <path d={path(bottom)} fill={C.bgStage} />
      </Overlay>
      <AbsoluteFill style={{ clipPath: `inset(0 ${Math.max(0, W - slider)}px 0 0)` }}>
        <div
          style={{ ...type(380), position: "absolute", left: 0, right: 0, top: 612, textAlign: "center" }}
        >
          {word}
        </div>
      </AbsoluteFill>
      <Overlay>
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
          <rect x={-46} y={-50} width={92} height={100} rx={16} fill={C.accent} />
          <rect x={-150} y={-20} width={130} height={40} rx={20} fill={C.inkPrimary} />
        </g>
      </Overlay>
    </AbsoluteFill>
  );
};

const Zip: React.FC = () => {
  const t = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Slot filled />
      <Card word="DROP IT" />
      <Zipper slider={tween(t, 0, 18, -840, W + 160, Easing.inOut(Easing.quad))} word="ZIP IT" />
    </AbsoluteFill>
  );
};

const Unzip: React.FC = () => {
  const t = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Padlock word="LOCK IT" lift={1} />
      <Zipper slider={tween(t, 6, 27, W + 160, -840, Easing.inOut(Easing.quad))} word="UNZIP IT" />
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// LOCK · FILL · CALL · FIND · VIEW · CODE · JAM · UNLOCK
// ---------------------------------------------------------------------------

const Padlock: React.FC<{ word: string; lift: number; size?: number; y?: number; swing?: number }> = ({
  word,
  lift,
  size = 220,
  y = 0,
  swing = 0,
}) => (
  <AbsoluteFill style={{ transform: `translateY(${y}px)` }}>
    <Overlay>
      <path
        d="M 740 560 L 740 370 A 220 220 0 0 1 1180 370 L 1180 560"
        transform={`translate(0 ${-lift * 130}) rotate(${swing} 1180 560)`}
        fill="none"
        stroke={C.inkMuted}
        strokeWidth={78}
      />
      <rect x={500} y={490} width={920} height={450} fill={C.inkPrimary} />
    </Overlay>
    <div
      style={{
        position: "absolute",
        left: 500,
        top: 490,
        width: 920,
        height: 450,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <div style={type(size, C.bgScreen)}>{word}</div>
    </div>
  </AbsoluteFill>
);

const Lock: React.FC = () => {
  const t = useCurrentFrame();
  const recoil = t < 4 ? 0 : tween(t, 4, 14, 22, 0);
  return <Padlock word="LOCK IT" lift={tween(t, 0, 4, 1, 0, FALL)} y={recoil} />;
};

const Fill: React.FC = () => {
  const t = useCurrentFrame();
  const level = tween(t, 0, 19, H + 60, -80, Easing.inOut(Easing.quad));
  const slosh = tween(t, 0, 19, 60, 14, Easing.linear);
  const surface = Array.from({ length: 49 }, (_, i): Pt => {
    const x = i * 40;
    return [x, level + Math.sin(x / 260 + t * 0.32) * slosh];
  });
  const word = (color: string) => (
    <Center>
      <div style={type(560, color)}>FILL IT</div>
    </Center>
  );
  return (
    <AbsoluteFill style={{ backgroundColor: C.bgScreen }}>
      {word(C.inkPrimary)}
      <AbsoluteFill
        style={{
          clipPath: poly([[0, H], ...surface, [W, H]]),
          backgroundColor: C.accent,
        }}
      >
        {word(C.bgScreen)}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/** "Call it" as in naming it: the tag lands on the paint FILL just poured. */
const Call: React.FC = () => {
  const t = useCurrentFrame();
  return (
    <Center style={{ backgroundColor: C.accent }}>
      <div
        style={{
          width: 1640,
          background: C.bgScreen,
          padding: 14,
          transform: `rotate(-3deg) scale(${tween(t, 0, 5, 1.35, 1, FALL)})`,
        }}
      >
        <div style={{ ...type(120), padding: "26px 44px 40px" }}>CALL IT</div>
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
};

/** Real identifiers from the studio source. */
const SYMBOLS = [
  "beatToFrame", "Camera", "hitStops", "secToFrame", "DitherBg", "bayerWarp", "pulseDecay",
  "MorphShape", "flubber", "separate", "combine", "ImpactFlash", "echoSplit", "shutter",
  "Wiper", "progress", "DitherImage", "halftone", "Sfx", "atFrame", "onsetDecay",
  "starPath", "rectPath", "keyframes", "motionBlur", "beatIntegral", "polygonPath", "drift",
] as const;
const GRID = { cols: 9, rows: 15, cw: 1720, ch: 540, hitCol: 6, hitRow: 4 };
const cellXY = (c: number, r: number): Pt => [
  (c - (GRID.cols - 1) / 2) * GRID.cw,
  (r - (GRID.rows - 1) / 2) * GRID.ch,
];

const Find: React.FC = () => {
  const t = useCurrentFrame();
  const [hx, hy] = cellXY(GRID.hitCol, GRID.hitRow);
  // Hops across two misses, then locks on the match.
  const [sx, sy] = t < 4 ? cellXY(2, 10) : t < 8 ? cellXY(3, 3) : [hx, hy];
  return (
    <Camera
      keyframes={[
        { frame: 0, zoom: 0.135 },
        { frame: 8, zoom: 0.135 },
        { frame: 19, x: hx, y: hy, zoom: 1, ease: "whip" },
      ]}
      motionBlur={0.5}
      backgroundColor={C.bgScreen}
    >
      {Array.from({ length: GRID.cols * GRID.rows }, (_, i) => {
        const c = i % GRID.cols;
        const r = Math.floor(i / GRID.cols);
        const [x, y] = cellXY(c, r);
        const hit = c === GRID.hitCol && r === GRID.hitRow;
        return (
          <div
            key={i}
            style={{
              ...(hit
                ? type(330)
                : {
                    fontFamily: F.mono,
                    fontWeight: 400,
                    fontSize: 220,
                    lineHeight: 1,
                    color: C.inkDim,
                    whiteSpace: "nowrap",
                  }),
              position: "absolute",
              left: W / 2 + x,
              top: H / 2 + y,
              transform: "translate(-50%, -50%)",
            }}
          >
            {hit ? "FIND IT" : SYMBOLS[(i * 5 + r) % SYMBOLS.length]}
          </div>
        );
      })}
      <div
        style={{
          position: "absolute",
          left: W / 2 + sx - 800,
          top: H / 2 + sy - 250,
          width: 1600,
          height: 500,
          border: `22px solid ${C.accent}`,
        }}
      />
    </Camera>
  );
};

const EYE = { x: 1273, y: 343 };

/** Lids part on the plate's own eye. Its source is what CODE shows next. */
const Eye: React.FC<{ open: number }> = ({ open }) => {
  const lid = 1240 * open;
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
            transform: `translate(${W / 2}px, ${H / 2}px) scale(5) translate(${-EYE.x}px, ${-EYE.y}px)`,
          }}
        >
          <BurntPlate />
        </AbsoluteFill>
        <div style={{ ...type(300), position: "absolute", right: W / 2 + 190, top: 390 }}>VIEW</div>
        <div style={{ ...type(300), position: "absolute", left: W / 2 + 190, top: 390 }}>IT</div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

const View: React.FC = () => <Eye open={tween(useCurrentFrame(), 0, 11, 0.12, 1)} />;

/** `Eye` above, abridged to what fits on screen for one beat. */
const SOURCE = [
  "const Eye = ({ open }) => {",
  "  const lid = 1240 * open;",
  '  <AbsoluteFill style={{ clipPath: `path("',
  "    M -80 540 Q 960 ${540 - lid} 2000 540",
  '    Q 960 ${540 + lid} -80 540 Z")` }}>',
  "    <BurntPlate />",
  "    VIEW IT",
  "  </AbsoluteFill>",
] as const;

const CodeLines: React.FC<{ jam?: number }> = ({ jam = 0 }) => (
  <>
    {SOURCE.map((line, i) => {
      const y = 86 + i * 74;
      const heapY = 250 + i * 72;
      return (
        <div
          key={i}
          style={{
            position: "absolute",
            left: LEFT,
            top: y + (heapY - y) * jam,
            fontFamily: F.mono,
            fontWeight: 400,
            fontSize: 54,
            lineHeight: 1,
            whiteSpace: "pre",
            color: line.includes("lid") ? C.accentLink : C.inkBright,
            transformOrigin: "50% 50%",
            transform: `translateX(${random(`heapx-${i}`) * 480 * jam}px) rotate(${
              (i % 2 === 0 ? 1 : -1) * (9 + random(`heapr-${i}`) * 16) * jam
            }deg)`,
          }}
        >
          {line}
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
      progress={tween(t, 0, 11, 0, 1, Easing.inOut(Easing.cubic))}
      dividerColor={C.accent}
      before={<Eye open={1} />}
      after={
        <AbsoluteFill style={{ backgroundColor: C.bgScreen }}>
          <CodeLines />
          <div style={{ ...type(300), position: "absolute", left: LEFT - 12, top: 716 }}>CODE IT</div>
        </AbsoluteFill>
      }
    />
  );
};

/** The listing crumples into itself, gets wedged, and nothing moves. */
const Jam: React.FC = () => {
  const t = useCurrentFrame();
  const wedge = tween(t, 2, 7, -900, 0, FALL);
  return (
    <ImpactFlash atFrame={7} mode="stutter" durationInFrames={6}>
      <AbsoluteFill style={{ backgroundColor: C.bgScreen, overflow: "hidden" }}>
        <CodeLines jam={tween(t, 0, 7, 0, 1, FALL)} />
        <Center>
          <div
            style={{
              background: C.inkPrimary,
              padding: "24px 60px 34px",
              transform: `translateY(${wedge}px) rotate(-7deg)`,
            }}
          >
            <div style={type(360, C.bgScreen)}>JAM</div>
          </div>
        </Center>
      </AbsoluteFill>
    </ImpactFlash>
  );
};

const Unlock: React.FC = () => {
  const t = useCurrentFrame();
  return (
    <Padlock
      word="UNLOCK IT"
      size={158}
      lift={tween(t, 1, 6)}
      swing={tween(t, 5, 15, 0, 24)}
      y={tween(t, 16, 28, 0, 1250, FALL)}
    />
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
  const size = 400;
  const phase = t * 0.13;
  const amp = tween(t, 0, 10, 0, 105);
  const wave = (x: number) => 730 + Math.sin(x / 270 - phase) * amp + tween(t, 0, 8, 420, 0);
  const slope = (x: number) => (Math.cos(x / 270 - phase) * amp) / 270;
  const surface = Array.from({ length: 97 }, (_, i): Pt => [i * 20, wave(i * 20)]);
  const ride = tween(t, 0, 28, -170, 130, Easing.linear);
  return (
    <AbsoluteFill>
      {SURF_LETTERS.map(([letter, em]) => {
        const x = W / 2 + ride + em * size;
        return (
          <div
            key={letter}
            style={{
              ...type(size),
              letterSpacing: 0,
              position: "absolute",
              left: x,
              top: wave(x) - size * 0.875,
              transformOrigin: "50% 87.5%",
              transform: `translateX(-50%) rotate(${Math.atan(slope(x))}rad)`,
            }}
          >
            {letter}
          </div>
        );
      })}
      <Overlay>
        <path d={path([[0, H], ...surface, [W, H]])} fill={C.accent} />
      </Overlay>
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
const PAUSE_BARS = [rectPath(1500, H / 2, 84, 250), rectPath(1660, H / 2, 84, 250)];

/** Feed runs until the word PAUSE, then the film holds absolutely still. */
const ScrollPause: React.FC = () => {
  const t = useCurrentFrame();
  const stop = at("pause") - at("scroll");
  const pos = tween(t, 4, stop, 0, PAUSE_ROW, Easing.inOut(Easing.quad));
  return (
    <AbsoluteFill>
      {FEED.map((word, i) => {
        const y = (i - pos) * ROW_H;
        if (Math.abs(y) > H) return null;
        return (
          <div
            key={word}
            style={{
              ...type(TYPED, Math.abs(y) < ROW_H / 2 ? C.inkPrimary : C.ruleDivider),
              position: "absolute",
              left: LEFT,
              top: (H - TYPED) / 2 + y,
            }}
          >
            {word}
          </div>
        );
      })}
      {t >= stop ? (
        <Overlay>
          {PAUSE_BARS.map((d) => (
            <path key={d} d={d} fill={C.accent} />
          ))}
        </Overlay>
      ) : null}
    </AbsoluteFill>
  );
};

const Click: React.FC = () => {
  const t = useCurrentFrame();
  const hit = 12;
  const arrive = tween(t, 0, hit - 2);
  const press = t >= hit && t < hit + 4 ? 1 : 0;
  const bloom = tween(t, hit + 5, 27, 0, 1, WHIP);
  const w = 1240 + bloom * 900;
  const h = 360 + bloom * 900;
  return (
    <AbsoluteFill>
      {t < 8 ? (
        <MorphShape
          from={PAUSE_BARS}
          to={rectPath(W / 2, H / 2, 1240, 360, 180)}
          progress={tween(t, 0, 8)}
          viewBox={`0 0 ${W} ${H}`}
          fill={C.accent}
          style={{ position: "absolute", inset: 0 }}
        />
      ) : (
        <div
          style={{
            position: "absolute",
            left: (W - w) / 2,
            top: (H - h) / 2,
            width: w,
            height: h,
            borderRadius: 180,
            background: t < hit ? C.accent : C.inkPrimary,
            transform: `scale(${1 - press * 0.05})`,
          }}
        />
      )}
      <Center style={{ transform: `scale(${1 - press * 0.05})`, opacity: t < 5 ? 0 : 1 }}>
        <div style={type(250, C.bgScreen)}>CLICK IT</div>
      </Center>
      <Cursor x={1400 + (1 - arrive) * 520} y={610 + (1 - arrive) * 420} press={press} />
    </AbsoluteFill>
  );
};

const CrossedSheet: React.FC<{ word: string; a?: number; b?: number }> = ({ word, a = 1, b = 1 }) => (
  <Center style={{ backgroundColor: C.inkPrimary }}>
    <div style={type(400, C.bgScreen)}>{word}</div>
    <Overlay>
      {a > 0 ? <line x1={0} y1={0} x2={W * a} y2={H * a} stroke={C.accent} strokeWidth={54} /> : null}
      {b > 0 ? (
        <line x1={W} y1={0} x2={W - W * b} y2={H * b} stroke={C.accent} strokeWidth={54} />
      ) : null}
    </Overlay>
  </Center>
);

const Cross: React.FC = () => {
  const t = useCurrentFrame();
  return (
    <CrossedSheet
      word="CROSS IT"
      a={tween(t, 1, 8, 0, 1, Easing.inOut(Easing.quad))}
      b={tween(t, 10, 17, 0, 1, Easing.inOut(Easing.quad))}
    />
  );
};

/** Fracture rays from the centre of the X: its four arms plus jagged splits between them. */
const RAYS = (() => {
  const corner = Math.atan2(H, W);
  const arms = [corner, Math.PI - corner, Math.PI + corner, 2 * Math.PI - corner];
  const splits = [0.12, 1.25, 1.95, 3.0, 4.45, 5.05];
  return [...arms.map((a) => ({ a, arm: true })), ...splits.map((a) => ({ a, arm: false }))]
    .sort((p, q) => p.a - q.a)
    .map(({ a, arm }, i) => {
      const reach = Math.min(
        W / 2 / Math.max(1e-6, Math.abs(Math.cos(a))),
        H / 2 / Math.max(1e-6, Math.abs(Math.sin(a))),
      );
      const point = (r: number, off: number): Pt => [
        W / 2 + Math.cos(a + off) * r,
        H / 2 + Math.sin(a + off) * r,
      ];
      const kink = arm ? 0 : 0.16 * (random(`kink-${i}`) > 0.5 ? 1 : -1);
      return { a, pts: [point(reach * 0.3, kink), point(reach * 0.62, -kink * 0.6), point(reach, 0)] };
    });
})();

const Crack: React.FC = () => {
  const t = useCurrentFrame();
  const split = 9;
  if (t >= 27) return null;
  const sheet = <CrossedSheet word="CRACK IT" />;
  const fly = tween(t, split, 27, 0, 1, FALL);
  return (
    <AbsoluteFill>
      {RAYS.map((ray, i) => {
        const next = RAYS[(i + 1) % RAYS.length];
        const end = next.a > ray.a ? next.a : next.a + Math.PI * 2;
        const mid = (ray.a + end) / 2;
        // Shards are already loose by a hair on the hit; then they go.
        const push = tween(t, 0, 3, 0, 9) + fly * 1500;
        return (
          <AbsoluteFill
            key={i}
            style={{
              clipPath: poly([[W / 2, H / 2], ...ray.pts, ...[...next.pts].reverse()]),
              transformOrigin: `${W / 2 + Math.cos(mid) * 400}px ${H / 2 + Math.sin(mid) * 300}px`,
              transform: `translate(${Math.cos(mid) * push}px, ${Math.sin(mid) * push}px) rotate(${
                (random(`spin-${i}`) - 0.5) * 70 * fly
              }deg)`,
            }}
          >
            {sheet}
          </AbsoluteFill>
        );
      })}
    </AbsoluteFill>
  );
};

const TOGGLE = { cx: W / 2, cy: 760, w: 260, h: 132 };

/** Sits behind the shards unlit; SWITCH turns it on, UPDATE swaps the switch for the address. */
const EndCard: React.FC = () => {
  const t = useCurrentFrame();
  const tSwitch = t - (at("switch") - at("crack"));
  const tUpdate = t - (at("update") - at("crack"));
  const throwKnob = tween(tSwitch, 0, 4, 0, 1, FALL);
  const lit = tSwitch >= 4;
  const swap = tween(tUpdate, 0, 9);
  const knobX = TOGGLE.cx + (throwKnob - 0.5) * (TOGGLE.w - TOGGLE.h);
  return (
    <AbsoluteFill style={{ backgroundColor: C.bgScreen }}>
      {lit ? (
        <div
          style={{
            position: "absolute",
            left: 160,
            right: 160,
            top: 480,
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
          top: 250,
          textAlign: "center",
        }}
      >
        gl00m studio
      </div>
      <div
        style={{
          fontFamily: F.sans,
          fontWeight: 400,
          fontSize: 62,
          lineHeight: 1,
          letterSpacing: "-0.02em",
          position: "absolute",
          left: 0,
          right: 0,
          top: 578,
          textAlign: "center",
          color: lit ? C.inkBright : C.ruleFrame,
        }}
      >
        Videos directed by coding agents. Zero After Effects.
      </div>
      <MorphShape
        from={rectPath(TOGGLE.cx, TOGGLE.cy, TOGGLE.w, TOGGLE.h, TOGGLE.h / 2)}
        to={rectPath(TOGGLE.cx, TOGGLE.cy + 20, 760, 172, 86)}
        progress={swap}
        viewBox={`0 0 ${W} ${H}`}
        fill={lit ? C.accent : C.ruleDivider}
        style={{ position: "absolute", inset: 0 }}
      />
      {tUpdate < 0 ? (
        <Overlay>
          <circle cx={knobX} cy={TOGGLE.cy} r={TOGGLE.h / 2 - 12} fill={lit ? C.inkPrimary : C.inkMuted} />
        </Overlay>
      ) : null}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: TOGGLE.cy + 20 - 66,
          height: 132,
          overflow: "hidden",
          opacity: tUpdate < 2 ? 0 : 1,
        }}
      >
        <div
          style={{
            ...type(112, C.bgScreen),
            textAlign: "center",
            transform: `translateY(${tween(tUpdate, 2, 11, 130, 0)}px)`,
          }}
        >
          gl00m.dev
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------
// Film
// ---------------------------------------------------------------------------

export const StudioDropOpus: React.FC = () => {
  useStudioNoirFonts();
  return (
    <AbsoluteFill style={{ backgroundColor: C.bgScreen, overflow: "hidden" }}>
      <Audio src={staticFile("audio/studio_drop.wav")} volume={0.88} />

      <DitherBg
        preset="bayerWarp"
        seed="studio-drop-opus"
        colorBack={C.bgScreen}
        colorFront={C.ditherFront}
        motionSpeed={0.35}
        vignette={0.6}
      />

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
      <Shot from="crack"><EndCard /></Shot>
      <Shot from="crack" until="switch"><Crack /></Shot>

      {/* Foley only where something on screen physically makes contact */}
      <Sfx atFrame={at("cut")} name="whoosh" volume={0.3} playbackRate={1.15} />
      <Sfx atFrame={at("save") + 4} name="shutterOld" volume={0.3} />
      <Sfx atFrame={at("plug") + 7} name="uiSwitch" volume={0.3} playbackRate={0.85} />
      <Sfx atFrame={at("rip")} name="pageTurn" volume={0.35} />
      <Sfx atFrame={at("lock") + 4} name="uiSwitch" volume={0.3} />
      <Sfx atFrame={at("click") + 12} name="mouseClick" volume={0.4} />
      <Sfx atFrame={at("switch") + 3} name="uiSwitch" volume={0.35} playbackRate={1.1} />
    </AbsoluteFill>
  );
};
