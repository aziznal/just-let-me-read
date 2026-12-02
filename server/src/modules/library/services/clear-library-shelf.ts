import type { Schema_Shelf } from "@jlmr/shared/modules/library/schemas/shelf";
import { and, eq, sql } from "drizzle-orm";
import { err, ok } from "@jlmr/shared/result";
import type { Schema_User } from "@jlmr/shared/modules/auth/schemas/user";

import type { DatabaseClient } from "#/integrations/drizzle/drizzle-client.ts";
import { tryCatchDb } from "#/lib/try-catch-db.ts";

import { table_book } from "../db/index.ts";

/** Moves every book on one shelf to "Unsorted". */
export async function service_library_clearShelf(
  ctx: { db: DatabaseClient },
  args: { userId: Schema_User["id"]; shelfId: Schema_Shelf["id"] },
) {
  const [updateErr] = await tryCatchDb(() =>
    ctx.db
      .update(table_book)
      .set({ shelfId: null, updatedAt: sql`now()` })
      .where(and(eq(table_book.userId, args.userId), eq(table_book.shelfId, args.shelfId))),
  );
  if (updateErr) return err({ reason: "library/clear-shelf/update-failed" });

  return ok(undefined);
}
