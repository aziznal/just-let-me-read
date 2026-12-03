import { exhaustiveGuard } from "../../../result";

/**
 * The typeface of titles on covers and spines.
 */
export const CoverFonts = {
  Serif: "serif",
  Sans: "sans",
  Mono: "mono",
} as const;

export type CoverFont = (typeof CoverFonts)[keyof typeof CoverFonts];

export function getCoverFonts(): readonly [CoverFont] {
  return Object.values(CoverFonts) as [CoverFont];
}

export function isCoverFont(value: string): value is CoverFont {
  return getCoverFonts().includes(value as CoverFont);
}

export function coverFont_label(value: CoverFont): string {
  switch (value) {
    case CoverFonts.Serif:
      return "Serif";
    case CoverFonts.Sans:
      return "Sans";
    case CoverFonts.Mono:
      return "Mono";
    default:
      return exhaustiveGuard(value);
  }
}
