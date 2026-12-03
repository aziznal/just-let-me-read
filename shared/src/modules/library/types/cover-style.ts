import { exhaustiveGuard } from "../../../result";

/**
 * How a generated cover is drawn.
 * - `cloth`: a cloth cover with a darker spine edge.
 * - `band`: a solid cover with the title on a contrasting band.
 * - `minimal`: a plain cover with a small title.
 * - `frame`: a cover with a double frame around the title.
 */
export const CoverStyles = {
  Cloth: "cloth",
  Band: "band",
  Minimal: "minimal",
  Frame: "frame",
} as const;

export type CoverStyle = (typeof CoverStyles)[keyof typeof CoverStyles];

export function getCoverStyles(): readonly [CoverStyle] {
  return Object.values(CoverStyles) as [CoverStyle];
}

export function isCoverStyle(value: string): value is CoverStyle {
  return getCoverStyles().includes(value as CoverStyle);
}

export function coverStyle_label(value: CoverStyle): string {
  switch (value) {
    case CoverStyles.Cloth:
      return "Cloth";
    case CoverStyles.Band:
      return "Band";
    case CoverStyles.Minimal:
      return "Minimal";
    case CoverStyles.Frame:
      return "Frame";
    default:
      return exhaustiveGuard(value);
  }
}
