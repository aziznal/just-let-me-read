import { NativeModule, requireNativeModule } from 'expo';

import type { ContentBounds, PageSize } from './PdfPages.types';

// Every `fileUri` is a file:// URI or a plain path. Every `pageIndex` is zero-based.
declare class PdfPagesModule extends NativeModule<{}> {
  /** Number of pages in the PDF. */
  getPageCount(fileUri: string): Promise<number>;

  /** Every page's size in PDF points, in page order. */
  getPageSizes(fileUri: string): Promise<PageSize[]>;

  /**
   * Renders one page `widthPx` pixels wide into a cached PNG and resolves with the PNG's file:// URI.
   * The height follows the page's aspect ratio.
   */
  renderPage(fileUri: string, pageIndex: number, widthPx: number): Promise<string>;

  /** The box around everything printed on the page. Resolves with null for a blank page. */
  getContentBounds(fileUri: string, pageIndex: number): Promise<ContentBounds | null>;
}

export default requireNativeModule<PdfPagesModule>('PdfPages');
