import PdfPages from "../../modules/pdf-pages";

// Pages scanned for the Margins preset, starting at the current page. Books shift the text
// block left and right on alternating pages, so one page alone would make the zoom jump
// from page to page. Four pages cover two spreads and skip past a blank or picture-only page.
const PAGES_TO_SCAN = 4;

// Breathing room kept on each side of the text, as a fraction of the page width.
const PADDING = 0.02;

export type HorizontalBand = { left: number; right: number };

/**
 * The horizontal band, as fractions of the page width, that holds the printed content of the
 * page at `pageIndex` and the next few pages. Resolves with the whole page when every scanned
 * page is blank.
 */
export async function findMarginBand(
  bookUri: string,
  pageIndex: number,
  pageCount: number,
): Promise<HorizontalBand> {
  const lastPage = Math.min(pageIndex + PAGES_TO_SCAN, pageCount);
  const bounds = [];
  // One page at a time. The native side opens the PDF per call.
  for (let i = pageIndex; i < lastPage; i++) {
    const pageBounds = await PdfPages.getContentBounds(bookUri, i);
    if (pageBounds !== null) bounds.push(pageBounds);
  }
  if (bounds.length === 0) return { left: 0, right: 1 };

  return {
    left: Math.max(0, Math.min(...bounds.map((b) => b.left)) - PADDING),
    right: Math.min(1, Math.max(...bounds.map((b) => b.right)) + PADDING),
  };
}
