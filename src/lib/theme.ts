import { useEffect } from "react";
import { continueRender, delayRender, staticFile } from "remotion";

/**
 * Fallback studio theme pulled from `gl00m.dev` (`personal-web/static/style.css`).
 * Not a hard clamp: Juice-1 or individual videos can override fonts and palette per video.
 */
export const DEFAULT_THEME = {
  bg: "#000000",
  panel: "#0b0b0b",
  rule: "rgba(255, 255, 255, 0.10)",
  treeLine: "rgba(255, 255, 255, 0.16)",
  text: "#f5f5f5",
  body: "#c8c8d0",
  muted: "#94949e",
  fontSans: '"Geist", system-ui, -apple-system, "Segoe UI", sans-serif',
  fontMono: '"Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace',
} as const;

let fontsPromise: Promise<void> | null = null;

/** Idempotently loads self-hosted Geist + Geist Mono variable WOFF2s from `public/fonts/`. */
export function ensureDefaultFonts(): Promise<void> {
  if (typeof document === "undefined" || typeof FontFace === "undefined") {
    return Promise.resolve();
  }
  if (!fontsPromise) {
    const geist = new FontFace("Geist", `url(${staticFile("fonts/geist-latin.woff2")}) format("woff2")`, {
      weight: "400 700",
      style: "normal",
    });
    const geistMono = new FontFace(
      "Geist Mono",
      `url(${staticFile("fonts/geist-mono-latin.woff2")}) format("woff2")`,
      {
        weight: "400 700",
        style: "normal",
      },
    );
    fontsPromise = Promise.all([geist.load(), geistMono.load()])
      .then((loaded) => {
        for (const face of loaded) {
          document.fonts.add(face);
        }
      })
      .catch(() => {
        // Non-fatal fallback to system stack if fonts fail to load
      });
  }
  return fontsPromise;
}

/** React hook that blocks Remotion frame 0 until fallback `Geist` + `Geist Mono` fonts are ready. */
export function useDefaultFonts(): void {
  useEffect(() => {
    const handle = delayRender("Load fallback Geist fonts");
    ensureDefaultFonts().finally(() => continueRender(handle));
  }, []);
}
