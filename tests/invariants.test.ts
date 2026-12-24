import { describe, it } from "node:test";
import assert from "node:assert/strict";
import flubber from "flubber";
const { interpolate, separate, combine, interpolateAll } = flubber;
import {
  secToFrame,
  beatToFrame,
  barToFrame,
  dropToFrame,
  markerToFrame,
  beatDecay,
  onsetDecay,
  beatIntegral,
  onsetIntegral,
  type BeatMap,
} from "../src/lib/beats.ts";
import {
  rectPath,
  circlePath,
  polygonPath,
  starPath,
  plusPath,
} from "../src/lib/shapes.ts";

const FPS = 60;

const sampleBeats: BeatMap = {
  audio: "sample.wav",
  bpm: 120,
  duration: 5,
  beats: [0.5, 1.0, 1.5, 2.0, 2.5, 3.0],
  bars: [0.5, 2.5],
  drops: [1.5, 3.0],
  onsets: [0.25, 0.75, 1.25, 2.25],
  markers: { intro: 0.5, drop: 1.5 },
};

function assertValidSvgPath(path: string, label: string): void {
  assert.equal(typeof path, "string", `${label}: must be a string`);
  assert.ok(path.startsWith("M "), `${label}: must start with "M "`);
  assert.ok(path.endsWith("Z"), `${label}: must end with "Z"`);
  assert.ok(!path.includes("NaN"), `${label}: must not contain NaN`);
  assert.ok(!path.includes("Infinity"), `${label}: must not contain Infinity`);
}

describe("beats.ts invariants", () => {
  it("converts seconds to frames accurately", () => {
    assert.equal(secToFrame(1.5, FPS), 90);
  });

  it("clamps negative and out-of-bounds indices for beatToFrame, barToFrame, dropToFrame", () => {
    assert.equal(beatToFrame(sampleBeats, -5, FPS), secToFrame(0.5, FPS));
    assert.equal(beatToFrame(sampleBeats, 999, FPS), secToFrame(3.0, FPS));

    assert.equal(barToFrame(sampleBeats, -1, FPS), secToFrame(0.5, FPS));
    assert.equal(barToFrame(sampleBeats, 42, FPS), secToFrame(2.5, FPS));

    assert.equal(dropToFrame(sampleBeats, -10, FPS), secToFrame(1.5, FPS));
    assert.equal(dropToFrame(sampleBeats, 10, FPS), secToFrame(3.0, FPS));
  });

  it("resolves exact marker frames and falls back cleanly when missing", () => {
    assert.equal(markerToFrame(sampleBeats, "drop", FPS), 90);
    assert.equal(markerToFrame(sampleBeats, "missing", FPS), 0);
    assert.equal(markerToFrame(sampleBeats, "missing", FPS, 2.0), 120);
  });

  it("beatDecay and onsetDecay return 0 before first timestamp, 1 on exact timestamp, and decay strictly between beats", () => {
    // Before first timestamp
    assert.equal(beatDecay(sampleBeats, 0, FPS), 0);
    assert.equal(beatDecay(sampleBeats, 29, FPS), 0);
    assert.equal(onsetDecay(sampleBeats, 0, FPS), 0);
    assert.equal(onsetDecay(sampleBeats, 14, FPS), 0);

    // Exact beat / onset timestamp (0.5s = frame 30, 0.25s = frame 15)
    assert.equal(beatDecay(sampleBeats, 30, FPS), 1);
    assert.equal(onsetDecay(sampleBeats, 15, FPS), 1);

    // Monotonic strict decay strictly between beats (frames 30..59, before 1.0s = frame 60)
    for (let f = 31; f < 60; f++) {
      const prev = beatDecay(sampleBeats, f - 1, FPS);
      const curr = beatDecay(sampleBeats, f, FPS);
      assert.ok(curr < prev && curr > 0, `beatDecay should strictly decay at frame ${f}`);
    }

    // Monotonic strict decay strictly between onsets (frames 15..44, before 0.75s = frame 45)
    for (let f = 16; f < 45; f++) {
      const prev = onsetDecay(sampleBeats, f - 1, FPS);
      const curr = onsetDecay(sampleBeats, f, FPS);
      assert.ok(curr < prev && curr > 0, `onsetDecay should strictly decay at frame ${f}`);
    }
  });

  it("beatIntegral and onsetIntegral are non-decreasing across frames 0..300 and strictly increase after beats", () => {
    let prevBeat = beatIntegral(sampleBeats, 0, FPS);
    let prevOnset = onsetIntegral(sampleBeats, 0, FPS);
    assert.equal(prevBeat, 0);
    assert.equal(prevOnset, 0);

    for (let f = 1; f <= 300; f++) {
      const currBeat = beatIntegral(sampleBeats, f, FPS);
      const currOnset = onsetIntegral(sampleBeats, f, FPS);
      assert.ok(currBeat >= prevBeat, `beatIntegral decreased at frame ${f}`);
      assert.ok(currOnset >= prevOnset, `onsetIntegral decreased at frame ${f}`);
      prevBeat = currBeat;
      prevOnset = currOnset;
    }

    // Strictly increase after beats / onsets
    assert.ok(beatIntegral(sampleBeats, 31, FPS) > beatIntegral(sampleBeats, 30, FPS));
    assert.ok(beatIntegral(sampleBeats, 300, FPS) > beatIntegral(sampleBeats, 30, FPS));
    assert.ok(onsetIntegral(sampleBeats, 16, FPS) > onsetIntegral(sampleBeats, 15, FPS));
    assert.ok(onsetIntegral(sampleBeats, 300, FPS) > onsetIntegral(sampleBeats, 15, FPS));
  });
});

describe("shapes.ts invariants", () => {
  it("generates valid closed SVG paths without NaN or Infinity", () => {
    const cases: Array<[string, string]> = [
      ["rectPath sharp", rectPath(100, 100, 80, 60, 0)],
      ["rectPath rounded", rectPath(100, 100, 80, 60, 20)],
      ["circlePath", circlePath(100, 100, 40)],
      ["polygonPath 3", polygonPath(100, 100, 40, 3)],
      ["polygonPath 4", polygonPath(100, 100, 40, 4)],
      ["polygonPath 6", polygonPath(100, 100, 40, 6)],
      ["starPath", starPath(100, 100, 50, 20, 5)],
      ["plusPath", plusPath(100, 100, 60, 16)],
    ];

    for (const [label, path] of cases) {
      assertValidSvgPath(path, label);
    }
  });
});

describe("flubber morph contract", () => {
  const times = [0, 0.5, 1];
  const singleA = circlePath(100, 100, 40);
  const singleB = rectPath(100, 100, 80, 80, 12);
  const quad = [
    rectPath(50, 50, 30, 30, 4),
    rectPath(150, 50, 30, 30, 4),
    rectPath(50, 150, 30, 30, 4),
    rectPath(150, 150, 30, 30, 4),
  ];
  const pairA = [circlePath(60, 100, 30), circlePath(140, 100, 30)];
  const pairB = [polygonPath(60, 100, 30, 3), polygonPath(140, 100, 30, 6)];

  function assertNonEmptyPath(value: unknown, label: string): void {
    assert.equal(typeof value, "string", `${label}: expected string`);
    assert.ok((value as string).trim().length > 0, `${label}: expected non-empty path`);
    assert.ok(!(value as string).includes("NaN"), `${label}: must not contain NaN`);
  }

  it("1->1 interpolate evaluates cleanly at t = 0, 0.5, 1", () => {
    const morph = interpolate(singleA, singleB);
    for (const t of times) {
      assertNonEmptyPath(morph(t), `interpolate(${t})`);
    }
  });

  it("1->4 separate ({ single: false }) returns array of functions evaluating cleanly", () => {
    const morphs = separate(singleA, quad, { single: false });
    assert.ok(Array.isArray(morphs));
    assert.equal(morphs.length, 4);
    for (const [i, fn] of morphs.entries()) {
      assert.equal(typeof fn, "function");
      for (const t of times) {
        assertNonEmptyPath(fn(t), `separate[${i}](${t})`);
      }
    }
  });

  it("4->1 combine ({ single: false }) returns array of functions evaluating cleanly", () => {
    const morphs = combine(quad, singleB, { single: false });
    assert.ok(Array.isArray(morphs));
    assert.equal(morphs.length, 4);
    for (const [i, fn] of morphs.entries()) {
      assert.equal(typeof fn, "function");
      for (const t of times) {
        assertNonEmptyPath(fn(t), `combine[${i}](${t})`);
      }
    }
  });

  it("2->2 interpolateAll evaluates cleanly at t = 0, 0.5, 1", () => {
    const morphs = interpolateAll(pairA, pairB);
    assert.ok(Array.isArray(morphs));
    assert.equal(morphs.length, 2);
    for (const [i, fn] of morphs.entries()) {
      assert.equal(typeof fn, "function");
      for (const t of times) {
        assertNonEmptyPath(fn(t), `interpolateAll[${i}](${t})`);
      }
    }
  });
});
