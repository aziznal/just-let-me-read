import type { Schema_ReorderShelves } from "@jlmr/shared/modules/library/schemas/shelf";
import { and, eq, sql } from "drizzle-orm";
import { err, ok } from "@jlmr/shared/result";
import type { Schema_User } from "@jlmr/shared/modules/auth/schemas/user";

import type { DatabaseClient } from "#/integrations/drizzle/drizzle-client.ts";
import { tryCatchDb } from "#/lib/try-catch-db.ts";

import { table_shelf } from "../db/index.ts";

/**
 * Gives each shelf its index in `ids` as its position. `ids` must name every shelf of the reader
 * once, so a client with a stale list cannot leave two shelves on one position. The writes must run
 * in one transaction, which the caller opens.
 */
export async function service_shelf_reorder(
  ctx: { db: DatabaseClient },
  args: { userId: Schema_User["id"]; ids: Schema_ReorderShelves["ids"] },
) {
  const [findErr, rows] = await tryCatchDb(() =>
    ctx.db.select({ id: table_shelf.id }).from(table_shelf).where(eq(table_shelf.userId, args.userId)),
  );
  if (findErr) return err({ reason: "shelf/reorder/load-failed" });

  const wanted = new Set(args.ids);
  if (wanted.size !== args.ids.length || wanted.size !== rows.length || rows.some((row) => !wanted.has(row.id))) {
    return err({ reason: "shelf/reorder/stale-list" });
  }

  for (const [position, id] of args.ids.entries()) {
    const [updateErr] = await tryCatchDb(() =>
      ctx.db
        .update(table_shelf)
        .set({ position, updatedAt: sql`now()` })
        .where(and(eq(table_shelf.userId, args.userId), eq(table_shelf.id, id))),
    );
    if (updateErr) return err({ reason: "shelf/reorder/update-failed" });
  }

  return ok(undefined);
}
