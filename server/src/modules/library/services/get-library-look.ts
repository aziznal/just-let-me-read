import { schema_libraryLook } from "@jlmr/shared/modules/library/schemas/library-look";
import { eq } from "drizzle-orm";
import { err, ok } from "@jlmr/shared/result";
import type { Schema_User } from "@jlmr/shared/modules/auth/schemas/user";

import type { DatabaseClient } from "#/integrations/drizzle/drizzle-client.ts";
import { tryCatchDb } from "#/lib/try-catch-db.ts";

import { table_libraryLook } from "../db/index.ts";

/** The reader's library look. A reader who never saved one gets the defaults. */
export async function service_libraryLook_get(ctx: { db: DatabaseClient }, args: { userId: Schema_User["id"] }) {
  const [findErr, rows] = await tryCatchDb(() =>
    ctx.db.select({ look: table_libraryLook.look }).from(table_libraryLook).where(eq(table_libraryLook.userId, args.userId)).limit(1),
  );
  if (findErr) return err({ reason: "library-look/get/load-failed" });

  // The schema fills in any setting added after the row was saved.
  return ok({ look: schema_libraryLook.parse(rows[0]?.look ?? {}) });
}
