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

// One row per book whose PDF the server has confirmed for the user (card 03 U4). A book with no row
// for the signed-in user is waiting to upload. Keyed by the user, because one install can sign in
// to two accounts, and each account needs its own copy on the server.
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
