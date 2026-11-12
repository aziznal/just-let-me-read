import { NativeModule, requireNativeModule } from 'expo';

declare class PdfPagesModule extends NativeModule<{}> {
  /** Number of pages in the PDF at `fileUri` (a file:// URI or a plain path). */
  getPageCount(fileUri: string): Promise<number>;
}

export default requireNativeModule<PdfPagesModule>('PdfPages');
