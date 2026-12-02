import type { Schema_SaveLibraryLook } from "@jlmr/shared/modules/library/schemas/library-look";
import { sql } from "drizzle-orm";
import { err, ok } from "@jlmr/shared/result";
import type { Schema_User } from "@jlmr/shared/modules/auth/schemas/user";

import type { DatabaseClient } from "#/integrations/drizzle/drizzle-client.ts";
import { tryCatchDb } from "#/lib/try-catch-db.ts";

import { table_libraryLook } from "../db/index.ts";

export async function service_libraryLook_save(
  ctx: { db: DatabaseClient },
  args: { userId: Schema_User["id"]; look: Schema_SaveLibraryLook },
) {
  const [upsertErr] = await tryCatchDb(() =>
    ctx.db
      .insert(table_libraryLook)
      .values({ userId: args.userId, look: args.look })
      .onConflictDoUpdate({ target: table_libraryLook.userId, set: { look: args.look, updatedAt: sql`now()` } }),
  );
  if (upsertErr) return err({ reason: "library-look/save/upsert-failed" });

  return ok(undefined);
}
