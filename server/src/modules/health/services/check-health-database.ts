import { sql } from "drizzle-orm";
import { err, ok } from "@jlmr/shared/result";
import { jlmrDate_dateToIsoInstant } from "@jlmr/shared/date-and-time/iso-instant";

import type { DatabaseClient } from "#/integrations/drizzle/drizzle-client.ts";
import { tryCatchDb } from "#/lib/try-catch-db.ts";

export async function service_health_checkDatabase(ctx: { db: DatabaseClient }) {
  const [queryErr, rows] = await tryCatchDb(() => ctx.db.execute<{ now: string }>(sql`select now() as now`));
  if (queryErr) return err({ reason: "health/check-database/query-failed" });

  const row = rows[0];
  if (!row) return err({ reason: "health/check-database/no-row" });

  const [dateErr, databaseTime] = jlmrDate_dateToIsoInstant(new Date(row.now));
  if (dateErr) return err({ reason: "health/check-database/unreadable-time" });

  return ok({ databaseTime });
}
