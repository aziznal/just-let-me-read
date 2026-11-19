import type { PageSize } from "../../modules/pdf-pages";

// Space below each page, in dp. Part of each row's height, so row offsets stay exact.
export const PAGE_GAP = 8;

export type RowLayout = {
  /** Height of each row in dp: the page fitted to the page width, plus PAGE_GAP. */
  heights: number[];
  /** Distance from the top of the list to the top of each row, in dp. */
  offsets: number[];
};

export function computeRowLayout(
  pageSizes: PageSize[],
  pageWidth: number,
): RowLayout {
  const heights = pageSizes.map(
    (size) => (pageWidth * size.height) / size.width + PAGE_GAP,
  );
  const offsets: number[] = [];
  let offset = 0;
  for (const height of heights) {
    offsets.push(offset);
    offset += height;
  }
  return { heights, offsets };
}

/**
 * Index of the row that contains `contentY`. Clamps to the first and last row.
 * Runs on the UI thread on every frame of a pan, so it uses a binary search.
 */
export function rowAt(layout: RowLayout, contentY: number): number {
  "worklet";
  let low = 0;
  let high = layout.offsets.length - 1;
  while (low < high) {
    const middle = Math.ceil((low + high) / 2);
    if ((layout.offsets[middle] ?? Infinity) <= contentY) low = middle;
    else high = middle - 1;
  }
  return low;
}
