import { Directory, File, Paths } from "expo-file-system";

import type { Schema_LibraryBook } from "./schemas/library-book";

// Each book is one PDF in library/pdfs/ inside the app's document folder, named by the book's id.
// Android never clears the document folder on its own. The library_book table lists the books.
//
// Docs: https://docs.expo.dev/versions/v58.0.0/sdk/filesystem/

// A function rather than a module constant. A release build loads every route in Node to export
// the web server manifest (app.json web.output), and File and Directory do not exist there.
export const pdfsFolder = () => new Directory(Paths.document, "library", "pdfs");

/** The file:// URI of the book's PDF. Built from the id, so the table stores no paths. */
export function bookFileUri(bookId: Schema_LibraryBook["id"]): string {
  return new File(pdfsFolder(), `${bookId}.pdf`).uri;
}
