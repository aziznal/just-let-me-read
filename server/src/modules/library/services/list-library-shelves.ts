import { asc, eq } from "drizzle-orm";
import { err, ok } from "@jlmr/shared/result";
import type { Schema_User } from "@jlmr/shared/modules/auth/schemas/user";

import type { DatabaseClient } from "#/integrations/drizzle/drizzle-client.ts";
import { tryCatchDb } from "#/lib/try-catch-db.ts";

import { table_shelf } from "../db/index.ts";

/** The reader's shelves in display order. */
export async function service_shelf_list(ctx: { db: DatabaseClient }, args: { userId: Schema_User["id"] }) {
  const [findErr, shelves] = await tryCatchDb(() =>
    ctx.db
      .select({ id: table_shelf.id, name: table_shelf.name, position: table_shelf.position })
      .from(table_shelf)
      .where(eq(table_shelf.userId, args.userId))
      .orderBy(asc(table_shelf.position), asc(table_shelf.createdAt)),
  );
  if (findErr) return err({ reason: "shelf/list/load-failed" });

  return ok({ shelves });
}
