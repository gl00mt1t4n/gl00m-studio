import { Easing } from "remotion";
import beatsRaw from "../../../public/audio/studio_drop_v2.beats.json";
import { type BeatMap, beatDecay, onsetDecay } from "../../lib/beats";
import { GAP_X, Z, hash, type Vec3 } from "./world";

export const FPS = 60;
export const DURATION = 1050;
export const W = 1920;
export const H = 1080;
export const BEATS = beatsRaw as BeatMap;

/** Frame cues aligned via scripts/lyrics.py (inlined so the showcase builds without local audio). */
export const CUE = {
  write: 53,
  cut: 71,
  paste: 98,
  save: 128,
  load: 152,
  check: 182,
  quick: 214,
  rewrite: 229,
  launch: Math.round(BEATS.drops[1] * FPS),
  rip: 352,
  unzip: 456,
  lock: 504,
  snare: Math.round(BEATS.drops[2] * FPS),
  fill: 523,
  call: 565,
  find: 581,
  view: 605,
  code: 649,
  jam: 671,
  unlock: 684,
  day: 701,
  surf: 728,
  scroll: 752,
  pause: 785,
  click: 808,
  cross: 844,
  crack: 865,
  switch: 901,
  update: 911,
  /** Every pixel is identical from here to the last frame. */
  hold: 938,
} as const;

type Ease = (t: number) => number;
/** Exponential settle that truly lands: Easing.exp alone stops at 0.999. */
export const out: Ease = (t) => (t >= 1 ? 1 : 1 - 2 ** (-10 * t));
export const inOut: Ease = Easing.inOut(Easing.cubic);
export const whip: Ease = Easing.bezier(0.8, 0, 0.12, 1);
export const slam: Ease = Easing.in(Easing.cubic);
export const lin: Ease = (t) => t;

export const ramp = (f: number, a: number, b: number, ease: Ease = lin) =>
  ease(Math.min(1, Math.max(0, (f - a) / (b - a))));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;

type Key<T> = [frame: number, value: T, ease?: Ease];

/** Keyframe track; each key's ease shapes the move that arrives at it. */
export function track(keys: Key<Vec3>[], f: number): Vec3;
export function track(keys: Key<number>[], f: number): number;
export function track(keys: Key<number | Vec3>[], f: number): number | Vec3 {
  let i = 0;
  while (i < keys.length - 1 && f >= keys[i + 1][0]) i++;
  const [fa, a] = keys[i];
  const next = keys[i + 1];
  if (!next || f <= fa) return a;
  const [fb, b, ease = inOut] = next;
  const t = ramp(f, fa, fb, ease);
  return Array.isArray(a) && Array.isArray(b)
    ? [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]
    : mix(a as number, b as number, t);
}

/** Depth of the star over the energy canyon: one frame of film is 1.4 units of ground. */
export const canyonZ = (f: number) => Z.canyon - (f - 366) * 1.4;
const canyon = (f: number): Vec3 => [Math.sin(f / 9) * 1.6, 0.6, canyonZ(f)];

// proof:start
export function starAt(f: number): Vec3 {
  if (f < CUE.launch) return [0, 0, 3];
  if (f < CUE.rip) return track(CODE_PATH, f);
  if (f < CUE.unzip) return canyon(f);
  if (f < CUE.lock) return track(ZIP_PATH, f);
  return track(LATE_PATH, f);
}
// proof:end

const CODE_PATH: Key<Vec3>[] = [
  [CUE.launch, [0, 0, 3]],
  [277, [-9, 6.7, Z.code + 7], Easing.bezier(0.5, 0, 0.1, 1)],
  [307, [11, 5.4, Z.code + 6.5]],
  [329, [12.8, 1.5, Z.code + 6.5]],
  [346, [11.5, -4.5, Z.code + 7]],
  [CUE.rip, [0, 0, Z.code + 3], slam],
];
const ZIP_PATH: Key<Vec3>[] = [
  [CUE.unzip, [0, 0, canyonZ(CUE.unzip)]],
  [462, [0, -10, Z.zip + 4], out],
  [497, [0, 9.5, Z.zip + 4], lin],
  [CUE.lock, [0, 4, Z.zip - 4], slam],
];
const LATE_PATH: Key<Vec3>[] = [
  [CUE.lock, [0, 4, Z.zip - 4]],
  [CUE.snare, [-10, 6, Z.pair + 6], out],
  [CUE.fill, [-10.5, 2, Z.pair + 7]],
  [552, [10, -1, Z.pair + 7]],
  [CUE.call, [0, 0, Z.pair + 1], slam],
  [573, [-4, 5, Z.strip + 34], out],
  [CUE.find, [-30, 11, Z.strip + 9]],
  [600, [GAP_X, 8.4, Z.strip + 6], Easing.bezier(0.45, 0, 0.12, 1)],
  [CUE.view + 6, [GAP_X, 7.6, Z.strip + 6], lin],
  [620, [GAP_X, 0, Z.strip + 2], slam],
  [630, [GAP_X + 4.5, 1.9, Z.strip + 6], out],
  [640, [GAP_X + 4.2, 1.8, Z.strip + 6], lin],
  [CUE.code - 1, [GAP_X, 0, Z.strip + 2], slam],
  [CUE.code, [0, 0, Z.vista + 14]],
  [CUE.day, [0, 0, Z.vista + 14]],
  [CUE.surf, [0, 0, Z.surf + 14], whip],
];

/** The strip: one fin per frame of an earlier render, laid left to right in film order. */
export const STRIP = { pitch: 0.13, blankFrom: 1042 } as const;
export const stripX = (i: number) => GAP_X + (i - 1045.5) * STRIP.pitch;
export const stripFrame = (x: number) =>
  Math.max(0, Math.min(STRIP.blankFrom, Math.round((x - GAP_X) / STRIP.pitch + 1045.5)));

/** Frames on which another four digits of the hash hit the sheet: "fill", then the onsets after it. */
export const STAMPS = [CUE.fill, 529, 542, 550] as const;

/** Camera position + look-at target. Shots hold a slow drift; travel happens in whips between them. */
const CAM_POS: Key<Vec3>[] = [
  [0, [0, 0, 30]],
  [CUE.launch, [0, 0, 30]],
  [280, [3.5, -1.5, Z.code + 29], Easing.bezier(0.5, 0, 0.08, 1)],
  [346, [-1.5, 0.6, Z.code + 25.5], lin],
  [372, [1.5, -1.4, canyonZ(372) + 22], whip],
  [CUE.unzip, [-1, -2.6, canyonZ(CUE.unzip) + 20], lin],
  [470, [5, 0, Z.zip + 30], out],
  [498, [-3, 0, Z.zip + 26], lin],
  [CUE.snare, [4, 0, Z.pair + 31], whip],
  [CUE.fill, [2.5, 0, Z.pair + 28], lin],
  [553, [-1.5, -2.4, Z.pair + 19]],
  [CUE.call, [0, 0, Z.pair + 13], slam],
  [574, [1, 0.6, Z.pair - 4], lin],
  [CUE.find, [5, 2, Z.strip + 62], out],
  [601, [GAP_X - 7, 0, Z.strip + 29], Easing.bezier(0.5, 0, 0.15, 1)],
  [609, [GAP_X - 5.5, 0, Z.strip + 26], lin],
  [624, [GAP_X, 0, Z.strip + 13.9], whip],
  [640, [GAP_X, 0, Z.strip + 13.5], lin],
  [CUE.code - 1, [GAP_X, 0, Z.strip + 3], slam],
  [CUE.code, [0, 0, Z.vista + 62]],
  [658, [0, 0, Z.vista + 40], out],
  [CUE.unlock, [0, 0, Z.vista + 47], lin],
  [CUE.day, [0, 0, Z.vista + 44], out],
  [726, [0, 1, Z.surf + 36], whip],
  [CUE.scroll, [16, 1, Z.surf + 34], lin],
  [CUE.pause, [30, 6, Z.surf + 38]],
];
const CAM_LOOK: Key<Vec3>[] = [
  [CUE.launch, [0, 0, 0]],
  [280, [0, 0, Z.code], Easing.bezier(0.5, 0, 0.08, 1)],
  [346, [0, 0, Z.code], lin],
  [372, [0, 3, canyonZ(372) - 18], whip],
  [CUE.unzip, [0, 3.4, canyonZ(CUE.unzip) - 18], lin],
  [470, [0, 0, Z.zip], out],
  [498, [0, 0, Z.zip], lin],
  [CUE.snare, [0, 0, Z.pair], whip],
  [CUE.fill, [0, 0, Z.pair], lin],
  [553, [0, -3, Z.pair]],
  [CUE.call, [0, 0, Z.pair - 10], slam],
  [574, [1, 0, Z.strip], lin],
  [CUE.find, [5, 0, Z.strip], out],
  [601, [GAP_X - 4, 0, Z.strip], Easing.bezier(0.5, 0, 0.15, 1)],
  [609, [GAP_X - 3, 0, Z.strip], lin],
  [624, [GAP_X, 0, Z.strip], whip],
  [CUE.code - 1, [GAP_X, 0, Z.strip - 6], lin],
  [CUE.code, [0, 0, Z.vista]],
  [CUE.day, [0, 0, Z.vista], lin],
  [726, [0, -2, Z.surf], whip],
  [CUE.scroll, [16, -2, Z.surf], lin],
  [CUE.pause, [30, 3, Z.surf]],
];

/** One flare in the post pass, in screen pixels. */
export interface Flare {
  x: number;
  y: number;
  size: number;
  power: number;
  rot?: number;
  half?: -1 | 1;
  body?: number;
  red?: boolean;
  /** Hidden by anything solid in front of it. */
  far?: boolean;
}

export interface Shot {
  cam: Vec3;
  look: Vec3;
  /** World position of the light. */
  star: Vec3;
  range: number;
  power: number;
  world: number;
  day: number;
  cell: number;
  /** Screen position override for the hero flare, else it is projected from `star`. */
  hero: (Omit<Flare, "x" | "y"> & { at?: [number, number]; follow?: number }) | null;
  flares: Flare[];
  cut: [x: number, y: number, angle: number, slide: number] | null;
  band: [offset: number, half: number, angle: number] | null;
  burst: [x: number, y: number, radius: number, amount: number];
  /** Searchlight from the hero flare, straight down: half-angle and strength. */
  beam: [half: number, on: number];
  /** Radius the star has torn through whatever sheet is in front of it. */
  hole: number;
  print: boolean;
  glyph: [x: number, y: number, radius: number, scale: number];
  split: number;
  squeeze: number;
  rip: number;
}

export const CUT_ANGLE = -1.13;

/** Where the pasted halves land. They stay up as the only other points in the night sky. */
export const CONSTELLATION: Array<[x: number, y: number, size: number]> = [
  [530, 250, 78], [1430, 300, 92], [300, 560, 60], [1650, 640, 66], [760, 850, 58],
  [1340, 110, 46], [1180, 880, 74], [150, 300, 40], [1790, 420, 44], [640, 540, 34],
  [1330, 660, 38], [1660, 150, 34],
];

/** Terminal caret position on "rewrite", shared by the type layer and the light. */
export const CARET: [number, number] = [1512, 540];

const twinkle = (f: number, amount: number): Flare[] =>
  CONSTELLATION.map(([x, y, s], i) => ({
    x,
    y,
    size: s * (0.52 + 0.1 * Math.sin(f / 7 + i * 2.4)) * amount,
    power: 0.55,
    far: true,
  }));

/** The whole film as a function of one integer. */
export function direct(frame: number): Shot {
  const f = Math.min(frame, CUE.hold);
  const beat = beatDecay(BEATS, f, FPS, 6);
  const onset = onsetDecay(BEATS, f, FPS, 4);
  const hot = f >= CUE.snare;

  const s: Shot = {
    cam: track(CAM_POS, f),
    look: track(CAM_LOOK, f),
    star: starAt(f),
    range: 34,
    power: 1,
    world: 1,
    day: 0,
    cell: 3,
    hero: { size: 300, power: 1 },
    flares: [],
    cut: null,
    band: null,
    burst: [960, 540, 1, 0],
    beam: [0, 0],
    hole: 0,
    print: false,
    glyph: [960, 540, 0, 1],
    split: 0,
    squeeze: 1,
    rip: 0,
  };

  if (f < CUE.write) {
    // Erase: strokes live in the type layer; here the light itself goes out.
    const gone = ramp(f, 6, 34, inOut);
    s.power = 1 - gone;
    s.hero = { size: mix(330, 120, gone), power: mix(1, 0.34, gone) };
    s.flares = twinkle(f, 1 - ramp(f, 4, 26));
  } else if (f < CUE.cut) {
    s.world = 0;
    s.day = 1;
    s.hero = null;
  } else if (f < CUE.paste) {
    const t = ramp(f, CUE.cut, CUE.cut + 9, out) + ramp(f, CUE.cut + 9, CUE.paste) * 0.35;
    s.world = 0;
    s.day = 1;
    s.cut = [960, 540, CUT_ANGLE, 84 * t];
    s.hero = { size: 470, power: 1, body: 0.86 };
  } else if (f < CUE.save) {
    s.world = 0;
    s.hero = null;
    CONSTELLATION.forEach(([x, y, size], i) => {
      for (const half of [-1, 1] as const) {
        const at = CUE.paste + i * 2.1 + (half > 0 ? 3 : 0);
        if (f < at) continue;
        const hit = ramp(f, at, at + 7, out);
        const gap = (1 - hit) * 60 * half;
        s.flares.push({
          x: x + gap, y, half, size: size * mix(4.2, 1.7, hit), power: 1,
          rot: (hash(i * 3 + 1) - 0.5) * (1 - hit), body: mix(0.7, 0.34, hit),
        });
      }
    });
    s.flares.unshift({ x: 960, y: 540, size: 250, power: 1, body: 0.4, half: 1 });
    if (f >= CUE.paste + 4) s.flares.unshift({ x: 960, y: 540, size: 250, power: 1, body: 0.4, half: -1 });
  } else if (f < CUE.load) {
    s.world = 0;
    s.day = 1;
    s.print = true;
    s.hero = null;
  } else if (f < CUE.check) {
    const steps = [60, 30, 15, 9, 6, 3];
    s.cell = steps[Math.min(steps.length - 1, Math.floor((f - CUE.load) / 4))];
    s.hero = { size: 430, power: 1.1 };
    s.flares = twinkle(f, 1);
  } else if (f < CUE.quick) {
    const t = ramp(f, CUE.check, CUE.quick - 3, inOut);
    s.hero = { size: 430, power: 1.1, body: 0.5 };
    s.flares = twinkle(f, 1);
    s.band = [mix(-1250, 1250, t), 190, 0.24];
  } else if (f < CUE.launch) {
    // Quick, rewrite: the star is typed back down to a caret, and the caret catches.
    const fall = ramp(f, CUE.quick, CUE.quick + 7, out);
    const light = ramp(f, CUE.launch - 5, CUE.launch, slam);
    s.world = 0;
    s.hero = { size: mix(mix(430, 40, fall), 300, light), power: mix(fall < 1 ? 1 : 0, 1.3, light), at: [mix(960, CARET[0], fall), 540] };
    // Nothing twinkles on the line being typed.
    s.flares = twinkle(f, 1).filter(({ x, y }) => Math.abs(y - 540) > 110 || x > 1600);
  } else if (f < CUE.unlock) {
    s.power = 1.12 + 0.3 * onset;
    s.range = f < CUE.rip ? 47 : f < CUE.unzip ? 34 : 40;
    s.hero = { size: (f < CUE.launch + 20 ? mix(300, 230, ramp(f, CUE.launch, CUE.launch + 20, out)) : 230) * (1 + 0.35 * beat), power: 0.8 + 0.4 * onset };
    s.hero.follow = ramp(f, CUE.launch, CUE.launch + 16, inOut);
    s.hero.at = CARET;
    s.flares = twinkle(f, 0.9);
    s.rip = f < 346 ? 0 : ramp(f, 346, 372, slam);
    if (hot) {
      const kick = beat * 0.55;
      s.cam = [s.cam[0] + Math.sin(f * 2.1) * kick * 0.4, s.cam[1] + Math.cos(f * 2.7) * kick * 0.4, s.cam[2] - kick * 1.6];
    }
    if (f >= CUE.call - 3 && f < CUE.code) {
      s.range = track([[562, 40], [573, 95, out], [CUE.find, 90], [592, 34], [616, 30], [630, 34]], f);
      s.beam = [mix(0.2, 0.1, ramp(f, 598, 606, inOut)), ramp(f, CUE.find - 2, CUE.find + 3) * (1 - ramp(f, 614, 620))];
      // Nothing twinkles behind the frame counter.
      if (s.beam[1] > 0) s.flares = s.flares.filter(({ x, y }) => y < 780 || Math.abs(x - 960) > 420);
      s.hole = f < 600 ? (f < CUE.call ? 0 : 1.4 + 8.6 * ramp(f, CUE.call, 572)) : 9 * ramp(f, 641, CUE.code - 1, slam);
    }
    if (f >= CUE.code) {
      const jam = ramp(f, CUE.jam - 2, CUE.unlock - 1, inOut);
      s.glyph = [960, 540, ramp(f, CUE.code, CUE.code + 9, inOut) * 1300, 1.25];
      s.range = 52;
      s.power = 1.35 + 0.4 * onset;
      s.squeeze = mix(1, 0.16, jam);
      s.hero = { size: mix(300, 90, jam), power: mix(1, 0.6, jam) };
      s.flares = twinkle(f, 1 - jam);
    }
  } else if (f < CUE.day) {
    // Unlock: the film's one full-frame starburst.
    const open = ramp(f, CUE.unlock, CUE.unlock + 11, out);
    const fade = ramp(f, 696, CUE.day);
    s.squeeze = mix(0.16, 1, open);
    s.split = 9.5 * open + fade * 3;
    s.range = 62;
    s.power = 0.95;
    s.burst = [960, 540, 1080, mix(0.25, 1.12, open)];
    s.hero = { size: mix(300, 1010, open), power: 1.5 };
    s.flares = twinkle(f, open);
  } else if (f < CUE.crack) {
    // Daylight. The light is now the only colour on the sheet.
    s.day = 1;
    s.split = 12;
    const settle = ramp(f, CUE.day, CUE.surf, inOut);
    const ride = ramp(f, CUE.surf, CUE.scroll + 6);
    const x = mix(960, 960 + Math.sin(ride * Math.PI * 2) * 420, ramp(f, CUE.surf, CUE.surf + 8));
    const y = mix(540, 430 - Math.sin(ride * Math.PI * 4) * 120, settle);
    const back = ramp(f, CUE.scroll + 6, CUE.pause, inOut);
    s.burst = [960, 540, 1080, 1.05 * (1 - ramp(f, CUE.day, CUE.day + 13, inOut))];
    s.hero = f < CUE.pause
      ? { size: mix(560, 380, settle) * (1 + 0.15 * beat), power: 1.1, body: 0.34, red: true, at: [mix(x, 960, back), mix(y, 480, back)] }
      : null;
  } else {
    // The crack lets the night back in; the two zeros are what is left of the light.
    const rise = ramp(f, CUE.crack + 4, CUE.switch, inOut);
    s.cam = [0, 0, Z.end + 30];
    s.look = [0, 0, Z.end];
    s.star = [0, 1.2, Z.end + 4];
    s.range = mix(18, 44, rise);
    s.power = 1.25 * rise;
    s.hero = null;
    s.flares = CONSTELLATION.filter(([x, y]) => y < 215 || x < 260 || x > 1700).map(([x, y, size], i) => ({
      x, y, size: size * 0.55 * ramp(f, CUE.crack + 8 + i * 4, CUE.crack + 20 + i * 4, out), power: 0.55, far: true,
    }));
  }
  return s;
}
