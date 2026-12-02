import type * as Pdfjs from "pdfjs-dist";

let loaded: Promise<typeof Pdfjs> | null = null;

/**
 * pdf.js, loaded on first use. pdf.js reads browser APIs when it loads, so the server never
 * imports it. pdf.js parses PDFs in a web worker, and Vite serves the worker file as its own URL.
 * Docs: https://github.com/mozilla/pdf.js/wiki/Setup-pdf.js-in-a-website
 */
export function loadPdfjs() {
  loaded ??= Promise.all([import("pdfjs-dist"), import("pdfjs-dist/build/pdf.worker.min.mjs?url")]).then(
    ([pdfjs, worker]) => {
      pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
      return pdfjs;
    },
  );
  return loaded;
}
