import type { Schema_SetBookShelf } from "@jlmr/shared/modules/library/schemas/book";
import { and, eq, sql } from "drizzle-orm";
import { err, ok } from "@jlmr/shared/result";
import type { Schema_User } from "@jlmr/shared/modules/auth/schemas/user";

import type { DatabaseClient } from "#/integrations/drizzle/drizzle-client.ts";
import { tryCatchDb } from "#/lib/try-catch-db.ts";

import { table_book, table_shelf } from "../db/index.ts";

/**
 * Puts a book on one of the reader's shelves, or on "Unsorted" for a null shelf. The move also takes
 * the book off "Recently read" and "New books" until the reader opens the book again.
 */
export async function service_library_setBookShelf(
  ctx: { db: DatabaseClient },
  args: { userId: Schema_User["id"]; contentHash: Schema_SetBookShelf["contentHash"]; shelfId: Schema_SetBookShelf["shelfId"] },
) {
  const shelfId = args.shelfId;
  if (shelfId !== null) {
    const [findErr, shelves] = await tryCatchDb(() =>
      ctx.db
        .select({ id: table_shelf.id })
        .from(table_shelf)
        .where(and(eq(table_shelf.userId, args.userId), eq(table_shelf.id, shelfId)))
        .limit(1),
    );
    if (findErr) return err({ reason: "library/set-book-shelf/load-failed" });
    if (shelves.length === 0) return err({ reason: "library/set-book-shelf/shelf-not-found" });
  }

  const [updateErr, rows] = await tryCatchDb(() =>
    ctx.db
      .update(table_book)
      .set({ shelfId, shelvedAt: sql`now()`, updatedAt: sql`now()` })
      .where(and(eq(table_book.userId, args.userId), eq(table_book.contentHash, args.contentHash)))
      .returning({ contentHash: table_book.contentHash }),
  );
  if (updateErr) return err({ reason: "library/set-book-shelf/update-failed" });
  if (rows.length === 0) return err({ reason: "library/set-book-shelf/book-not-found" });

  return ok(undefined);
}
