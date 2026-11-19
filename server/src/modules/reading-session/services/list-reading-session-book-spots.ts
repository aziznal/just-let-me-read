import type { Schema_ListBookSpots } from "@jlmr/shared/modules/library/schemas/book";
import { err, ok } from "@jlmr/shared/result";
import { and, desc, eq } from "drizzle-orm";

import type { DatabaseClient } from "#/integrations/drizzle/drizzle-client.ts";
import { tryCatchDb } from "#/lib/try-catch-db.ts";
import type { Schema_User } from "@jlmr/shared/modules/auth/schemas/user";
import { table_device } from "#/modules/device/db/index.ts";

import { table_readingSession } from "../db/index.ts";

/** Each device's spot in one book: the device's latest session, newest device first (LS3). */
export async function service_readingSession_listBookSpots(
  ctx: { db: DatabaseClient },
  args: { userId: Schema_User["id"]; contentHash: Schema_ListBookSpots["contentHash"] },
) {
  // distinct on keeps the first row per device, so the order puts each device's latest session first.
  // Docs: https://www.postgresql.org/docs/current/sql-select.html#SQL-DISTINCT
  const [findErr, rows] = await tryCatchDb(() =>
    ctx.db
      .selectDistinctOn([table_readingSession.deviceId], {
        deviceId: table_readingSession.deviceId,
        deviceName: table_device.name,
        endLocation: table_readingSession.endLocation,
        furthestPage: table_readingSession.furthestPage,
        endedAt: table_readingSession.endedAt,
      })
      .from(table_readingSession)
      .innerJoin(
        table_device,
        and(eq(table_device.userId, table_readingSession.userId), eq(table_device.id, table_readingSession.deviceId)),
      )
      .where(
        and(eq(table_readingSession.userId, args.userId), eq(table_readingSession.bookContentHash, args.contentHash)),
      )
      .orderBy(table_readingSession.deviceId, desc(table_readingSession.endedAt), desc(table_readingSession.id)),
  );
  if (findErr) return err({ reason: "reading-session/list-book-spots/load-failed" });

  // Iso instants sort as strings.
  const spots = rows.sort((a, b) => (a.endedAt < b.endedAt ? 1 : a.endedAt > b.endedAt ? -1 : 0));

  return ok({ spots });
}
