// Re-export the native module. On web, it will be resolved to PdfPagesModule.web.ts
// and on native platforms to PdfPagesModule.ts
export { default } from './src/PdfPagesModule';
export * from './src/PdfPages.types';
