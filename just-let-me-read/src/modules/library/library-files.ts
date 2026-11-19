import { Directory, File, Paths } from "expo-file-system";

import type { Schema_LibraryBook } from "./schemas/library-book";

// Docs: https://docs.expo.dev/versions/v58.0.0/sdk/filesystem/

export const pdfsFolder = new Directory(Paths.document, "library", "pdfs");

export function bookFileUri(bookId: Schema_LibraryBook["id"]): string {
  return new File(pdfsFolder, `${bookId}.pdf`).uri;
}
