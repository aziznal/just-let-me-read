import { jlmrDate_isoInstantNow } from "@jlmr/shared/date-and-time/iso-instant";
import type { Schema_SaveReadingSessions } from "@jlmr/shared/modules/reading-session/schemas/reading-session";
import { err, ok } from "@jlmr/shared/result";
import { sql } from "drizzle-orm";
import type { PgColumn } from "drizzle-orm/pg-core";

import type { DatabaseClient } from "#/integrations/drizzle/drizzle-client.ts";
import { tryCatchDb } from "#/lib/try-catch-db.ts";
import type { Schema_User } from "@jlmr/shared/modules/auth/schemas/user";

import { table_readingSession } from "../db/index.ts";

// The row Postgres would have inserted, inside an on conflict update.
// Docs: https://www.postgresql.org/docs/current/sql-insert.html#SQL-ON-CONFLICT
const excluded = (column: PgColumn) => sql`excluded.${sql.identifier(column.name)}`;

// The device and every book must exist for the user first, through service_device_register and
// service_library_saveBooks.
export async function service_readingSession_save(
  ctx: { db: DatabaseClient },
  args: {
    userId: Schema_User["id"];
    deviceId: Schema_SaveReadingSessions["deviceId"];
    sessions: Schema_SaveReadingSessions["sessions"];
  },
) {
  // A device clock set ahead would make its sessions the newest forever, so no time may pass the
  // server's own clock (LS7). Iso instants compare as strings.
  const now = jlmrDate_isoInstantNow();
  const rows = args.sessions.map((session) => {
    const endedAt = session.endedAt < now ? session.endedAt : now;
    const startedAt = session.startedAt < endedAt ? session.startedAt : endedAt;

    return {
      userId: args.userId,
      id: session.id,
      deviceId: args.deviceId,
      bookContentHash: session.book.contentHash,
      startLocation: session.startLocation,
      endLocation: session.endLocation,
      furthestPage: session.furthestPage,
      startedAt,
      endedAt,
    };
  });

  // A resent session grows the existing row. An older copy that arrives late changes nothing.
  const [upsertErr] = await tryCatchDb(() =>
    ctx.db
      .insert(table_readingSession)
      .values(rows)
      .onConflictDoUpdate({
        target: [table_readingSession.userId, table_readingSession.id],
        set: {
          endLocation: excluded(table_readingSession.endLocation),
          furthestPage: sql`greatest(${table_readingSession.furthestPage}, ${excluded(table_readingSession.furthestPage)})`,
          endedAt: excluded(table_readingSession.endedAt),
          updatedAt: sql`now()`,
        },
        setWhere: sql`${excluded(table_readingSession.endedAt)} >= ${table_readingSession.endedAt}`,
      }),
  );
  if (upsertErr) return err({ reason: "reading-session/save/upsert-failed" });

  return ok(undefined);
}
