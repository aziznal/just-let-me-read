import type { Schema_Book } from "@jlmr/shared/modules/library/schemas/book";
import type { Schema_LibraryLook } from "@jlmr/shared/modules/library/schemas/library-look";
import type { Schema_Shelf } from "@jlmr/shared/modules/library/schemas/shelf";
import { foreignKey, integer, jsonb, pgTable, primaryKey, text, uuid } from "drizzle-orm/pg-core";

import { jlmrDate_pgInstant } from "#/lib/db/date-columns.ts";
import { timestamps } from "#/lib/db/timestamps.ts";
import { table_user } from "#/modules/auth/db/index.ts";
import type { Schema_User } from "@jlmr/shared/modules/auth/schemas/user";

export const table_shelf = pgTable(
  "shelf",
  {
    userId: text("user_id")
      .$type<Schema_User["id"]>()
      .notNull()
      .references(() => table_user.id, { onDelete: "cascade" }),
    id: uuid("id").$type<Schema_Shelf["id"]>().notNull().defaultRandom(),
    name: text("name").notNull(),
    position: integer("position").notNull(),
    ...timestamps,
  },
  (table) => [primaryKey({ columns: [table.userId, table.id] })],
);

export const table_book = pgTable(
  "book",
  {
    userId: text("user_id")
      .$type<Schema_User["id"]>()
      .notNull()
      .references(() => table_user.id, { onDelete: "cascade" }),
    contentHash: text("content_hash").$type<Schema_Book["contentHash"]>().notNull(),
    // The title from whichever device saw the file first.
    title: text("title").notNull(),
    pageCount: integer("page_count").notNull(),
    // The PDF's size in bytes, set when an upload starts. 200 MB fits an integer (card 03 LS30).
    fileSize: integer("file_size"),
    // Set once the server has checked the stored file against the content hash. Null means no
    // confirmed file in storage yet. The file's key is derived from the user and the hash (LS27).
    uploadedAt: jlmrDate_pgInstant("uploaded_at"),
    // Null puts the book on "Unsorted".
    shelfId: uuid("shelf_id").$type<Schema_Shelf["id"]>(),
    // When the reader last moved the book by hand. A move takes the book off "Recently read" and
    // "New books" until the reader opens the book again (card 11 LMD19).
    shelvedAt: jlmrDate_pgInstant("shelved_at"),
    // The reader's own title and cover hue. Null shows the file's title and a hue taken from it.
    customTitle: text("custom_title"),
    coverHue: integer("cover_hue"),
    ...timestamps,
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.contentHash] }),
    // The composite key keeps a book on its own user's shelves. The key does not cascade, so
    // deleting a shelf first moves its books to "Unsorted".
    foreignKey({
      name: "book_shelf_fkey",
      columns: [table.userId, table.shelfId],
      foreignColumns: [table_shelf.userId, table_shelf.id],
    }),
  ],
);

// One row per user. A user without a row sees the default look.
export const table_libraryLook = pgTable("library_look", {
  userId: text("user_id")
    .$type<Schema_User["id"]>()
    .primaryKey()
    .references(() => table_user.id, { onDelete: "cascade" }),
  // Stored as JSON and read through schema_libraryLook, so a new setting needs no migration.
  look: jsonb("look").$type<Schema_LibraryLook>().notNull(),
  ...timestamps,
});
