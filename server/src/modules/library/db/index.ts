import type { Schema_Book } from "@jlmr/shared/modules/library/schemas/book";
import { integer, pgTable, primaryKey, text } from "drizzle-orm/pg-core";

import { jlmrDate_pgInstant } from "#/lib/db/date-columns.ts";
import { timestamps } from "#/lib/db/timestamps.ts";
import { table_user } from "#/modules/auth/db/index.ts";
import type { Schema_User } from "@jlmr/shared/modules/auth/schemas/user";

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
    ...timestamps,
  },
  (table) => [primaryKey({ columns: [table.userId, table.contentHash] })],
);
