import type { Schema_ListedBook } from "@jlmr/shared/modules/library/schemas/book";
import { type LibraryBook, libraryBook_from } from "@jlmr/shared/modules/library/library-book";

import type { MissingBook } from "@/modules/library/book-downloader";
import type { Schema_LibraryBook } from "@/modules/library/schemas/library-book";

/**
 * One book on the Android library screen: the shared library view of the book, plus where its
 * file lives. A book can be on this device, on the server only, or both.
 */
export type LibraryEntry = {
  book: LibraryBook;
  /** The copy on this device. Null for a book that is on the server only. */
  local: Schema_LibraryBook | null;
  /** The file waiting on the server. Null for a book on this device, or one never uploaded. */
  serverFile: MissingBook | null;
  /** True when the server knows the book, so edits, moves and deletes reach every device. */
  onServer: boolean;
};

/**
 * Merges the server's list with this device's books. The server's list carries titles, colors,
 * shelves and reading progress. A book only on this device shows with its file's title.
 */
export function libraryEntries_merge(args: {
  local: Schema_LibraryBook[];
  server: Schema_ListedBook[] | null;
  serverOnly: MissingBook[];
}): LibraryEntry[] {
  const localByHash = new Map(args.local.map((book) => [book.contentHash, book]));
  const fileByHash = new Map(args.serverOnly.map((book) => [book.contentHash, book]));
  const entries: LibraryEntry[] = (args.server ?? []).map((book) => ({
    book: libraryBook_from(book),
    local: localByHash.get(book.contentHash) ?? null,
    serverFile: localByHash.has(book.contentHash) ? null : (fileByHash.get(book.contentHash) ?? null),
    onServer: true,
  }));
  const listed = new Set(entries.map((entry) => entry.book.contentHash));
  for (const book of args.local) {
    if (listed.has(book.contentHash)) continue;
    entries.push({
      book: libraryBook_from({
        contentHash: book.contentHash,
        title: book.title,
        customTitle: null,
        coverHue: null,
        pageCount: book.pageCount,
        furthestPage: null,
        lastReadAt: null,
        shelfId: null,
        shelvedAt: null,
        uploadedAt: null,
      }),
      local: book,
      serverFile: null,
      onServer: false,
    });
  }
  return entries;
}
