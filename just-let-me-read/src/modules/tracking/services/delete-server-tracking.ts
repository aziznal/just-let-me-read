import type { Schema_User } from "@jlmr/shared/modules/auth/schemas/user";
import type { Schema_ReadingSession } from "@jlmr/shared/modules/reading-session/schemas/reading-session";
import { err, ok, tryCatch } from "@jlmr/shared/result";
import { and, eq, or } from "drizzle-orm";

import type { DatabaseClient } from "@/integrations/drizzle/drizzle-client";

import { table_serverTracking } from "../db";

/**
 * Deletes the sessions the server accepted. A session that grew while the request was in flight
 * has a later end time than the one sent, so its row stays and goes out with the next send.
 */
export async function service_serverTracking_deleteSent(
  ctx: { db: DatabaseClient },
  args: { userId: Schema_User["id"]; sessions: Pick<Schema_ReadingSession, "id" | "endedAt">[] },
) {
  const [deleteError] = await tryCatch(() =>
    ctx.db
      .delete(table_serverTracking)
      .where(
        and(
          eq(table_serverTracking.userId, args.userId),
          or(
            ...args.sessions.map((session) =>
              and(eq(table_serverTracking.id, session.id), eq(table_serverTracking.endedAt, session.endedAt)),
            ),
          ),
        ),
      ),
  );
  if (deleteError) return err({ reason: "server-tracking/delete-sent/delete-failed" });

  return ok(undefined);
}
