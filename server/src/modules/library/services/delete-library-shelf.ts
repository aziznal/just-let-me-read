import type { Schema_DeleteShelf } from "@jlmr/shared/modules/library/schemas/shelf";
import { and, eq } from "drizzle-orm";
import { err, ok } from "@jlmr/shared/result";
import type { Schema_User } from "@jlmr/shared/modules/auth/schemas/user";

import type { DatabaseClient } from "#/integrations/drizzle/drizzle-client.ts";
import { tryCatchDb } from "#/lib/try-catch-db.ts";

import { table_shelf } from "../db/index.ts";

// Books point at the shelf without a cascade, so service_library_clearShelf runs first.
export async function service_shelf_delete(
  ctx: { db: DatabaseClient },
  args: { userId: Schema_User["id"]; id: Schema_DeleteShelf["id"] },
) {
  const [deleteErr, rows] = await tryCatchDb(() =>
    ctx.db
      .delete(table_shelf)
      .where(and(eq(table_shelf.userId, args.userId), eq(table_shelf.id, args.id)))
      .returning({ id: table_shelf.id }),
  );
  if (deleteErr) return err({ reason: "shelf/delete/delete-failed" });
  if (rows.length === 0) return err({ reason: "shelf/delete/not-found" });

  return ok(undefined);
}
