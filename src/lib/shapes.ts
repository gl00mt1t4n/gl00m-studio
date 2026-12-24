/**
 * Pure SVG path string generators for MorphShape (`flubber`).
 * All helpers return closed `M ... Z` paths in the caller's viewBox coordinate space.
 */

const fmt = (n: number) => Number(n.toFixed(2));

/** Axis-aligned rectangle (or rounded rectangle / pill when `rx > 0`). */
export function rectPath(cx: number, cy: number, w: number, h: number, rx = 0): string {
  const x = cx - w / 2;
  const y = cy - h / 2;
  const r = Math.max(0, Math.min(rx, w / 2, h / 2));
  if (r <= 0.01) {
    return `M ${fmt(x)} ${fmt(y)} L ${fmt(x + w)} ${fmt(y)} L ${fmt(x + w)} ${fmt(y + h)} L ${fmt(x)} ${fmt(y + h)} Z`;
  }
  return [
    `M ${fmt(x + r)} ${fmt(y)}`,
    `L ${fmt(x + w - r)} ${fmt(y)}`,
    `A ${fmt(r)} ${fmt(r)} 0 0 1 ${fmt(x + w)} ${fmt(y + r)}`,
    `L ${fmt(x + w)} ${fmt(y + h - r)}`,
    `A ${fmt(r)} ${fmt(r)} 0 0 1 ${fmt(x + w - r)} ${fmt(y + h)}`,
    `L ${fmt(x + r)} ${fmt(y + h)}`,
    `A ${fmt(r)} ${fmt(r)} 0 0 1 ${fmt(x)} ${fmt(y + h - r)}`,
    `L ${fmt(x)} ${fmt(y + r)}`,
    `A ${fmt(r)} ${fmt(r)} 0 0 1 ${fmt(x + r)} ${fmt(y)}`,
    "Z",
  ].join(" ");
}

/** Circle as two 180-degree SVG arcs. */
export function circlePath(cx: number, cy: number, r: number): string {
  return `M ${fmt(cx - r)} ${fmt(cy)} A ${fmt(r)} ${fmt(r)} 0 1 0 ${fmt(cx + r)} ${fmt(cy)} A ${fmt(r)} ${fmt(r)} 0 1 0 ${fmt(cx - r)} ${fmt(cy)} Z`;
}

/** Regular N-sided polygon (3=triangle, 4=diamond, 6=hexagon, 8=octagon). */
export function polygonPath(
  cx: number,
  cy: number,
  r: number,
  sides: number,
  rotationDeg = -90,
): string {
  const pts: string[] = [];
  const rad0 = (rotationDeg * Math.PI) / 180;
  for (let i = 0; i < sides; i++) {
    const a = rad0 + (i * 2 * Math.PI) / sides;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    pts.push(`${i === 0 ? "M" : "L"} ${fmt(x)} ${fmt(y)}`);
  }
  return `${pts.join(" ")} Z`;
}

/** Star / sparkle / starburst with alternating outer and inner vertices. */
export function starPath(
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  points = 4,
  rotationDeg = -90,
): string {
  const pts: string[] = [];
  const rad0 = (rotationDeg * Math.PI) / 180;
  const total = points * 2;
  for (let i = 0; i < total; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = rad0 + (i * Math.PI) / points;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    pts.push(`${i === 0 ? "M" : "L"} ${fmt(x)} ${fmt(y)}`);
  }
  return `${pts.join(" ")} Z`;
}

/** Bold Swiss / architectural cross (plus). */
export function plusPath(cx: number, cy: number, size: number, thickness: number): string {
  const hs = size / 2;
  const ht = Math.min(thickness / 2, hs);
  const coords: Array<[number, number]> = [
    [cx - ht, cy - hs],
    [cx + ht, cy - hs],
    [cx + ht, cy - ht],
    [cx + hs, cy - ht],
    [cx + hs, cy + ht],
    [cx + ht, cy + ht],
    [cx + ht, cy + hs],
    [cx - ht, cy + hs],
    [cx - ht, cy + ht],
    [cx - hs, cy + ht],
    [cx - hs, cy - ht],
    [cx - ht, cy - ht],
  ];
  return coords.map(([x, y], i) => `${i === 0 ? "M" : "L"} ${fmt(x)} ${fmt(y)}`).join(" ") + " Z";
}
