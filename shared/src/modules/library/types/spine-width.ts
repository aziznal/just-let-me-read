/**
 * How thick a spine is on the shelf.
 * - `pages`: thicker for books with more pages.
 * - `even`: every spine the same thickness.
 */
export const SpineWidths = {
  Pages: "pages",
  Even: "even",
} as const;

export type SpineWidth = (typeof SpineWidths)[keyof typeof SpineWidths];

export function getSpineWidths(): readonly [SpineWidth] {
  return Object.values(SpineWidths) as [SpineWidth];
}

export function isSpineWidth(value: string): value is SpineWidth {
  return getSpineWidths().includes(value as SpineWidth);
}
