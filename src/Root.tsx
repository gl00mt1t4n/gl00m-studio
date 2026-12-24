import React from "react";
import { AbsoluteFill, Composition } from "remotion";
import { useDefaultFonts } from "./lib/theme";
import { CameraProof } from "./videos/CameraProof";
import { DITHER_PROOF_DURATION, DitherProof } from "./videos/DitherProof";
import { DITHER_PULSE_PROOF_DURATION, DitherPulseProof } from "./videos/DitherPulseProof";
import { DITHER_WIPER_PROOF_DURATION, DitherWiperProof } from "./videos/DitherWiperProof";
import { IMPACT_PROOF_DURATION, ImpactProof } from "./videos/ImpactProof";
import { MORPH_PROOF_DURATION, MorphProof } from "./videos/MorphProof";
import { SFX_PROOF_DURATION, SfxProof } from "./videos/SfxProof";
import {
  STUDIO_DROP_ONE_LIGHT_DURATION,
  STUDIO_DROP_ONE_LIGHT_FPS,
  StudioDropOneLight,
} from "./videos/StudioDropOneLight";

const EmptyCanvas: React.FC = () => {
  return <AbsoluteFill style={{ backgroundColor: "#000000" }} />;
};

export const RemotionRoot: React.FC = () => {
  useDefaultFonts();
  return (
    <>
      <Composition
        id="EmptyCanvas"
        component={EmptyCanvas}
        durationInFrames={300}
        fps={60}
        width={1920}
        height={1080}
      />
      <Composition
        id="CameraProof"
        component={CameraProof}
        durationInFrames={360}
        fps={60}
        width={1920}
        height={1080}
      />
      <Composition
        id="ImpactProof"
        component={ImpactProof}
        durationInFrames={IMPACT_PROOF_DURATION}
        fps={60}
        width={1920}
        height={1080}
      />
      <Composition
        id="DitherProof"
        component={DitherProof}
        durationInFrames={DITHER_PROOF_DURATION}
        fps={60}
        width={1920}
        height={1080}
      />
      <Composition
        id="DitherPulseProof"
        component={DitherPulseProof}
        durationInFrames={DITHER_PULSE_PROOF_DURATION}
        fps={60}
        width={1920}
        height={1080}
      />
      <Composition
        id="DitherWiperProof"
        component={DitherWiperProof}
        durationInFrames={DITHER_WIPER_PROOF_DURATION}
        fps={60}
        width={1920}
        height={1080}
      />
      <Composition
        id="MorphProof"
        component={MorphProof}
        durationInFrames={MORPH_PROOF_DURATION}
        fps={60}
        width={1920}
        height={1080}
      />
      <Composition
        id="SfxProof"
        component={SfxProof}
        durationInFrames={SFX_PROOF_DURATION}
        fps={60}
        width={1920}
        height={1080}
      />
      <Composition
        id="StudioDropOneLight"
        component={StudioDropOneLight}
        durationInFrames={STUDIO_DROP_ONE_LIGHT_DURATION}
        fps={STUDIO_DROP_ONE_LIGHT_FPS}
        width={1920}
        height={1080}
      />
    </>
  );
};
