export interface BeatMap {
  audio: string;
  bpm: number;
  duration: number;
  beats: number[];
  bars: number[];
  drops: number[];
  onsets: number[];
  /** Optional word-level timestamps from local Whisper (`beats.py --words`). */
  words?: Array<{ word: string; start: number; end: number }>;
  /** Optional hand-tuned timestamps in seconds (e.g. { "drop": 4.12 }) */
  markers: Record<string, number>;
}

export function secToFrame(sec: number, fps: number): number {
  return Math.round(sec * fps);
}

export function beatToFrame(data: BeatMap, index: number, fps: number): number {
  const t = data.beats[Math.max(0, Math.min(index, data.beats.length - 1))] ?? 0;
  return secToFrame(t, fps);
}

export function barToFrame(data: BeatMap, index: number, fps: number): number {
  const t = data.bars[Math.max(0, Math.min(index, data.bars.length - 1))] ?? 0;
  return secToFrame(t, fps);
}

export function dropToFrame(data: BeatMap, index: number, fps: number): number {
  const t = data.drops[Math.max(0, Math.min(index, data.drops.length - 1))] ?? 0;
  return secToFrame(t, fps);
}

export function markerToFrame(
  data: BeatMap,
  name: string,
  fps: number,
  fallbackSec = 0,
): number {
  const t = data.markers[name] ?? fallbackSec;
  return secToFrame(t, fps);
}

/**
 * Sharp exponential decay (1 -> 0) right after the most recent timestamp in `times`.
 * Great for subtle beat-reactive punches, camera micro-shake, or glow pulses.
 */
export function pulseDecay(
  times: number[],
  frame: number,
  fps: number,
  halfLifeFrames = 5,
): number {
  const now = frame / fps;
  let last = -Infinity;
  for (let i = 0; i < times.length; i++) {
    if (times[i] <= now) {
      last = times[i];
    } else {
      break;
    }
  }
  if (!Number.isFinite(last)) return 0;
  const elapsedFrames = (now - last) * fps;
  return Math.pow(0.5, elapsedFrames / halfLifeFrames);
}

export function beatDecay(
  data: BeatMap,
  frame: number,
  fps: number,
  halfLifeFrames = 5,
): number {
  return pulseDecay(data.beats, frame, fps, halfLifeFrames);
}

export function onsetDecay(
  data: BeatMap,
  frame: number,
  fps: number,
  halfLifeFrames = 3,
): number {
  return pulseDecay(data.onsets, frame, fps, halfLifeFrames);
}

/**
 * Exact closed-form integral of exponential beat pulses from t=0 to `frame`.
 * Monotonically increasing (zero backward snap) so shaders/particles surge forward on beats
 * and smoothly coast back to cruise speed. 100% deterministic, O(numBeats).
 */
export function pulseIntegral(
  times: number[],
  frame: number,
  fps: number,
  halfLifeFrames = 6,
): number {
  const now = frame / fps;
  const tauSec = Math.max(1e-4, halfLifeFrames / fps);
  const invLn2 = 1 / Math.LN2;
  let total = 0;
  for (let i = 0; i < times.length; i++) {
    const dt = now - times[i];
    if (dt <= 0) break;
    total += tauSec * invLn2 * (1 - Math.pow(0.5, dt / tauSec));
  }
  return total;
}

export function beatIntegral(
  data: BeatMap,
  frame: number,
  fps: number,
  halfLifeFrames = 6,
): number {
  return pulseIntegral(data.beats, frame, fps, halfLifeFrames);
}

export function onsetIntegral(
  data: BeatMap,
  frame: number,
  fps: number,
  halfLifeFrames = 4,
): number {
  return pulseIntegral(data.onsets, frame, fps, halfLifeFrames);
}
