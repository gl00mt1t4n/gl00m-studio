import { DEFAULT_THEME } from "../../lib/theme";
import { BLOOD_PROOF as C } from "./palette";
import {
  BEATS, CARET, CUE, CUT_ANGLE, FPS, type Flare, H, STRIP, W, inOut, mix, out, ramp, slam, starAt, stripFrame,
} from "./choreo";
import proof from "./proof.json";
import { hash } from "./world";

/** Solid ink laid over the print pass at full resolution: strokes, blades, type and the lockup. */
type Ctx = CanvasRenderingContext2D;

const mono = (px: number, weight = 500) => `${weight} ${px}px ${DEFAULT_THEME.fontMono}`;
const sans = (px: number, weight = 700) => `${weight} ${px}px ${DEFAULT_THEME.fontSans}`;

// ── lockup ──────────────────────────────────────────────────────────────────────────────────────

const MARK_PX = 450;
const TRACK = -0.02 * MARK_PX;
const BASE = 575;

export interface Lockup {
  glyphs: Array<{ char: string; x: number }>;
  left: number;
  right: number;
  zeros: Array<{ x: number; y: number; w: number; h: number }>;
}

export function measureLockup(ctx: Ctx): Lockup {
  ctx.font = sans(MARK_PX);
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  let x = 0;
  const glyphs = [..."gl00m"].map((char) => {
    const m = ctx.measureText(char);
    const g = { char, x, l: x - m.actualBoundingBoxLeft, r: x + m.actualBoundingBoxRight, up: m.actualBoundingBoxAscent, down: m.actualBoundingBoxDescent };
    x += m.width + TRACK;
    return g;
  });
  const dx = W / 2 - (glyphs[0].l + glyphs[4].r) / 2;
  return {
    glyphs: glyphs.map((g) => ({ char: g.char, x: g.x + dx })),
    left: glyphs[0].l + dx,
    right: glyphs[4].r + dx,
    zeros: [glyphs[2], glyphs[3]].map((g) => ({
      x: (g.l + g.r) / 2 + dx, y: BASE + (g.down - g.up) / 2, w: g.r - g.l, h: g.up + g.down,
    })),
  };
}

export function zeroFlares(f: number, lockup: Lockup): Flare[] {
  if (f < CUE.crack + 6) return [];
  const t = ramp(f, CUE.crack + 6, CUE.switch, out) * 0.55 + ramp(f, CUE.switch, CUE.hold - 4, inOut) * 0.45;
  return lockup.zeros.map((z) => ({ x: z.x, y: z.y, size: 400 * t, power: 0.52 }));
}

// ── lyric actions ───────────────────────────────────────────────────────────────────────────────

function erase(ctx: Ctx, f: number) {
  const pts: Array<[number, number]> = [[-260, 200], [2180, 90], [-260, 560], [2180, 500], [-260, 960], [2180, 920]];
  const t = ramp(f, 2, 35, inOut) * (pts.length - 1);
  if (t > 0 && f < 36) {
    ctx.strokeStyle = C.ink;
    ctx.lineCap = "butt";
    ctx.lineJoin = "round";
    for (let k = 0; k < 7; k++) {
      // Bristle passes: staggered ends leave a torn edge instead of a clean cap.
      const reach = Math.max(0, t - hash(k + 40) * 0.09);
      const oy = (k - 3) * 62;
      ctx.lineWidth = 74;
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1] + oy);
      for (let i = 0; i < pts.length - 1 && reach > i; i++) {
        const u = Math.min(1, reach - i);
        ctx.lineTo(mix(pts[i][0], pts[i + 1][0], u), mix(pts[i][1], pts[i + 1][1], u) + oy);
      }
      ctx.stroke();
    }
  }
  ctx.fillStyle = C.paper;
  for (let i = 0; i < 90; i++) {
    const born = 4 + hash(i + 300) * 28;
    const age = f - born;
    if (age < 0) continue;
    const x = hash(i + 500) * W + (hash(i + 600) - 0.5) * age * 9;
    const y = hash(i + 700) * H * 0.8 + age * age * 0.32 - age * 3;
    const s = 3 * (1 + Math.floor(hash(i + 800) * 4));
    ctx.fillRect(Math.round(x / 3) * 3, Math.round(y / 3) * 3, s, 3);
  }
}

const R = 389;
/** Point on the four-point star, starting at the top and running clockwise. */
const starPoint = (t: number, r = R): [number, number] => {
  const a = t * Math.PI * 2 - Math.PI / 2;
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [960 + Math.sign(c) * c ** 4 * r, 540 + Math.sign(s) * s ** 4 * r];
};

function write(ctx: Ctx, f: number) {
  const t = ramp(f, CUE.write - 1, CUE.write + 12, inOut);
  const n = 260;
  const last = Math.floor(n * t * 1.03);
  ctx.strokeStyle = C.ink;
  ctx.lineCap = "round";
  for (let i = 0; i < last; i++) {
    const [x0, y0] = starPoint(i / n);
    const [x1, y1] = starPoint((i + 1) / n);
    const load = 1 - (i / n) * 0.55;
    ctx.lineWidth = (13 + 20 * Math.sin((i / n) * Math.PI * 4) ** 2) * load + 6 * hash(i >> 2);
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  }
  const fill = ramp(f, CUE.write + 9, CUE.cut - 1);
  if (fill > 0) {
    ctx.save();
    ctx.beginPath();
    for (let i = 0; i <= n; i++) ctx.lineTo(...starPoint(i / n));
    ctx.clip();
    ctx.lineWidth = 5.5;
    for (let d = -R; d < -R + 2 * R * fill; d += 13) {
      ctx.beginPath();
      ctx.moveTo(960 + d - 300, 540 + 300);
      ctx.lineTo(960 + d + 300, 540 - 300);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function cut(ctx: Ctx, f: number) {
  const reach = ramp(f, CUE.cut - 1, CUE.cut + 2) * 1300;
  const thick = mix(30, 9, ramp(f, CUE.cut + 1, CUE.cut + 9, out));
  ctx.save();
  ctx.translate(960, 540);
  ctx.rotate(CUT_ANGLE + Math.PI / 2);
  ctx.fillStyle = C.vermilion;
  ctx.beginPath();
  ctx.moveTo(-1300, 0);
  ctx.lineTo(-200, -thick * 0.7);
  ctx.lineTo(-1300 + 2 * reach, 0);
  ctx.lineTo(260, thick);
  ctx.closePath();
  ctx.fill();
  const age = f - CUE.cut;
  for (let i = 0; i < 46; i++) {
    const side = hash(i + 41) > 0.5 ? 1 : -1;
    const fly = out(Math.min(1, age / 16));
    const x = (hash(i + 11) - 0.5) * 1500 + (hash(i + 21) - 0.3) * 260 * fly;
    const y = side * (6 + hash(i + 31) ** 3 * 230 * fly);
    const r = 2 + hash(i + 51) ** 4 * 17;
    ctx.beginPath();
    ctx.ellipse(x, y, r * (1 + 1.4 * (1 - fly)), r, side * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function stamps(ctx: Ctx, f: number, at: Array<[number, number, number]>) {
  ctx.strokeStyle = C.paper;
  ctx.lineWidth = 2;
  ctx.setLineDash([3, 9]);
  at.forEach(([x, y], i) => {
    const t = ramp(f, CUE.paste + i * 2.1 + 4, CUE.paste + i * 2.1 + 10, out);
    if (t <= 0) return;
    const [px, py] = i ? at[i - 1] : [960, 540];
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(mix(px, x, t), mix(py, y, t));
    ctx.stroke();
  });
  ctx.setLineDash([]);
}

function save(ctx: Ctx, f: number) {
  // Plate margin, keyline, registration marks.
  const M = 84;
  ctx.fillStyle = C.paper;
  ctx.fillRect(0, 0, W, M);
  ctx.fillRect(0, H - M, W, M);
  ctx.fillRect(0, 0, M, H);
  ctx.fillRect(W - M, 0, M, H);
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 6;
  ctx.strokeRect(M, M, W - 2 * M, H - 2 * M);
  ctx.strokeStyle = C.vermilion;
  ctx.lineWidth = 4;
  for (const [x, y] of [[42, 42], [W - 42, 42], [42, H - 42], [W - 42, H - 42]]) {
    ctx.beginPath();
    ctx.arc(x, y, 14, 0, Math.PI * 2);
    ctx.moveTo(x - 26, y);
    ctx.lineTo(x + 26, y);
    ctx.moveTo(x, y - 26);
    ctx.lineTo(x, y + 26);
    ctx.stroke();
  }
  ctx.fillStyle = C.ink;
  ctx.font = mono(34, 600);
  ctx.fillText("frame_0128.png", M + 20, H - 30);
  const shut = 1 - ramp(f, CUE.save, CUE.save + 6, inOut);
  if (shut > 0) {
    ctx.fillRect(0, 0, W, (H / 2) * shut);
    ctx.fillRect(0, H - (H / 2) * shut, W, (H / 2) * shut);
  }
}

function terminal(ctx: Ctx, f: number) {
  const first = "$ pnpm render StudioDropArsenal";
  const second = "$ pnpm render StudioDropOneLight";
  const keep = "$ pnpm render StudioDrop".length;
  let text = first.slice(0, Math.floor(ramp(f, CUE.quick, CUE.rewrite - 3) * first.length));
  if (f >= CUE.rewrite) {
    const back = Math.round(ramp(f, CUE.rewrite, CUE.rewrite + 3) * (first.length - keep));
    text = first.slice(0, first.length - back);
    if (f >= CUE.rewrite + 3) text = second.slice(0, keep + Math.ceil(ramp(f, CUE.rewrite + 3, CUE.launch - 3) * (second.length - keep)));
  }
  ctx.font = mono(72, 600);
  const adv = ctx.measureText("0").width;
  const x0 = CARET[0] - 14 - adv * second.length;
  ctx.fillStyle = C.paper;
  ctx.fillText(text, x0, 566);
  ctx.fillStyle = C.vermilion;
  ctx.fillRect(x0 + adv * text.length + 8, 500, 38, 84);
}

/** The beat the star is on, read out of the beat map as it is passed. */
function beatReadout(ctx: Ctx, f: number) {
  const k = BEATS.beats.filter((b) => Math.round(b * FPS) <= f).length - 1;
  ctx.textAlign = "center";
  ctx.fillStyle = C.paper;
  ctx.font = mono(38, 600);
  ctx.fillText(`beats[${k}]`, 960, 118);
  ctx.fillStyle = C.highlight;
  ctx.font = sans(150);
  ctx.fillText(`${BEATS.beats[k].toFixed(3)}s`, 960, 262);
  ctx.textAlign = "left";
}

/** Which frame of the earlier render the searchlight is on, until it reaches the ones that are not there. */
function stripReadout(ctx: Ctx, f: number) {
  const at = stripFrame(starAt(f)[0]);
  const found = at >= STRIP.blankFrom;
  const [from, to] = proof.critic[0].blank[0];
  ctx.textAlign = "center";
  ctx.fillStyle = C.paper;
  ctx.font = mono(38, 600);
  ctx.fillText(found ? "Pass 1, blank_stretches" : "Pass 1, frame", 960, 846);
  ctx.fillStyle = found ? C.vermilion : C.highlight;
  ctx.font = sans(150);
  ctx.fillText(found ? `${from.toFixed(2)}–${to.toFixed(2)}s` : String(at), 960, 986);
  ctx.textAlign = "left";
}

// ── the light becomes the name ──────────────────────────────────────────────────────────────────

function zero(ctx: Ctx, x: number, y: number, w: number, h: number, open: number, scale = 1) {
  const stem = w * 0.262;
  ctx.beginPath();
  ctx.roundRect(x - (w / 2) * scale, y - (h / 2) * scale, w * scale, h * scale, (w / 2) * scale * mix(0.12, 1, open));
  if (open > 0) {
    const iw = (w - 2 * stem) * open * scale;
    const ih = (h - 1.75 * stem) * open * scale;
    ctx.roundRect(x - iw / 2, y - ih / 2, iw, ih, iw / 2);
  }
  ctx.fill("evenodd");
}

function finale(ctx: Ctx, f: number, lock: Lockup, page: CanvasImageSource | null) {
  if (f >= CUE.crack) {
    // The daylight page itself tears along a crack and falls out of frame.
    const t = ramp(f, CUE.crack + 2, CUE.crack + 24, slam);
    if (t < 1) {
      const edge = Array.from({ length: 33 }, (_, i) => [i * 60, 540 + (hash(i + 900) - 0.5) * 150 + (i - 16) * 9]);
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(0, side * (4 + t * 760));
        ctx.rotate(side * t * 0.05);
        ctx.fillStyle = C.paper;
        ctx.beginPath();
        ctx.moveTo(-200, side * 1400 + 540);
        ctx.lineTo(-200, edge[0][1]);
        for (const [x, y] of edge) ctx.lineTo(x, y);
        ctx.lineTo(2120, edge[32][1]);
        ctx.lineTo(2120, side * 1400 + 540);
        ctx.fill();
        if (page) {
          ctx.clip();
          ctx.drawImage(page, 0, 0);
        }
        ctx.restore();
      }
    }
  }

  const grow = ramp(f, CUE.pause, CUE.pause + 7, out);
  const open = ramp(f, CUE.click, CUE.click + 10, out);
  const swap = ramp(f, CUE.cross, CUE.cross + 18, inOut);
  const settled = f >= CUE.switch;
  ctx.fillStyle = C.vermilion;
  if (!settled) {
    lock.zeros.forEach((z, i) => {
      const other = lock.zeros[1 - i];
      const arc = Math.sin(swap * Math.PI) * (i ? -1 : 1);
      zero(ctx, mix(z.x, other.x, swap), z.y + arc * 60, mix(z.w * 0.52, z.w, open), z.h * grow, open, 1 + arc * 0.22);
    });
  }
  const ring = ramp(f, CUE.click, CUE.click + 20, out);
  if (ring > 0 && ring < 1) {
    ctx.strokeStyle = C.ink;
    ctx.lineWidth = 16 * (1 - ring);
    ctx.beginPath();
    ctx.arc(960, lock.zeros[0].y, 220 + ring * 620, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (!settled) return;

  ctx.font = sans(MARK_PX);
  lock.glyphs.forEach(({ char, x }, i) => {
    const lit = char === "0";
    const at = CUE.switch + Math.abs(i - 2.5) * 3 - 4;
    const t = lit ? 1 : ramp(f, at, at + 9, out);
    if (t <= 0) return;
    ctx.fillStyle = lit ? C.vermilion : C.highlight;
    ctx.fillText(char, x + (1 - t) * (i < 2 ? -900 : 900), BASE);
  });

  ctx.fillStyle = C.highlight;
  ctx.font = sans(124, 600);
  const word = "studio";
  ctx.fillText(word.slice(0, Math.floor(ramp(f, CUE.update, CUE.update + 14) * word.length)), lock.left - 6, 815);
  ctx.font = mono(66, 600);
  const url = "gl00m.dev";
  const shown = Math.floor(ramp(f, CUE.update + 8, CUE.hold - 4) * url.length);
  ctx.fillText(url.slice(0, shown), lock.right - ctx.measureText(url).width, 815);
}

/** `page` is the daylight drawing on the last frame before the crack. */
export function drawOver(
  ctx: Ctx, f: number, lockup: Lockup, constellation: Array<[number, number, number]>, page: CanvasImageSource | null,
) {
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  if (f < CUE.write) erase(ctx, f);
  else if (f < CUE.cut) write(ctx, f);
  else if (f < CUE.paste) cut(ctx, f);
  else if (f < CUE.save) stamps(ctx, f, constellation);
  else if (f < CUE.load) save(ctx, f);
  else if (f >= CUE.quick && f < CUE.launch) terminal(ctx, f);
  else if (f >= 372 && f < CUE.unzip) beatReadout(ctx, f);
  else if (f >= CUE.find && f < 616) stripReadout(ctx, f);
  else if (f >= CUE.pause) finale(ctx, f, lockup, page);
}
