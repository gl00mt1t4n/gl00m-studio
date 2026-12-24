import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { AbsoluteFill, Audio, cancelRender, continueRender, delayRender, staticFile, useCurrentFrame } from "remotion";
import { DURATION, FPS, H, W } from "./onelight/choreo";
import { BLOOD_PROOF } from "./onelight/palette";
import { Engine } from "./onelight/engine";

export const STUDIO_DROP_ONE_LIGHT_FPS = FPS;
export const STUDIO_DROP_ONE_LIGHT_DURATION = DURATION;

/**
 * One light. The profile banner's star is erased, written, cut, pasted, saved, loaded and checked,
 * then flies through a dark cloudscape where nothing exists until it is lit.
 */
export const StudioDropOneLight: React.FC = () => {
  const frame = useCurrentFrame();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [boot] = useState(() => delayRender("Build the sky"));
  const [engine, setEngine] = useState<Engine | null>(null);
  const [hasAudio, setHasAudio] = useState<boolean | null>(null);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    let live: Engine | null = null;
    let gone = false;
    const audioProbe = fetch(staticFile("audio/studio_drop_v2.wav"), { method: "HEAD" })
      .then((res) => res.ok)
      .catch(() => false);
    Promise.all([Engine.create(el), audioProbe]).then(([made, audioOk]) => {
      if (gone) return made.dispose();
      live = made;
      setHasAudio(audioOk);
      setEngine(made);
    }, cancelRender);
    return () => {
      gone = true;
      live?.dispose();
    };
  }, []);

  // The canvas is painted inside the same commit as the frame change, so a capture is never stale.
  useLayoutEffect(() => {
    if (!engine || hasAudio === null) return;
    engine.render(frame);
    continueRender(boot);
  }, [engine, hasAudio, frame, boot]);

  return (
    <AbsoluteFill style={{ backgroundColor: BLOOD_PROOF.ink }}>
      {hasAudio ? <Audio src={staticFile("audio/studio_drop_v2.wav")} volume={1.0} /> : null}
      <canvas ref={canvas} width={W} height={H} style={{ width: "100%", height: "100%" }} />
    </AbsoluteFill>
  );
};
