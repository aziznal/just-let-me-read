import { exhaustiveGuard } from "../../../result";

/**
 * How the cover colors are chosen from each book's hue.
 * - `varied`: a mix of dark and light covers.
 * - `deep`: dark, saturated covers.
 * - `pastel`: light, soft covers.
 * - `mono`: grey covers.
 */
export const CoverPalettes = {
  Varied: "varied",
  Deep: "deep",
  Pastel: "pastel",
  Mono: "mono",
} as const;

export type CoverPalette = (typeof CoverPalettes)[keyof typeof CoverPalettes];

export function getCoverPalettes(): readonly [CoverPalette] {
  return Object.values(CoverPalettes) as [CoverPalette];
}

export function isCoverPalette(value: string): value is CoverPalette {
  return getCoverPalettes().includes(value as CoverPalette);
}

export function coverPalette_label(value: CoverPalette): string {
  switch (value) {
    case CoverPalettes.Varied:
      return "Varied";
    case CoverPalettes.Deep:
      return "Deep";
    case CoverPalettes.Pastel:
      return "Pastel";
    case CoverPalettes.Mono:
      return "One color";
    default:
      return exhaustiveGuard(value);
  }
}
