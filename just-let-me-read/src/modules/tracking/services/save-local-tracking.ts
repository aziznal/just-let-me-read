import { jlmrDate_isoInstantNow } from "@jlmr/shared/date-and-time/iso-instant";
import type { Schema_ReadingLocation } from "@jlmr/shared/modules/reader/schemas/reading-location";
import { err, ok, tryCatch } from "@jlmr/shared/result";

import type { DatabaseClient } from "@/integrations/drizzle/drizzle-client";

import type { Schema_LibraryBook } from "../../library/schemas/library-book";
import { table_localTracking } from "../db";

/** Saves this device's spot in the book, replacing the previous one. */
export async function service_localTracking_save(
  ctx: { db: DatabaseClient },
  args: { bookId: Schema_LibraryBook["id"]; location: Schema_ReadingLocation },
) {
  const row = { bookId: args.bookId, location: args.location, updatedAt: jlmrDate_isoInstantNow() };
  const [saveError] = await tryCatch(() =>
    ctx.db
      .insert(table_localTracking)
      .values(row)
      .onConflictDoUpdate({ target: table_localTracking.bookId, set: { location: row.location, updatedAt: row.updatedAt } }),
  );
  if (saveError) return err({ reason: "local-tracking/save/upsert-failed" });

  return ok(undefined);
}
