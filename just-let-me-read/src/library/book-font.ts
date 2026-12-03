import { type CoverFont, CoverFonts } from "@jlmr/shared/modules/library/types/cover-font";
import { exhaustiveGuard } from "@jlmr/shared/result";

/** The Android system font family for a cover typeface. */
export function bookFont_family(font: CoverFont): string {
  switch (font) {
    case CoverFonts.Serif:
      return "serif";
    case CoverFonts.Sans:
      return "sans-serif";
    case CoverFonts.Mono:
      return "monospace";
    default:
      return exhaustiveGuard(font);
  }
}
