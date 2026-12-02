import type { Schema_CreateShelf } from "@jlmr/shared/modules/library/schemas/shelf";
import { eq, sql } from "drizzle-orm";
import { err, ok } from "@jlmr/shared/result";
import type { Schema_User } from "@jlmr/shared/modules/auth/schemas/user";

import type { DatabaseClient } from "#/integrations/drizzle/drizzle-client.ts";
import { tryCatchDb } from "#/lib/try-catch-db.ts";

import { table_shelf } from "../db/index.ts";

/** Adds a shelf after the reader's last shelf. */
export async function service_shelf_create(
  ctx: { db: DatabaseClient },
  args: { userId: Schema_User["id"]; name: Schema_CreateShelf["name"] },
) {
  const [insertErr, rows] = await tryCatchDb(() =>
    ctx.db
      .insert(table_shelf)
      .values({
        userId: args.userId,
        name: args.name,
        position: sql`(select coalesce(max(${table_shelf.position}) + 1, 0) from ${table_shelf} where ${eq(table_shelf.userId, args.userId)})`,
      })
      .returning({ id: table_shelf.id, name: table_shelf.name, position: table_shelf.position }),
  );
  if (insertErr) return err({ reason: "shelf/create/insert-failed" });

  // An insert that succeeds returns its row.
  const shelf = rows[0];
  if (!shelf) return err({ reason: "shelf/create/insert-failed" });

  return ok({ shelf });
}
