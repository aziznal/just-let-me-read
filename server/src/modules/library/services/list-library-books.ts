import { err, ok } from "@jlmr/shared/result";
import { asc, eq } from "drizzle-orm";

import type { DatabaseClient } from "#/integrations/drizzle/drizzle-client.ts";
import { tryCatchDb } from "#/lib/try-catch-db.ts";
import type { Schema_User } from "@jlmr/shared/modules/auth/schemas/user";

import { table_book } from "../db/index.ts";

/** Every book of the user, oldest first. A null `uploadedAt` means storage holds no checked file yet. */
export async function service_library_listBooks(ctx: { db: DatabaseClient }, args: { userId: Schema_User["id"] }) {
  const [findErr, books] = await tryCatchDb(() =>
    ctx.db
      .select({
        contentHash: table_book.contentHash,
        title: table_book.title,
        pageCount: table_book.pageCount,
        fileSize: table_book.fileSize,
        uploadedAt: table_book.uploadedAt,
      })
      .from(table_book)
      .where(eq(table_book.userId, args.userId))
      .orderBy(asc(table_book.createdAt)),
  );
  if (findErr) return err({ reason: "library/list-books/load-failed" });

  return ok({ books });
}
