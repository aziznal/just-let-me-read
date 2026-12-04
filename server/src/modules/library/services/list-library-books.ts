import { err, ok } from "@jlmr/shared/result";
import { asc, eq, max } from "drizzle-orm";

import type { DatabaseClient } from "#/integrations/drizzle/drizzle-client.ts";
import { tryCatchDb } from "#/lib/try-catch-db.ts";
import type { Schema_User } from "@jlmr/shared/modules/auth/schemas/user";
import type { Schema_ListedBook } from "@jlmr/shared/modules/library/schemas/book";
import { table_readingSession } from "#/modules/reading-session/db/index.ts";

import { table_book } from "../db/index.ts";

/**
 * Every book of the user, oldest first. A null `uploadedAt` means storage holds no checked file yet.
 * `furthestPage` and `lastReadAt` come from the book's reading sessions on every device, and are
 * null for a book nobody has opened. `shelfId`, `customTitle` and `coverHue` are the reader's own
 * choices, null when unset.
 */
export async function service_library_listBooks(ctx: { db: DatabaseClient }, args: { userId: Schema_User["id"] }) {
  const reading = ctx.db
    .select({
      contentHash: table_readingSession.bookContentHash,
      furthestPage: max(table_readingSession.furthestPage).as("furthest_page"),
      lastReadAt: max(table_readingSession.endedAt).as("last_read_at"),
    })
    .from(table_readingSession)
    .where(eq(table_readingSession.userId, args.userId))
    .groupBy(table_readingSession.bookContentHash)
    .as("reading");

  const [findErr, books] = await tryCatchDb(() =>
    ctx.db
      .select({
        contentHash: table_book.contentHash,
        title: table_book.title,
        pageCount: table_book.pageCount,
        fileSize: table_book.fileSize,
        uploadedAt: table_book.uploadedAt,
        shelfId: table_book.shelfId,
        shelvedAt: table_book.shelvedAt,
        customTitle: table_book.customTitle,
        coverHue: table_book.coverHue,
        furthestPage: reading.furthestPage,
        lastReadAt: reading.lastReadAt,
      })
      .from(table_book)
      .leftJoin(reading, eq(reading.contentHash, table_book.contentHash))
      .where(eq(table_book.userId, args.userId))
      .orderBy(asc(table_book.createdAt)),
  );
  if (findErr) return err({ reason: "library/list-books/load-failed" });

  return ok({ books: books satisfies Schema_ListedBook[] });
}
