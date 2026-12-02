import type { PDFDocumentProxy } from "pdfjs-dist";

import { constants_contentBounds } from "./constants.ts";

export type HorizontalBand = { left: number; right: number };

/**
 * The horizontal band, as fractions of the page width, that holds the printed content of the page
 * at `pageIndex` and the next few pages. Books shift the text block on alternating pages, so one
 * page alone would make the zoom jump. Resolves with the whole page when every scanned page is blank.
 */
export async function contentBounds_findMarginBand(pdf: PDFDocumentProxy, pageIndex: number): Promise<HorizontalBand> {
  const lastPage = Math.min(pageIndex + constants_contentBounds.PAGES_TO_SCAN, pdf.numPages);
  const bands: HorizontalBand[] = [];
  for (let index = pageIndex; index < lastPage; index++) {
    const band = await pageInkBand(pdf, index);
    if (band !== null) bands.push(band);
  }
  if (bands.length === 0) return { left: 0, right: 1 };

  return {
    left: Math.max(0, Math.min(...bands.map((band) => band.left)) - constants_contentBounds.PADDING),
    right: Math.min(1, Math.max(...bands.map((band) => band.right)) + constants_contentBounds.PADDING),
  };
}

async function pageInkBand(pdf: PDFDocumentProxy, pageIndex: number): Promise<HorizontalBand | null> {
  const page = await pdf.getPage(pageIndex + 1);
  const unscaled = page.getViewport({ scale: 1 });
  const viewport = page.getViewport({ scale: constants_contentBounds.SCAN_WIDTH_PX / unscaled.width });
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(viewport.width);
  canvas.height = Math.round(viewport.height);
  await page.render({ canvas, viewport }).promise;
  const context = canvas.getContext("2d");
  if (context === null) return null;
  const { data, width, height } = context.getImageData(0, 0, canvas.width, canvas.height);

  const inkPerColumn = new Array<number>(width).fill(0);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      // pdf.js leaves paper with no background transparent, so a clear pixel counts as paper.
      if (data[i + 3]! > 0 && Math.min(data[i]!, data[i + 1]!, data[i + 2]!) < constants_contentBounds.INK_THRESHOLD) {
        inkPerColumn[x]!++;
      }
    }
  }
  const left = inkPerColumn.findIndex((count) => count >= constants_contentBounds.MIN_INK_PIXELS);
  if (left === -1) return null;
  const right = inkPerColumn.findLastIndex((count) => count >= constants_contentBounds.MIN_INK_PIXELS) + 1;
  return { left: left / width, right: right / width };
}
