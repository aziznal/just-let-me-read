import type { Schema_JlmrDate_IsoInstant } from "@jlmr/shared/date-and-time/iso-instant";
import type { Schema_User } from "@jlmr/shared/modules/auth/schemas/user";
import type { Schema_ReadingLocation } from "@jlmr/shared/modules/reader/schemas/reading-location";
import type { Schema_ReadingSession } from "@jlmr/shared/modules/reading-session/schemas/reading-session";
import { integer, primaryKey, sqliteTable, text } from "drizzle-orm/sqlite-core";

import { table_libraryBook } from "../../library/db";
import type { Schema_LibraryBook } from "../../library/schemas/library-book";

// Local tracking is this device's spot in each book. The reader opens at this spot, even
// offline. Local tracking never goes to the server.
export const table_localTracking = sqliteTable("local_tracking", {
  bookId: text("book_id")
    .$type<Schema_LibraryBook["id"]>()
    .primaryKey()
    .references(() => table_libraryBook.id, { onDelete: "cascade" }),
  location: text("location", { mode: "json" }).$type<Schema_ReadingLocation>().notNull(),
  updatedAt: text("updated_at").$type<Schema_JlmrDate_IsoInstant>().notNull(),
});

// Server tracking holds the reading sessions not yet sent to the server, one row per session.
// A row is deleted once the server accepts the session. Keyed like the server's table, so one
// install signed in to two accounts keeps each account's sessions apart.
export const table_serverTracking = sqliteTable(
  "server_tracking",
  {
    userId: text("user_id").$type<Schema_User["id"]>().notNull(),
    id: text("id").$type<Schema_ReadingSession["id"]>().notNull(),
    // No cascade: a book with unsent sessions stays until the sessions are sent.
    bookId: text("book_id")
      .$type<Schema_LibraryBook["id"]>()
      .notNull()
      .references(() => table_libraryBook.id),
    startLocation: text("start_location", { mode: "json" }).$type<Schema_ReadingLocation>().notNull(),
    endLocation: text("end_location", { mode: "json" }).$type<Schema_ReadingLocation>().notNull(),
    furthestPage: integer("furthest_page").notNull(),
    startedAt: text("started_at").$type<Schema_JlmrDate_IsoInstant>().notNull(),
    endedAt: text("ended_at").$type<Schema_JlmrDate_IsoInstant>().notNull(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.id] })],
);
