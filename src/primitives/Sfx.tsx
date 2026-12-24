import React from "react";
import { Audio, Sequence, staticFile } from "remotion";

/** Dry utility CC0 `-3 dB` fallback pack cached locally in `public/sfx/` (prefer custom `src` for per-video dark foley). */
export const SFX_PACK = {
  whoosh: "sfx/whoosh.wav",
  uiSwitch: "sfx/switch.wav",
  mouseClick: "sfx/mouse-click.wav",
  shutterModern: "sfx/shutter-modern.wav",
  shutterOld: "sfx/shutter-old.wav",
  pageTurn: "sfx/page-turn.wav",
} as const;

export type SfxName = keyof typeof SFX_PACK;

export interface SfxProps {
  /** Exact timeline frame when the sound fires. */
  atFrame: number;
  /** Named sound from `@remotion/sfx` (`SFX_PACK`). Ignored if `src` is provided. */
  name?: SfxName;
  /** Custom audio file path relative to `public/` (e.g. "sfx/hit.wav") or `http(s):`/`data:` URL. */
  src?: string;
  /** Playback volume 0..1 (default: 0.65). */
  volume?: number;
  /** Playback speed / pitch multiplier (default: 1.0; e.g. 0.92..1.15 for organic variation). */
  playbackRate?: number;
  /** Optional trim offset in frames from the start of the audio clip (default: 0). */
  startFrom?: number;
  /** Optional maximum playback duration in frames. */
  durationInFrames?: number;
}

function resolveSfxSrc(name?: SfxName, src?: string): string | null {
  if (src) {
    if (src.startsWith("http://") || src.startsWith("https://") || src.startsWith("data:")) {
      return src;
    }
    return staticFile(src);
  }
  if (name) {
    return staticFile(SFX_PACK[name]);
  }
  return null;
}

export const Sfx: React.FC<SfxProps> = ({
  atFrame,
  name,
  src,
  volume = 0.65,
  playbackRate = 1,
  startFrom = 0,
  durationInFrames,
}) => {
  const resolved = resolveSfxSrc(name, src);
  if (!resolved) return null;

  return (
    <Sequence from={atFrame} durationInFrames={durationInFrames}>
      <Audio
        src={resolved}
        volume={volume}
        playbackRate={playbackRate}
        startFrom={startFrom}
      />
    </Sequence>
  );
};
