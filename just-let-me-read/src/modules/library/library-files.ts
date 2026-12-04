import { Directory, File, Paths } from "expo-file-system";

import type { Schema_LibraryBook } from "./schemas/library-book";

// Docs: https://docs.expo.dev/versions/v58.0.0/sdk/filesystem/

export const libraryFiles_pdfsFolder = new Directory(Paths.document, "library", "pdfs");

export function libraryFiles_bookUri(bookId: Schema_LibraryBook["id"]): string {
  return new File(libraryFiles_pdfsFolder, `${bookId}.pdf`).uri;
}

/**
 * The folder where the pdf-pages module keeps one PDF's rendered pages. The Kotlin side names the
 * folder after Java's `String.hashCode()` of the file URI, in unsigned hex (`cachedPageFile` in
 * modules/pdf-pages/.../PdfPagesModule.kt). This copy must change if the Kotlin naming changes.
 */
export function libraryFiles_pageCacheFolder(bookId: Schema_LibraryBook["id"]): Directory {
  const uri = libraryFiles_bookUri(bookId);
  let hash = 0;
  for (let index = 0; index < uri.length; index++) hash = (Math.imul(hash, 31) + uri.charCodeAt(index)) | 0;
  return new Directory(Paths.cache, "pdf-pages", (hash >>> 0).toString(16));
}
