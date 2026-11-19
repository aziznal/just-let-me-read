import type { Schema_Device } from "@jlmr/shared/modules/device/schemas/device";
import type { Schema_Book } from "@jlmr/shared/modules/library/schemas/book";
import type { Schema_ReadingLocation } from "@jlmr/shared/modules/reader/schemas/reading-location";
import type { Schema_ReadingSession } from "@jlmr/shared/modules/reading-session/schemas/reading-session";
import { foreignKey, index, integer, jsonb, pgTable, primaryKey, text, uuid } from "drizzle-orm/pg-core";

import { jlmrDate_pgInstant } from "#/lib/db/date-columns.ts";
import { timestamps } from "#/lib/db/timestamps.ts";
import { table_user } from "#/modules/auth/db/index.ts";
import type { Schema_User } from "@jlmr/shared/modules/auth/schemas/user";
import { table_device } from "#/modules/device/db/index.ts";
import { table_book } from "#/modules/library/db/index.ts";

export const table_readingSession = pgTable(
  "reading_session",
  {
    userId: text("user_id")
      .$type<Schema_User["id"]>()
      .notNull()
      .references(() => table_user.id, { onDelete: "cascade" }),
    // The app chooses the id and resends a growing session, so a resend updates the same row.
    id: uuid("id").$type<Schema_ReadingSession["id"]>().notNull(),
    deviceId: uuid("device_id").$type<Schema_Device["id"]>().notNull(),
    bookContentHash: text("book_content_hash").$type<Schema_Book["contentHash"]>().notNull(),
    startLocation: jsonb("start_location").$type<Schema_ReadingLocation>().notNull(),
    endLocation: jsonb("end_location").$type<Schema_ReadingLocation>().notNull(),
    furthestPage: integer("furthest_page").notNull(),
    // Device times. The server clamps endedAt to its own now() when the session arrives.
    startedAt: jlmrDate_pgInstant("started_at").notNull(),
    endedAt: jlmrDate_pgInstant("ended_at").notNull(),
    ...timestamps,
  },
  (table) => [
    // Keyed by user, so a client that sends another user's session id cannot touch that row.
    primaryKey({ columns: [table.userId, table.id] }),
    // The composite keys tie the device and the book to the session's own user. Deleting a device
    // or a book never deletes reading history, so neither key cascades.
    foreignKey({
      name: "reading_session_device_fkey",
      columns: [table.userId, table.deviceId],
      foreignColumns: [table_device.userId, table_device.id],
    }),
    foreignKey({
      name: "reading_session_book_fkey",
      columns: [table.userId, table.bookContentHash],
      foreignColumns: [table_book.userId, table_book.contentHash],
    }),
    // The resume point and the library's last-read book: the latest session per user.
    index("reading_session_user_id_ended_at_idx").on(table.userId, table.endedAt),
    // Each device's spot in a book: the latest session per book and device.
    index("reading_session_book_device_ended_at_idx").on(
      table.userId,
      table.bookContentHash,
      table.deviceId,
      table.endedAt,
    ),
  ],
);
