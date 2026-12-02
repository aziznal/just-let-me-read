import type { Schema_Book } from "@jlmr/shared/modules/library/schemas/book";
import { err, ok } from "@jlmr/shared/result";
import { and, eq } from "drizzle-orm";

import type { DatabaseClient } from "#/integrations/drizzle/drizzle-client.ts";
import { tryCatchDb } from "#/lib/try-catch-db.ts";
import type { Schema_User } from "@jlmr/shared/modules/auth/schemas/user";

import { table_book } from "../db/index.ts";

// Reading sessions point at the book without a cascade, so service_readingSession_deleteBookSessions
// runs first. The PDF in storage is left to the caller, after the transaction.
export async function service_library_deleteBook(
  ctx: { db: DatabaseClient },
  args: { userId: Schema_User["id"]; contentHash: Schema_Book["contentHash"] },
) {
  const [deleteErr, rows] = await tryCatchDb(() =>
    ctx.db
      .delete(table_book)
      .where(and(eq(table_book.userId, args.userId), eq(table_book.contentHash, args.contentHash)))
      .returning({ contentHash: table_book.contentHash }),
  );
  if (deleteErr) return err({ reason: "library/delete-book/delete-failed" });
  if (rows.length === 0) return err({ reason: "library/delete-book/not-found" });

  return ok(undefined);
}
