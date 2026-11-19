import type { Schema_Book } from "@jlmr/shared/modules/library/schemas/book";
import { err, ok } from "@jlmr/shared/result";

import type { DatabaseClient } from "#/integrations/drizzle/drizzle-client.ts";
import { tryCatchDb } from "#/lib/try-catch-db.ts";
import type { Schema_User } from "@jlmr/shared/modules/auth/schemas/user";

import { table_book } from "../db/index.ts";

// Creates each book the server has not seen. A book that exists keeps the title and page count it
// arrived with first.
export async function service_library_saveBooks(
  ctx: { db: DatabaseClient },
  args: { userId: Schema_User["id"]; books: Schema_Book[] },
) {
  const unique = [...new Map(args.books.map((book) => [book.contentHash, book])).values()];
  if (unique.length === 0) return ok(undefined);

  const [insertErr] = await tryCatchDb(() =>
    ctx.db
      .insert(table_book)
      .values(unique.map((book) => ({ userId: args.userId, ...book })))
      .onConflictDoNothing(),
  );
  if (insertErr) return err({ reason: "library/save-books/insert-failed" });

  return ok(undefined);
}
