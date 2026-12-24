import { BLOOD_PROOF } from "./palette";

const vec = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return `vec3(${[n >> 16, (n >> 8) & 255, n & 255].map((c) => (c / 255).toFixed(5)).join(", ")})`;
};

const NOISE = /* glsl */ `
float hash21(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash21(i), hash21(i + vec2(1, 0)), f.x),
             mix(hash21(i + vec2(0, 1)), hash21(i + vec2(1, 1)), f.x), f.y);
}`;

/** The one point light. Every surface asks it, and nothing else, how bright it is. */
const LIGHT = /* glsl */ `
uniform vec3 uStar;
uniform float uRange;
uniform float uPower;
uniform float uDay;
float falloff(float d) {
  float a = clamp(1.0 - d / uRange, 0.0, 1.0);
  return a * a * (3.0 - 2.0 * a) * uPower;
}`;

/**
 * G-buffer. gSurf: light 0..1, hatched shade 0..1, kind (0 void, .5 cloud, 1 slab), view depth.
 * gInk: printed ink, accent, shade is ink-on-paper, unused.
 */
const GBUF = /* glsl */ `
layout(location = 0) out vec4 gSurf;
layout(location = 1) out vec4 gInk;`;

export const CLOUD_VERT = /* glsl */ `
in vec4 iPuff;
in vec4 iCloud;
uniform float uSplit;
uniform vec4 uSqueeze;
uniform vec3 uRight;
uniform vec3 uUp;
uniform float uFar;
out vec2 vUv;
out vec3 vCenter;
out vec3 vCloud;
flat out float vR;
flat out float vSeed;
void main() {
  vec3 c = iPuff.xyz;
  vec3 k = iCloud.xyz;
  // The vista jams toward its centre line, then splits along it.
  if (abs(k.z - uSqueeze.y) < 22.0) {
    float side = k.x < 0.0 ? -1.0 : 1.0;
    float dx = k.x * (uSqueeze.x - 1.0) + side * uSplit;
    c.x += dx; k.x += dx;
    c.z += uSplit * 0.35; k.z += uSplit * 0.35;
  }
  vR = iPuff.w * 1.18;
  vSeed = iCloud.w * 97.0;
  vUv = position.xy;
  vCenter = c;
  vCloud = k;
  vec4 view = viewMatrix * vec4(c + (uRight * position.x + uUp * position.y) * vR, 1.0);
  gl_Position = -view.z > uFar || view.z > -1.0 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * view;
}`;

export const CLOUD_FRAG = /* glsl */ `
precision highp float;
in vec2 vUv;
in vec3 vCenter;
in vec3 vCloud;
flat in float vR;
flat in float vSeed;
uniform vec3 uRight;
uniform vec3 uUp;
uniform vec3 uBack;
uniform mat4 uViewProj;
uniform vec3 uEye;
${GBUF}
${LIGHT}
${NOISE}
void main() {
  float bump = vnoise(vUv * 3.1 + vSeed) * 0.62 + vnoise(vUv * 7.3 - vSeed) * 0.38;
  float r = length(vUv) * (1.005 + 0.32 * bump);
  if (r > 1.0) discard;
  float e = 0.12;
  float bx = vnoise((vUv + vec2(e, 0)) * 3.1 + vSeed) - vnoise((vUv - vec2(e, 0)) * 3.1 + vSeed);
  float by = vnoise((vUv + vec2(0, e)) * 3.1 + vSeed) - vnoise((vUv - vec2(0, e)) * 3.1 + vSeed);
  vec3 n = vec3(vUv - vec2(bx, by) * 0.55, sqrt(1.0 - r * r) + 0.05);
  n = normalize(uRight * n.x + uUp * n.y + uBack * n.z);
  vec3 p = vCenter + n * vR * 0.86;
  vec4 clip = uViewProj * vec4(p, 1.0);
  gl_FragDepth = clamp(clip.z / clip.w * 0.5 + 0.5, 0.0, 1.0);

  // Half puff, half whole cloud: one coherent lit side, with cauliflower relief on it.
  vec3 body = normalize(p - vCloud + vec3(0.0001));
  vec3 nn = normalize(n * 0.62 + body * 0.62);
  vec3 toStar = uStar - p;
  float d = length(toStar);
  float ndl = dot(nn, toStar / d);
  float a = falloff(d);
  float lit = min(1.7 * a, 1.25) * smoothstep(-0.12, 0.7, ndl);
  float shade = a * (1.0 - smoothstep(-0.3, 0.16, ndl));
  float sun = dot(nn, normalize(vec3(-0.45, 0.8, 0.42)));
  gSurf.r = mix(lit, 0.58 + 0.6 * sun, uDay);
  gSurf.g = mix(shade, 1.0 - smoothstep(-0.35, 0.34, sun), uDay);
  gSurf.b = 0.5;
  gSurf.a = distance(uEye, p);
  gInk = vec4(0.0);
}`;

export const SLAB_VERT = /* glsl */ `
out vec2 vUv;
out vec3 vPos;
out vec3 vN;
out vec3 vLocal;
out vec3 vT;
out vec3 vB;
flat out float vFace;
flat out float vAccent;
#ifdef FINS
in float iAccent;
#endif
void main() {
  mat4 m = modelMatrix;
  #ifdef FINS
    m = m * instanceMatrix;
    vAccent = iAccent;
  #else
    vAccent = 0.0;
  #endif
  vec4 w = m * vec4(position, 1.0);
  vUv = uv;
  vPos = w.xyz;
  vLocal = position;
  vN = normalize(mat3(m) * normal);
  vT = normalize(mat3(m) * vec3(1, 0, 0));
  vB = normalize(mat3(m) * vec3(0, 1, 0));
  vFace = normal.z > 0.5 ? 1.0 : 0.0;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

/** Proof sheets, frame plates and energy fins. Face texture: R tone, G printed ink, B accent. */
export const SLAB_FRAG = /* glsl */ `
precision highp float;
in vec2 vUv;
in vec3 vPos;
in vec3 vN;
in vec3 vLocal;
in vec3 vT;
in vec3 vB;
flat in float vFace;
flat in float vAccent;
uniform sampler2D uMap;
uniform vec4 uRect;
uniform float uRip;
/** Where the star has gone through: world xy, radius. */
uniform vec3 uHole;
uniform vec3 uEye;
${GBUF}
${LIGHT}
${NOISE}
void main() {
  vec3 toStar = uStar - vPos;
  float d = length(toStar);
  float ndl = dot(vN, toStar / d);
  float a = falloff(d);
  gSurf = vec4(0.0, 0.0, 1.0, distance(uEye, vPos));
  gInk = vec4(0.0);

  if (uRip != 0.0) {
    float jag = 0.5 + (vnoise(vec2(vLocal.y * 9.0, 3.0)) - 0.5) * 0.16
      + (vnoise(vec2(vLocal.y * 60.0, 9.0)) - 0.5) * 0.028;
    float side = (vLocal.x + 0.5 - jag) * uRip;
    if (side < 0.0) discard;
    if (vFace > 0.5 && side < 0.006 + 0.012 * vnoise(vec2(vLocal.y * 34.0, 1.0))) {
      gSurf.r = a * 1.6;
      return;
    }
  }

  #ifndef FINS
    if (uHole.z > 0.0) {
      vec2 h = vPos.xy - uHole.xy;
      float th = atan(h.y, h.x);
      float torn = uHole.z * (0.8 + 0.45 * vnoise(vec2(th * 4.0 + 20.0, 2.0)) + 0.12 * vnoise(vec2(th * 19.0 + 90.0, 5.0)));
      if (length(h) < torn) discard;
      if (vFace > 0.5 && length(h) < torn + 0.16) { gSurf.g = 1.0; return; }
    }
  #endif

  #ifdef FINS
    gSurf.r = a * smoothstep(-0.05, 0.6, ndl) * 1.15;
    gSurf.g = a * (1.0 - smoothstep(-0.05, 0.3, ndl));
    gInk.g = vAccent;
    return;
  #endif

  if (vFace < 0.5) {
    gSurf.g = max(a, uDay) * 0.9;
    gSurf.r = uDay * 0.9;
    gInk.b = uDay;
    return;
  }
  vec2 uv = uRect.xy + vUv * uRect.zw;
  vec4 t = texture(uMap, uv);
  gSurf.r = max(a * 1.35, uDay) * t.r;
  #ifdef PLATE
    return;
  #endif
  gInk.r = t.g;
  gInk.g = t.b;
}`;

export const POST_VERT = /* glsl */ `
void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }`;

export const MAX_STARS = 30;

/** Turns light into print: Bayer steps, scratch hatching, stippled flares, and nothing in between. */
export const POST_FRAG = /* glsl */ `
precision highp float;
precision highp int;
out vec4 outColor;
uniform sampler2D uSurf;
uniform sampler2D uInk;
uniform sampler2D uOver;
uniform sampler2D uCode;
uniform float uWorld;
uniform float uDay;
uniform float uCell;
uniform float uBoil;
/** xy px, size px (main ray length), power. */
uniform vec4 uStars[${MAX_STARS}];
/** rotation, half (-1, 0, 1), body 0..1, kind (0 light/ink, 1 vermilion, -1 far sky: hidden by anything solid). */
uniform vec4 uStarB[${MAX_STARS}];
uniform int uStarCount;
/** centre px, normal angle, slide px; and whether the two sides trade ground and ink. */
uniform vec4 uCut;
uniform float uCutOn;
/** centre offset px along the normal, half width px, normal angle, on. */
uniform vec4 uBand;
/** centre px, radius px, amount. */
uniform vec4 uBurst;
uniform float uPrint;
/** origin px, angle, half-angle; how much of the scene outside it stays lit. */
uniform vec4 uBeam;
uniform float uBeamOn;
/** centre px, radius px, cell scale. */
uniform vec4 uGlyph;

const vec3 PAPER = ${vec(BLOOD_PROOF.paper)};
const vec3 INK = ${vec(BLOOD_PROOF.ink)};
const vec3 HIGH = ${vec(BLOOD_PROOF.highlight)};
const vec3 VERM = ${vec(BLOOD_PROOF.vermilion)};
const float TAU = 6.2831853;
${NOISE}

float bayer8(vec2 c) {
  ivec2 p = ivec2(mod(c, 8.0));
  int x = p.x ^ p.y, y = p.y, v = 0;
  for (int i = 0; i < 3; i++) {
    v = (v << 2) | (((x >> i) & 1) << 1) | ((y >> i) & 1);
  }
  return (float(v) + 0.5) / 64.0;
}

/** Scraper-board lines at px resolution; the second direction arrives in the deepest shade. */
float hatch(vec2 px, float s) {
  if (s < 0.06) return 0.0;
  float wob = (vnoise(px * 0.045) - 0.5) * 2.4;
  float a = abs(fract((px.x + px.y + wob) / 9.0) - 0.5) * 9.0;
  float b = abs(fract((px.x * 0.94 - px.y * 0.34 + wob) / 8.0) - 0.5) * 8.0;
  float w = 0.35 + 1.15 * s;
  return max(step(a, w), step(b, w * 0.9) * step(0.45, s));
}

mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }

/** Stippled four-point flare. Returns coverage 0/1; hatchOut > 0 where a facet is in shade. */
float flare(vec2 p, vec4 S, vec4 B, vec2 cellId, out float facet) {
  facet = 0.0;
  vec2 d = rot(B.x) * (p - S.xy);
  if (B.y != 0.0 && d.x * B.y < 0.0) return 0.0;
  float s = S.z;
  float r = length(d) / s;
  if (r > 1.02 || S.w <= 0.0) return 0.0;
  float px = uCell / s;
  vec2 q = abs(d) / s;
  float n = hash21(cellId + floor(uBoil) * 17.0);

  // Solid astroid body, split into lit and hatched facets like a compass rose.
  float k = sqrt(q.x) + sqrt(q.y);
  float body = B.z;
  if (body > 0.0 && k < 0.98 * sqrt(body)) {
    bool lit = (d.x * d.y > 0.0) == (q.x > q.y);
    facet = lit ? 0.0 : 1.0;
    return 1.0;
  }
  // Core and stipple halo.
  if (r < 0.085 * S.w) return 1.0;
  float halo = exp(-r * 7.2) * 1.55 * S.w;
  float on = step(n, halo);
  // Main cross: needle-tapered, breaking into dashes at the tips.
  float lx = 1.0 - q.x, ly = 1.0 - q.y;
  float wx = max(0.021 * lx * lx, px * 0.55), wy = max(0.021 * ly * ly, px * 0.55);
  if (q.y < wx && lx > 0.0 && (lx > 0.2 || n > 0.35)) on = 1.0;
  if (q.x < wy && ly > 0.0 && (ly > 0.2 || n > 0.35)) on = 1.0;
  if (s > 90.0) {
    // Secondary rays: one or two cells wide, dashed.
    vec2 e = abs(rot(TAU / 8.0) * d) / s;
    float dash = step(0.3, hash21(floor(cellId / 2.0)));
    if (min(e.x, e.y) < px * 0.75 && max(e.x, e.y) < 0.62) on = max(on, r < 0.34 ? 1.0 : dash);
    for (int i = 0; i < 2; i++) {
      vec2 g = abs(rot(TAU / 16.0 * (i == 0 ? 1.0 : 3.0)) * d) / s;
      if (min(g.x, g.y) < px * 0.6 && max(g.x, g.y) < 0.42) on = max(on, dash);
    }
  }
  return on;
}

/** Focus-line starburst: hard needles by angle bin, reaching for the edges of the frame. */
float burst(vec2 p, vec2 cellId, out float red) {
  red = 0.0;
  if (uBurst.w <= 0.0) return 0.0;
  vec2 d = p - uBurst.xy;
  float r = length(d) / uBurst.z;
  float th = atan(d.y, d.x) / TAU + 0.5;
  float hit = 0.0;
  for (int l = 0; l < 3; l++) {
    float N = l == 0 ? 44.0 : l == 1 ? 104.0 : 220.0;
    float t = th * N + float(l) * 0.37;
    float bin = mod(floor(t), N);
    float h = hash21(vec2(bin, 7.0 + float(l) * 13.0));
    float h2 = hash21(vec2(bin, 91.0 + float(l) * 5.0));
    float len = (l == 0 ? 0.55 + 1.1 * h * h : l == 1 ? 0.3 + 0.75 * h * h : 0.22 + 0.4 * h) * uBurst.w;
    float w = (0.1 + 0.3 * h2 * h2) * max(0.0, 1.0 - r / len);
    float off = abs(fract(t) - 0.5);
    if (r < len && off < w) {
      hit = 1.0;
      if (l < 2 && h2 > 0.84) red = 1.0;
    }
  }
  if (r < 0.1 * uBurst.w) { red = 0.0; return 1.0; }
  float halo = exp(-r * 5.2) * 1.5 * uBurst.w;
  if (hash21(cellId) < halo) { hit = 1.0; if (r < 0.2 * uBurst.w) red = 0.0; }
  return hit;
}

vec4 surf(vec2 p) { return texelFetch(uSurf, ivec2(clamp(vec2(p.x, 1080.0 - p.y), vec2(0.0), vec2(1919.0, 1079.0))), 0); }

void main() {
  vec2 px = vec2(gl_FragCoord.x, 1080.0 - gl_FragCoord.y);
  vec2 id = floor(px / uCell);
  vec2 p = (id + 0.5) * uCell;
  float day = uDay;

  // Hard polarity splits: the cut, and the beam that checks.
  vec2 shift = vec2(0.0);
  if (uCutOn > 0.0) {
    vec2 n = vec2(cos(uCut.z), sin(uCut.z));
    float side = dot(px - uCut.xy, n) > 0.0 ? 1.0 : -1.0;
    if (side < 0.0) day = 1.0 - day;
    shift = vec2(-n.y, n.x) * side * uCut.w + n * side * uCut.w * 0.16;
  }
  bool inBand = false;
  if (uBand.w > 0.0) {
    vec2 n = vec2(cos(uBand.z), sin(uBand.z));
    inBand = abs(dot(px - vec2(960.0, 540.0), n) - uBand.x) < uBand.y;
    if (inBand) day = 1.0 - day;
  }

  float tone = day;
  bool verm = false;
  bool high = false;
  float th = bayer8(id);

  // The searchlight: hard-edged, a sparse stipple in the void and full light on what it hits.
  bool inBeam = false;
  if (uBeamOn > 0.0) {
    vec2 d = px - uBeam.xy;
    inBeam = abs(mod(atan(d.y, d.x) - uBeam.z + TAU * 1.5, TAU) - TAU * 0.5) < uBeam.w;
    if (inBeam) tone = step(th, uBeamOn * 0.42 * exp(-distance(p, uBeam.xy) / 900.0));
  }
  bool solid = false;
  if (uWorld > 0.0) {
    vec4 g = surf(p);
    solid = g.b > 0.75 || (g.b > 0.25 && g.r + g.g > 0.03);
    vec4 k = texelFetch(uInk, ivec2(gl_FragCoord.xy), 0);
    float light = g.r * uWorld;
    if (uBeamOn > 0.0 && !inBeam) { light *= mix(1.0, 0.45, uBeamOn); g.g *= mix(1.0, 0.45, uBeamOn); }
    if (uGlyph.z > 0.0 && distance(px, uGlyph.xy) < uGlyph.z) {
      // The sky is set in type: this film's own source, each character swelling with the light.
      vec2 gs = vec2(15.0, 24.0) * uGlyph.w;
      vec2 gi = floor(px / gs);
      vec2 c = (gi + 0.5) * gs;
      vec4 s0 = surf(c), s1 = surf(c + gs * vec2(0.3, 0.3)), s2 = surf(c - gs * vec2(0.3, 0.3));
      float v = (s0.r + s1.r + s2.r) / 3.0 + 0.22 * s0.g;
      if (v > 0.035) {
        float grow = mix(0.62, 1.55, clamp(v * 1.25, 0.0, 1.0));
        vec2 f = (px - c) / gs / grow;
        vec2 slot = mod(gi, vec2(128.0, 45.0));
        float a = abs(f.x) < 0.5 && abs(f.y) < 0.5
          ? texture(uCode, vec2((slot.x + f.x + 0.5) / 128.0, 1.0 - (slot.y + f.y + 0.5) / 45.0)).r : 0.0;
        tone = step(0.42, a);
        high = v > 0.6;
        verm = hash21(gi + 5.0) > 0.965 && v > 0.12;
      }
    } else if (g.b > 0.25) {
      bool slab = g.b > 0.75;
      if (day > 0.5 && !slab) {
        float edge = 0.0;
        for (int i = 0; i < 4; i++) {
          vec2 o = i == 0 ? vec2(3, 0) : i == 1 ? vec2(-3, 0) : i == 2 ? vec2(0, 3) : vec2(0, -3);
          vec4 q = surf(px + o);
          if (q.b < 0.25 || q.a - g.a > 0.9) edge = 1.0;
        }
        tone = max(1.0 - edge, 0.0) * (1.0 - hatch(px, g.g));
        tone *= step(th * 0.5, light);
      } else {
        tone = step(th, light);
        high = light > 0.93;
        // Ink contour where one lit form passes in front of another.
        for (int i = 0; i < 4; i++) {
          vec2 o = i == 0 ? vec2(3, 0) : i == 1 ? vec2(-3, 0) : i == 2 ? vec2(0, 3) : vec2(0, -3);
          vec4 q = surf(px + o);
          if (q.b < 0.25 ? uBurst.w > 0.0 : q.a - g.a > 1.4 || (slab && q.b < 0.75 && q.a < g.a)) tone = 0.0;
        }
        float h = hatch(px, g.g * uWorld);
        if (k.b > 0.5) {
          if (h > 0.0) tone = 0.0;
        } else if (tone < 0.5 && h > 0.0) {
          tone = 1.0;
          high = false;
        }
        if (k.r > 0.5) tone = 0.0;
        if (k.g > 0.5) {
          if (uBeamOn > 0.0) light = 1.0;
          float al = slab ? max(light, step(0.02, light) * 0.35) : light;
          verm = step(th, max(al, g.g * 0.4)) > 0.5;
          if (k.r > 0.5) verm = light > 0.02;
          if (!verm) tone = 0.0;
        }
      }
    }
  }

  // On a lit surface the star prints in ink, so it never dissolves into white paper.
  bool onLit = solid && tone > 0.5 && day < 0.5;
  float red;
  if (uBurst.w > 0.0) onLit = false;
  if (!solid && burst(p, id, red) > 0.0) {
    onLit = false;
    tone = 1.0 - day;
    high = true;
    verm = red > 0.0;
  }

  for (int i = 0; i < ${MAX_STARS}; i++) {
    if (i >= uStarCount) break;
    vec4 S = uStars[i];
    if (solid && uStarB[i].w < 0.0) continue;
    vec2 sp = p - shift;
    if (abs(sp.x - S.x) > S.z * 1.05 || abs(sp.y - S.y) > S.z * 1.05) continue;
    float facet;
    // Bodies are cut from solid ink, so their edges are sampled per pixel, not per cell.
    vec4 B = uStarB[i];
    float on = B.z > 0.0 && uCell < 4.0 ? flare(px - shift, vec4(S.xy, S.z, S.w), B, id, facet) : flare(sp, S, B, id, facet);
    if (on > 0.0) {
      if (facet > 0.0) {
        float h = hatch(px - shift, 0.62);
        // A shaded facet keeps the ground colour, scored with lines of the figure colour.
        tone = h > 0.0 ? 1.0 - day : day;
        vec2 q = abs(rot(B.x) * (px - shift - S.xy)) / S.z;
        if (sqrt(q.x) + sqrt(q.y) > 0.98 * sqrt(B.z) - 0.02) tone = 1.0 - day;
      } else tone = 1.0 - day;
      if (onLit && B.z == 0.0 && length(sp - S.xy) > S.z * 0.075) tone = 0.0;
      high = true;
      verm = B.w > 0.5 && !(day < 0.5 && length(sp - S.xy) < S.z * 0.07);
    }
  }

  if (uPrint > 0.0) {
    // Saved: the star as a flat plate, 45-degree screen, dots only.
    vec2 q = rot(TAU / 8.0) * (px - vec2(960.0, 540.0)) / 15.0;
    vec2 c = rot(-TAU / 8.0) * ((floor(q) + 0.5) * 15.0);
    vec2 a = abs(c) / 420.0;
    float sm = 1.25 - (sqrt(a.x) + sqrt(a.y));
    float v = clamp(0.16 + sm * 1.35, 0.1, 1.0) * smoothstep(1.35, 0.5, length(c) / 700.0 + 0.25);
    tone = length(fract(q) - 0.5) < 0.74 * sqrt(v) ? 0.0 : 1.0;
    verm = false; high = false;
  }

  vec3 col = tone > 0.5 ? (high && day < 0.5 ? HIGH : PAPER) : INK;
  if (verm) col = VERM;
  vec4 over = texture(uOver, gl_FragCoord.xy / vec2(1920.0, 1080.0));
  outColor = vec4(over.rgb + col * (1.0 - over.a), 1.0);
}`;
