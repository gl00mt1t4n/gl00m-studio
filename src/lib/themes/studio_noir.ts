import { useEffect } from "react";
import { continueRender, delayRender } from "remotion";

/**
 * Preset #1 — Studio Noir (faithful 1:1 token extraction from Juice-1 `docs/themes/studio_noir.html`).
 *
 * Obsidian monochrome noir + rationed burnt-orange industrial accent (`#d64d2b` / `#c45332`)
 * + `Inter` (300/400/700) & `JetBrains Mono` (400/700).
 *
 * Legibility rule (zero patchy scrim boxes):
 * Keep `DitherBg` low-luminance (`ditherFront: "#26262a"` on `#050505`) so Juice's exact
 * light-weight typography and muted burnt-orange accents read cleanly over a seamless dark field.
 */
export const STUDIO_NOIR = {
  id: "studio_noir",
  referenceHtml: "docs/themes/studio_noir.html",
  colors: {
    bgPage: "#0b0b0b",
    bgScreen: "#050505",
    bgPanel: "#111111",
    bgStage: "#151515",

    /** Low-luminance dither ink so text stays sharp without any overlay box */
    ditherFront: "#26262a",

    ruleFrame: "#202022",
    ruleHeader: "#222224",
    ruleDivider: "#303134",

    inkPrimary: "#f4f4f4",
    inkBright: "#dddddd",
    inkBody: "#aaaaaa",
    inkMuted: "#999999",
    inkTime: "#888888",
    inkDim: "#777777",

    accent: "#d64d2b",
    accentLink: "#d85331",
    accentGlow: "#e34d28",
    accentOrbit: "#c94e2e",
    accentWordmark: "#c45332",
    rustNotch: "#a85c43",
    rustLine: "#b26045",
    rustOuter: "#4a2318",
  },
  gradients: {
    /** Rationed bottom-center burnt-orange radial glow from Juice reference */
    stageGlow:
      "radial-gradient(ellipse at center, rgba(227, 77, 40, 0.24) 0%, rgba(227, 77, 40, 0.08) 42%, transparent 72%)",
  },
  fonts: {
    sans: '"Inter", "Geist", -apple-system, BlinkMacSystemFont, sans-serif',
    mono: '"JetBrains Mono", "Geist Mono", ui-monospace, SFMono-Regular, Menlo, monospace',
  },
  layout: {
    hudPadX: 48,
    hudTopH: 56,
    hudBottomH: 64,
    hairlinePx: 1,
  },
} as const;

const GOOGLE_FONTS_HREF =
  "https://fonts.googleapis.com/css2?family=Inter:wght@300;400;700&family=JetBrains+Mono:wght@400;700&display=swap";

let noirFontsPromise: Promise<void> | null = null;

/** Idempotently loads `Inter` (300/400/700) + `JetBrains Mono` (400/700) for Remotion renders. */
export function ensureStudioNoirFonts(): Promise<void> {
  if (typeof document === "undefined") {
    return Promise.resolve();
  }
  if (!noirFontsPromise) {
    noirFontsPromise = new Promise<void>((resolve) => {
      const existing = document.querySelector<HTMLLinkElement>(`link[href="${GOOGLE_FONTS_HREF}"]`);
      const finish = () => {
        if (document.fonts?.ready) {
          document.fonts.ready.then(() => resolve(), () => resolve());
        } else {
          resolve();
        }
      };
      if (existing) {
        finish();
        return;
      }
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = GOOGLE_FONTS_HREF;
      link.onload = finish;
      link.onerror = () => resolve();
      document.head.appendChild(link);
    });
  }
  return noirFontsPromise;
}

/** React hook that blocks frame 0 until `STUDIO_NOIR` fonts are ready. */
export function useStudioNoirFonts(): void {
  useEffect(() => {
    const handle = delayRender("Load Studio Noir fonts");
    ensureStudioNoirFonts().finally(() => continueRender(handle));
  }, []);
}
