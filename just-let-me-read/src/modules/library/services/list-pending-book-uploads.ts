import type { Schema_User } from "@jlmr/shared/modules/auth/schemas/user";
import { err, ok, tryCatch } from "@jlmr/shared/result";
import { and, asc, eq, isNull } from "drizzle-orm";

import type { DatabaseClient } from "@/integrations/drizzle/drizzle-client";

import { table_bookUpload, table_libraryBook } from "../db";

/** The books whose PDF the server has not confirmed for the user, oldest first. */
export async function service_bookUpload_listPending(
  ctx: { db: DatabaseClient },
  args: { userId: Schema_User["id"]; limit: number },
) {
  const [loadError, rows] = await tryCatch(() =>
    ctx.db
      .select({ book: table_libraryBook })
      .from(table_libraryBook)
      .leftJoin(
        table_bookUpload,
        and(eq(table_bookUpload.bookId, table_libraryBook.id), eq(table_bookUpload.userId, args.userId)),
      )
      .where(isNull(table_bookUpload.bookId))
      .orderBy(asc(table_libraryBook.addedAt))
      .limit(args.limit),
  );
  if (loadError) return err({ reason: "book-upload/list-pending/load-failed" });

  return ok(rows.map((row) => row.book));
}
