import type { Schema_User } from "@jlmr/shared/modules/auth/schemas/user";
import { err, ok, tryCatch } from "@jlmr/shared/result";
import { and, eq } from "drizzle-orm";

import type { DatabaseClient } from "@/integrations/drizzle/drizzle-client";

import { table_bookRemoval } from "../db";
import type { Schema_LibraryBook } from "../schemas/library-book";

/** Forgets that the user removed a book from this device, so the downloader fetches it again. */
export async function service_bookRemoval_clear(
  ctx: { db: DatabaseClient },
  args: { userId: Schema_User["id"]; contentHash: Schema_LibraryBook["contentHash"] },
) {
  const [deleteError] = await tryCatch(() =>
    ctx.db
      .delete(table_bookRemoval)
      .where(and(eq(table_bookRemoval.userId, args.userId), eq(table_bookRemoval.contentHash, args.contentHash))),
  );
  if (deleteError) return err({ reason: "book-removal/clear/delete-failed" });

  return ok(undefined);
}
