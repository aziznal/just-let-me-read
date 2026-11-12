import { type RowLayout, rowAt } from "./pageLayout";

/**
 * Where the reader is in a book, independent of screen size (PROJECT.md Q3). Every field is
 * relative to the page, so a location taken on the tablet means the same spot on a screen of
 * another width or orientation.
 */
export type ReadingLocation = {
  /** Zero-based index of the page at the top of the screen. */
  page: number;
  /** How far down that page the top of the screen sits, from 0 (page top) to 1 (row bottom, gap included). */
  pageY: number;
  /** 1 means the page width fills the screen width. */
  zoom: number;
  /** The point of the page width at the screen's horizontal center, from 0 (left edge) to 1 (right edge). */
  centerX: number;
};

/**
 * Converts the viewport transform into a location. A content point at (x, y) shows on screen
 * at (offsetX + zoom * x, offsetY + zoom * y), and `width` is the page width at zoom 1.
 */
export function locationFromTransform(
  layout: RowLayout,
  width: number,
  zoom: number,
  offsetX: number,
  offsetY: number,
): ReadingLocation {
  "worklet";
  const topContentY = -offsetY / zoom;
  const page = rowAt(layout, topContentY);
  const pageY = (topContentY - layout.offsets[page]) / layout.heights[page];
  return {
    page,
    pageY: Math.min(Math.max(pageY, 0), 1),
    zoom,
    centerX: (width / 2 - offsetX) / zoom / width,
  };
}
