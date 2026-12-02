import { constants_readingLine } from "@jlmr/shared/modules/reader/constants";
import type { Schema_ReadingLocation } from "@jlmr/shared/modules/reader/schemas/reading-location";

import { type RowLayout, rowAt } from "./pageLayout";

/**
 * Converts the viewport transform into a location. A content point at (x, y) shows on screen
 * at (offsetX + zoom * x, offsetY + zoom * y), and `width` is the page width at zoom 1. The
 * location marks the page point under the reading line, a fixed fraction down the viewport.
 */
export function locationFromTransform(
  layout: RowLayout,
  width: number,
  viewportHeight: number,
  zoom: number,
  offsetX: number,
  offsetY: number,
): Schema_ReadingLocation {
  "worklet";
  const lineContentY = (viewportHeight * constants_readingLine.SCREEN_FRACTION - offsetY) / zoom;
  const page = rowAt(layout, lineContentY);
  // rowAt keeps page in range, so the fallbacks only cover a layout with no rows.
  const pageY = (lineContentY - (layout.offsets[page] ?? 0)) / (layout.heights[page] ?? 1);
  return {
    page,
    pageY: Math.min(Math.max(pageY, 0), 1),
    zoom,
    centerX: (width / 2 - offsetX) / zoom / width,
  };
}

/**
 * The reverse of `locationFromTransform`: the transform that shows `location`. The caller
 * clamps the zoom before the call and the offsets after it.
 */
export function transformFromLocation(
  layout: RowLayout,
  width: number,
  viewportHeight: number,
  location: Schema_ReadingLocation,
): { zoom: number; offsetX: number; offsetY: number } {
  "worklet";
  // A location saved for a page the book no longer has lands on the last page.
  const page = Math.min(Math.max(location.page, 0), layout.offsets.length - 1);
  const lineContentY = (layout.offsets[page] ?? 0) + location.pageY * (layout.heights[page] ?? 0);
  return {
    zoom: location.zoom,
    offsetX: width / 2 - location.centerX * width * location.zoom,
    offsetY: viewportHeight * constants_readingLine.SCREEN_FRACTION - lineContentY * location.zoom,
  };
}
