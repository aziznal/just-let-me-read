import { err, ok, tryCatch } from "@jlmr/shared/result";
import { eq } from "drizzle-orm";

import type { DatabaseClient } from "@/integrations/drizzle/drizzle-client";

import type { Schema_LibraryBook } from "../../library/schemas/library-book";
import { table_localTracking } from "../db";

/**
 * This device's spot in the book and when it was saved. Both are null when the book was never
 * opened here.
 */
export async function service_localTracking_get(ctx: { db: DatabaseClient }, args: { bookId: Schema_LibraryBook["id"] }) {
  const [loadError, rows] = await tryCatch(() =>
    ctx.db
      .select({ location: table_localTracking.location, updatedAt: table_localTracking.updatedAt })
      .from(table_localTracking)
      .where(eq(table_localTracking.bookId, args.bookId))
      .limit(1),
  );
  if (loadError) return err({ reason: "local-tracking/get/load-failed" });

  return ok({ location: rows[0]?.location ?? null, updatedAt: rows[0]?.updatedAt ?? null });
}
