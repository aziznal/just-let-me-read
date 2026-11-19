import { err, ok, tryCatch } from "@jlmr/shared/result";
import { desc } from "drizzle-orm";

import type { DatabaseClient } from "@/integrations/drizzle/drizzle-client";

import { table_localTracking } from "../db";

/** The book last read on this device, with its spot. `lastRead` is null before the first spot. */
export async function service_localTracking_getLastRead(ctx: { db: DatabaseClient }) {
  const [loadError, rows] = await tryCatch(() =>
    ctx.db.select().from(table_localTracking).orderBy(desc(table_localTracking.updatedAt)).limit(1),
  );
  if (loadError) return err({ reason: "local-tracking/get-last-read/load-failed" });

  return ok({ lastRead: rows[0] ?? null });
}
