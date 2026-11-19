import { constants_readingSessionSync } from "@jlmr/shared/modules/reading-session/constants";
import type { Schema_User } from "@jlmr/shared/modules/auth/schemas/user";
import { err, ok, tryCatch } from "@jlmr/shared/result";
import { asc, eq } from "drizzle-orm";

import type { DatabaseClient } from "@/integrations/drizzle/drizzle-client";

import { table_libraryBook } from "../../library/db";
import { table_serverTracking } from "../db";

/** The user's oldest unsent sessions, one batch at most, each with the book it belongs to. */
export async function service_serverTracking_listUnsent(ctx: { db: DatabaseClient }, args: { userId: Schema_User["id"] }) {
  const [loadError, sessions] = await tryCatch(() =>
    ctx.db
      .select({
        id: table_serverTracking.id,
        startLocation: table_serverTracking.startLocation,
        endLocation: table_serverTracking.endLocation,
        furthestPage: table_serverTracking.furthestPage,
        startedAt: table_serverTracking.startedAt,
        endedAt: table_serverTracking.endedAt,
        book: {
          contentHash: table_libraryBook.contentHash,
          title: table_libraryBook.title,
          pageCount: table_libraryBook.pageCount,
        },
      })
      .from(table_serverTracking)
      .innerJoin(table_libraryBook, eq(table_libraryBook.id, table_serverTracking.bookId))
      .where(eq(table_serverTracking.userId, args.userId))
      .orderBy(asc(table_serverTracking.endedAt))
      .limit(constants_readingSessionSync.MAX_BATCH),
  );
  if (loadError) return err({ reason: "server-tracking/list-unsent/load-failed" });

  return ok({ sessions });
}
