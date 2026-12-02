import { constants_readingLine } from "@jlmr/shared/modules/reader/constants";
import type { Schema_ReadingLocation } from "@jlmr/shared/modules/reader/schemas/reading-location";

import { type RowLayout, pageLayout_rowAt } from "./page-layout.ts";

export type ScrollView = {
  /** The page column width at zoom 1. */
  columnWidth: number;
  viewportWidth: number;
  viewportHeight: number;
  zoom: number;
};

/** Where the page's left edge sits inside the scrolled content. Pages narrower than the box sit centered. */
export function readingLocation_pageLeft(view: ScrollView) {
  const pageWidth = view.columnWidth * view.zoom;
  return (Math.max(view.viewportWidth, pageWidth) - pageWidth) / 2;
}

export function readingLocation_fromScroll(
  layout: RowLayout,
  view: ScrollView,
  scroll: { left: number; top: number },
): Schema_ReadingLocation {
  const lineContentY = (scroll.top + readingLineY(view)) / view.zoom;
  const page = pageLayout_rowAt(layout, lineContentY);
  // rowAt keeps page in range, so the fallbacks only cover a layout with no rows.
  const pageY = (lineContentY - (layout.offsets[page] ?? 0)) / (layout.heights[page] ?? 1);
  return {
    page,
    pageY: Math.min(Math.max(pageY, 0), 1),
    zoom: view.zoom,
    centerX: (scroll.left + view.viewportWidth / 2 - readingLocation_pageLeft(view)) / (view.columnWidth * view.zoom),
  };
}

/** The reverse of `readingLocation_fromScroll`. `view.zoom` must already be the location's zoom. */
export function readingLocation_toScroll(layout: RowLayout, view: ScrollView, location: Schema_ReadingLocation) {
  // A location saved for a page the book no longer has lands on the last page.
  const page = Math.min(Math.max(location.page, 0), layout.offsets.length - 1);
  const lineContentY = (layout.offsets[page] ?? 0) + location.pageY * (layout.heights[page] ?? 0);
  return {
    left: location.centerX * view.columnWidth * view.zoom + readingLocation_pageLeft(view) - view.viewportWidth / 2,
    top: lineContentY * view.zoom - readingLineY(view),
  };
}

/** The reading line's distance from the top of the box, in CSS px. */
function readingLineY(view: ScrollView) {
  return view.viewportHeight * constants_readingLine.SCREEN_FRACTION;
}
