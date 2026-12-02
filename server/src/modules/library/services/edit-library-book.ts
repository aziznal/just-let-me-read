import type { Schema_EditBook } from "@jlmr/shared/modules/library/schemas/book";
import { and, eq, sql } from "drizzle-orm";
import { err, ok } from "@jlmr/shared/result";
import type { Schema_User } from "@jlmr/shared/modules/auth/schemas/user";

import type { DatabaseClient } from "#/integrations/drizzle/drizzle-client.ts";
import { tryCatchDb } from "#/lib/try-catch-db.ts";

import { table_book } from "../db/index.ts";

/** Sets the reader's own title and cover hue for a book. */
export async function service_library_editBook(
  ctx: { db: DatabaseClient },
  args: { userId: Schema_User["id"] } & Schema_EditBook,
) {
  const [updateErr, rows] = await tryCatchDb(() =>
    ctx.db
      .update(table_book)
      .set({ customTitle: args.customTitle, coverHue: args.coverHue, updatedAt: sql`now()` })
      .where(and(eq(table_book.userId, args.userId), eq(table_book.contentHash, args.contentHash)))
      .returning({ contentHash: table_book.contentHash }),
  );
  if (updateErr) return err({ reason: "library/edit-book/update-failed" });
  if (rows.length === 0) return err({ reason: "library/edit-book/not-found" });

  return ok(undefined);
}
