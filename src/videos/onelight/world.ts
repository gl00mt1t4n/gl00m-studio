/**
 * Everything the light can fall on, in world units. Pure data: the same seed always builds the
 * same sky.
 */
export type Vec3 = [number, number, number];

export const hash = (n: number): number => {
  let x = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
};

/** Depth of each set along the flight. */
export const Z = { code: -70, canyon: -92, zip: -238, pair: -284, strip: -350, vista: -384, surf: -470, end: -620 } as const;

/** World x of the last, missing frames on the strip. */
export const GAP_X = 72;

interface CloudSpec {
  at: Vec3;
  r: number;
  /** Clears sky around the frame strip without reseeding every cloud after it. */
  hidden?: boolean;
}

/** The profile banner's cloud layout around an empty centre. */
const banner = (z: number, drop = 0): CloudSpec[] => [
  { at: [-18, 10.5, z - 2], r: 6 },
  { at: [-23, 5, z - 4], r: 4 },
  { at: [-21, -10.5 - drop, z], r: 6.2 },
  { at: [-8.5, -11.5 - drop, z - 1], r: 4.4 },
  { at: [1, -13.4 - drop, z], r: 2.6 },
  { at: [20, -9.5 - drop, z], r: 7.2 },
  { at: [12, -12.4 - drop, z + 1], r: 3.2 },
  { at: [23, 10.5, z - 2], r: 4 },
];

function sky(): CloudSpec[] {
  const out: CloudSpec[] = [...banner(0)];
  let seed = 101;
  const rnd = (a: number, b: number) => a + (b - a) * hash(seed++);
  // Corridor walls between the launch and the last proof.
  for (let z = -28; z > -344; z -= 9) {
    const hidden = z < Z.pair - 10;
    const canyon = z < Z.canyon + 6 && z > Z.zip + 14;
    for (const side of [-1, 1]) {
      out.push({ at: [side * rnd(canyon ? 24 : 22, 36), rnd(-9, 13), z + rnd(-4, 4)], r: rnd(4.5, 8.5), hidden });
    }
    out.push({ at: [rnd(-20, 20), canyon ? rnd(-15, -12.5) : rnd(-19, -14.5), z + rnd(-3, 3)], r: rnd(4.5, 7), hidden });
  }
  // Banks the proof sheets stand in: some behind, some breaking over the lower edge.
  for (const [z, w] of [[Z.code, 14], [Z.pair, 17], [-330, 17.5]]) {
    const hidden = z === -330;
    for (const side of [-1, 1]) {
      out.push({ at: [side * (w + rnd(1, 4)), -9.5 + rnd(-1, 1), z + 3.5], r: rnd(3.6, 4.8), hidden });
      out.push({ at: [side * (w + rnd(4, 7)), rnd(3, 8), z - 7], r: rnd(5, 7), hidden });
      out.push({ at: [side * rnd(3, 7), -12.8, z + 4], r: rnd(3, 4), hidden });
    }
  }
  // The bank that becomes code, jams shut, and is split open.
  for (let i = 0; i < 26; i++) {
    const side = i % 2 ? 1 : -1;
    out.push({ at: [side * rnd(3, 27), rnd(-14, 14), Z.vista + rnd(-9, 6)], r: rnd(4.5, 8) });
  }
  // The daylight sea.
  for (let i = 0; i < 34; i++) {
    out.push({ at: [-44 + i * 4.6 + rnd(-2, 2), rnd(-13, -8), Z.surf + rnd(-22, 5)], r: rnd(5, 9) });
  }
  out.push(...banner(Z.end, 3.6));
  // Banks around the end of the strip, where the searchlight stops.
  for (let i = 0; i < 9; i++) {
    out.push({ at: [GAP_X - 26 + i * 6.5, rnd(-17, -13.5), Z.strip + rnd(-7, 5)], r: rnd(5, 7) });
  }
  out.push({ at: [GAP_X + 19, 7, Z.strip - 8], r: 7 }, { at: [GAP_X - 20, 10, Z.strip - 9], r: 6 });
  return out;
}

export interface Puffs {
  count: number;
  /** xyz centre + radius. */
  puff: Float32Array;
  /** xyz centre of the owning cloud + seed. */
  cloud: Float32Array;
}

/** Cumulus as three generations of spheres, each budding from the upper side of the last. */
export function buildPuffs(): Puffs {
  const puff: number[] = [];
  const cloud: number[] = [];
  let seed = 7;
  const r01 = () => hash(seed++);
  const emit = (x: number, y: number, z: number, r: number, c: CloudSpec) => {
    const tag = r01();
    if (c.hidden) return;
    puff.push(x, y, z, r);
    cloud.push(c.at[0], c.at[1] - c.r * 0.3, c.at[2], tag);
  };
  const bud = (x: number, y: number, z: number, r: number, c: CloudSpec, gen: number) => {
    emit(x, y, z, r, c);
    if (gen === 2) return;
    const kids = gen === 0 ? 7 : 4;
    for (let k = 0; k < kids; k++) {
      const a = r01() * Math.PI * 2;
      const up = -0.35 + r01() * 1.3;
      const flat = Math.sqrt(Math.max(0.05, 1 - Math.min(1, up * up)));
      const s = r * (0.4 + r01() * 0.22);
      bud(x + Math.cos(a) * flat * r * 0.86, y + up * r * 0.8, z + Math.sin(a) * flat * r * 0.86, s, c, gen + 1);
    }
  };
  for (const c of sky()) {
    for (let i = 0; i < 6; i++) {
      const t = i / 5 - 0.5;
      const r = c.r * (0.56 - Math.abs(t) * 0.42) * (0.85 + r01() * 0.35);
      bud(c.at[0] + t * c.r * 1.9, c.at[1] + (r01() - 0.55) * c.r * 0.35, c.at[2] + (r01() - 0.5) * c.r * 0.8, r, c, 0);
    }
  }
  return { count: puff.length / 4, puff: new Float32Array(puff), cloud: new Float32Array(cloud) };
}
