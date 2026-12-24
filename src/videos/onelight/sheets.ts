import { DEFAULT_THEME } from "../../lib/theme";
import proof from "./proof.json";

/**
 * Proof sheets for the light to find. Channels, not colours: R paper tone, G printed ink, B accent.
 */
const PAPER = "rgb(255,0,0)";
const TYPE = "rgb(255,255,0)";
const MARK = "rgb(255,255,255)";
const mono = (px: number, weight = 600) => `${weight} ${px}px ${DEFAULT_THEME.fontMono}`;
const sans = (px: number, weight = 700) => `${weight} ${px}px ${DEFAULT_THEME.fontSans}`;

function sheet(w: number, h: number, ground = PAPER) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("2D canvas unavailable");
  ctx.fillStyle = ground;
  ctx.fillRect(0, 0, w, h);
  ctx.textBaseline = "alphabetic";
  return { canvas, ctx };
}

const PLATE_COLS = 5;

function plate(ctx: CanvasRenderingContext2D, img: HTMLImageElement, i: number, x: number, y: number, w: number, h: number) {
  const pw = img.width / PLATE_COLS;
  const ph = img.height / 3;
  ctx.drawImage(img, (i % PLATE_COLS) * pw, Math.floor(i / PLATE_COLS) * ph, pw, ph, x, y, w, h);
  ctx.globalCompositeOperation = "multiply";
  ctx.fillStyle = PAPER;
  ctx.fillRect(x, y, w, h);
  ctx.globalCompositeOperation = "source-over";
  ctx.strokeStyle = TYPE;
  ctx.lineWidth = 6;
  ctx.strokeRect(x, y, w, h);
}

/** The function that is moving the star while you read it. */
export function codeSheet(): HTMLCanvasElement {
  const { canvas, ctx } = sheet(2048, 1152);
  const { file, firstLine, lines } = proof.code;
  ctx.fillStyle = TYPE;
  ctx.font = sans(58);
  ctx.fillText(file, 96, 112);
  ctx.fillRect(96, 146, 1856, 6);
  const lh = 118;
  const size = 62;
  lines.forEach((line, i) => {
    const y = 262 + i * lh;
    ctx.font = mono(size * 0.72, 500);
    ctx.fillStyle = TYPE;
    ctx.textAlign = "right";
    ctx.fillText(String(firstLine + i), 204, y);
    ctx.textAlign = "left";
    ctx.font = mono(size, 700);
    let x = 250;
    for (const part of line.split(/(\b(?:if|return|export|function)\b)/)) {
      ctx.fillStyle = part === "return" ? MARK : TYPE;
      ctx.fillText(part, x, y);
      x += ctx.measureText(part).width;
    }
  });
  return canvas;
}

/**
 * One frame, rendered twice from scratch. The two sheets carry one label each; once they are the
 * same object, `digits` characters of the pixel hash they share are stamped across it.
 */
export function renderSheet(img: HTMLImageElement, label: string, digits: number): HTMLCanvasElement {
  const { canvas, ctx } = sheet(1400, 1640);
  const { frame, sha256 } = proof.determinism;
  plate(ctx, img, 12, 60, 60, 1280, 720);
  ctx.fillStyle = TYPE;
  ctx.font = sans(82);
  ctx.fillText(label, 56, 900);
  ctx.textAlign = "right";
  ctx.font = mono(58);
  ctx.fillText(`frame ${frame}`, 1340, 900);
  ctx.textAlign = "left";
  ctx.fillRect(60, 942, 1280, 6);
  ctx.font = mono(52);
  ctx.fillText("sha256", 60, 1030);
  ctx.fillStyle = MARK;
  ctx.font = mono(266, 700);
  const step = 1280 / 8;
  [...sha256[0].slice(0, digits)].forEach((c, i) => ctx.fillText(c, 60 + (i % 8) * step, 1290 + Math.floor(i / 8) * 262));
  return canvas;
}

/** The last frame of the corrected pass, full-bleed, with what the overview tool measured. */
export function passSheet(img: HTMLImageElement): HTMLCanvasElement {
  const { canvas, ctx } = sheet(1920, 1080);
  plate(ctx, img, 14, 0, 0, 1920, 1080);
  if (proof.critic[1].blank.length) throw new Error("pass 2 still has blank frames");
  ctx.fillStyle = TYPE;
  ctx.font = sans(64);
  ctx.fillText("Pass 2", 110, 930);
  ctx.textAlign = "right";
  ctx.font = mono(46);
  ctx.fillText("blank_stretches: none", 1810, 930);
  return canvas;
}

/** This film's own source as a 128 x 45 character field; the sky is set in it at "code". */
export function streamSheet(): HTMLCanvasElement {
  const cw = 24;
  const ch = 38;
  const { canvas, ctx } = sheet(128 * cw, 45 * ch, "#000");
  ctx.fillStyle = "#fff";
  ctx.font = mono(37, 700);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (let i = 0; i < 128 * 45; i++) {
    ctx.fillText(proof.stream[i], ((i % 128) + 0.5) * cw, (Math.floor(i / 128) + 0.53) * ch);
  }
  return canvas;
}
