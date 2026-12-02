import { constants_readerLayout } from "./constants.ts";

export type PageSize = { width: number; height: number };

export type RowLayout = {
  /** Height of each row at zoom 1: the page fitted to the column width, plus the page gap. */
  heights: number[];
  /** Distance from the top of the list to the top of each row, at zoom 1. */
  offsets: number[];
};

export function pageLayout_compute(pageSizes: PageSize[], columnWidth: number): RowLayout {
  const heights = pageSizes.map((size) => (columnWidth * size.height) / size.width + constants_readerLayout.PAGE_GAP);
  const offsets: number[] = [];
  let offset = 0;
  for (const height of heights) {
    offsets.push(offset);
    offset += height;
  }
  return { heights, offsets };
}

/** Index of the row that contains `contentY`, with a binary search. Clamps to the first and last row. */
export function pageLayout_rowAt(layout: RowLayout, contentY: number): number {
  let low = 0;
  let high = layout.offsets.length - 1;
  while (low < high) {
    const middle = Math.ceil((low + high) / 2);
    if ((layout.offsets[middle] ?? Infinity) <= contentY) low = middle;
    else high = middle - 1;
  }
  return low;
}
