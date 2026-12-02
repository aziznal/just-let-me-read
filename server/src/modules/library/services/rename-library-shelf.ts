import type { Schema_RenameShelf } from "@jlmr/shared/modules/library/schemas/shelf";
import { and, eq, sql } from "drizzle-orm";
import { err, ok } from "@jlmr/shared/result";
import type { Schema_User } from "@jlmr/shared/modules/auth/schemas/user";

import type { DatabaseClient } from "#/integrations/drizzle/drizzle-client.ts";
import { tryCatchDb } from "#/lib/try-catch-db.ts";

import { table_shelf } from "../db/index.ts";

export async function service_shelf_rename(
  ctx: { db: DatabaseClient },
  args: { userId: Schema_User["id"]; id: Schema_RenameShelf["id"]; name: Schema_RenameShelf["name"] },
) {
  const [updateErr, rows] = await tryCatchDb(() =>
    ctx.db
      .update(table_shelf)
      .set({ name: args.name, updatedAt: sql`now()` })
      .where(and(eq(table_shelf.userId, args.userId), eq(table_shelf.id, args.id)))
      .returning({ id: table_shelf.id }),
  );
  if (updateErr) return err({ reason: "shelf/rename/update-failed" });
  if (rows.length === 0) return err({ reason: "shelf/rename/not-found" });

  return ok(undefined);
}
