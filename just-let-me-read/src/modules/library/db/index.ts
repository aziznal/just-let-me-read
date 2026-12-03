import type { Schema_JlmrDate_IsoInstant } from "@jlmr/shared/date-and-time/iso-instant";
import type { Schema_User } from "@jlmr/shared/modules/auth/schemas/user";
import { integer, primaryKey, sqliteTable, text } from "drizzle-orm/sqlite-core";

import type { Schema_LibraryBook } from "../schemas/library-book";

export const table_libraryBook = sqliteTable("library_book", {
  // Names the PDF file in the pdfs folder.
  id: text("id").$type<Schema_LibraryBook["id"]>().primaryKey(),
  contentHash: text("content_hash").$type<Schema_LibraryBook["contentHash"]>().notNull(),
  title: text("title").notNull(),
  pageCount: integer("page_count").notNull(),
  addedAt: text("added_at").$type<Schema_JlmrDate_IsoInstant>().notNull(),
});

// One row per book whose PDF the server has confirmed for the user. A book with no row for the
// signed-in user is waiting to upload. Keyed by the user, because one install can sign in to two
// accounts, and each account needs its own copy on the server.
export const table_bookUpload = sqliteTable(
  "book_upload",
  {
    userId: text("user_id").$type<Schema_User["id"]>().notNull(),
    bookId: text("book_id")
      .$type<Schema_LibraryBook["id"]>()
      .notNull()
      .references(() => table_libraryBook.id, { onDelete: "cascade" }),
    uploadedAt: text("uploaded_at").$type<Schema_JlmrDate_IsoInstant>().notNull(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.bookId] })],
);

// One row per book the user removed from this device with "Remove from this device". The
// downloader skips these books, so a removed book stays off the device until the user taps it.
// Keyed by the user, because the same book can be wanted by one account and removed by another.
export const table_bookRemoval = sqliteTable(
  "book_removal",
  {
    userId: text("user_id").$type<Schema_User["id"]>().notNull(),
    contentHash: text("content_hash").$type<Schema_LibraryBook["contentHash"]>().notNull(),
    removedAt: text("removed_at").$type<Schema_JlmrDate_IsoInstant>().notNull(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.contentHash] })],
);
