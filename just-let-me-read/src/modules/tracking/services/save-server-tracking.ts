import type { Schema_User } from "@jlmr/shared/modules/auth/schemas/user";
import type { Schema_ReadingSession } from "@jlmr/shared/modules/reading-session/schemas/reading-session";
import { err, ok, tryCatch } from "@jlmr/shared/result";

import type { DatabaseClient } from "@/integrations/drizzle/drizzle-client";

import type { Schema_LibraryBook } from "../../library/schemas/library-book";
import { table_serverTracking } from "../db";

/** Saves a reading session until it is sent, replacing the session's earlier save. */
export async function service_serverTracking_save(
  ctx: { db: DatabaseClient },
  args: { userId: Schema_User["id"]; bookId: Schema_LibraryBook["id"]; session: Schema_ReadingSession },
) {
  const [saveError] = await tryCatch(() =>
    ctx.db
      .insert(table_serverTracking)
      .values({ userId: args.userId, bookId: args.bookId, ...args.session })
      .onConflictDoUpdate({
        target: [table_serverTracking.userId, table_serverTracking.id],
        set: {
          endLocation: args.session.endLocation,
          furthestPage: args.session.furthestPage,
          endedAt: args.session.endedAt,
        },
      }),
  );
  if (saveError) return err({ reason: "server-tracking/save/upsert-failed" });

  return ok(undefined);
}
