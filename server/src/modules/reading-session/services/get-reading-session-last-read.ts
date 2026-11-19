import { err, ok } from "@jlmr/shared/result";
import { and, desc, eq } from "drizzle-orm";

import type { DatabaseClient } from "#/integrations/drizzle/drizzle-client.ts";
import { tryCatchDb } from "#/lib/try-catch-db.ts";
import type { Schema_User } from "@jlmr/shared/modules/auth/schemas/user";
import { table_device } from "#/modules/device/db/index.ts";
import { table_book } from "#/modules/library/db/index.ts";

import { table_readingSession } from "../db/index.ts";

/** The latest session on any device, with its book and device (LS6). `lastRead` is null before the first session. */
export async function service_readingSession_getLastRead(
  ctx: { db: DatabaseClient },
  args: { userId: Schema_User["id"] },
) {
  const [findErr, rows] = await tryCatchDb(() =>
    ctx.db
      .select({
        book: { contentHash: table_book.contentHash, title: table_book.title, pageCount: table_book.pageCount },
        deviceId: table_readingSession.deviceId,
        deviceName: table_device.name,
        endLocation: table_readingSession.endLocation,
        furthestPage: table_readingSession.furthestPage,
        endedAt: table_readingSession.endedAt,
      })
      .from(table_readingSession)
      .innerJoin(
        table_book,
        and(
          eq(table_book.userId, table_readingSession.userId),
          eq(table_book.contentHash, table_readingSession.bookContentHash),
        ),
      )
      .innerJoin(
        table_device,
        and(eq(table_device.userId, table_readingSession.userId), eq(table_device.id, table_readingSession.deviceId)),
      )
      .where(eq(table_readingSession.userId, args.userId))
      .orderBy(desc(table_readingSession.endedAt), desc(table_readingSession.id))
      .limit(1),
  );
  if (findErr) return err({ reason: "reading-session/get-last-read/load-failed" });

  return ok({ lastRead: rows[0] ?? null });
}
