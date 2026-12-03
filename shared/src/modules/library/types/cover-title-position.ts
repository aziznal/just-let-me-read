import { exhaustiveGuard } from "../../../result";

/**
 * Where the title sits on a cover and along a spine.
 */
export const CoverTitlePositions = {
  Top: "top",
  Center: "center",
  Bottom: "bottom",
} as const;

export type CoverTitlePosition = (typeof CoverTitlePositions)[keyof typeof CoverTitlePositions];

export function getCoverTitlePositions(): readonly [CoverTitlePosition] {
  return Object.values(CoverTitlePositions) as [CoverTitlePosition];
}

export function isCoverTitlePosition(value: string): value is CoverTitlePosition {
  return getCoverTitlePositions().includes(value as CoverTitlePosition);
}

export function coverTitlePosition_label(value: CoverTitlePosition): string {
  switch (value) {
    case CoverTitlePositions.Top:
      return "Top";
    case CoverTitlePositions.Center:
      return "Middle";
    case CoverTitlePositions.Bottom:
      return "Bottom";
    default:
      return exhaustiveGuard(value);
  }
}
