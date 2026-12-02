import type { Schema_Book } from "@jlmr/shared/modules/library/schemas/book";
import { err, ok } from "@jlmr/shared/result";
import { and, eq } from "drizzle-orm";

import type { DatabaseClient } from "#/integrations/drizzle/drizzle-client.ts";
import { tryCatchDb } from "#/lib/try-catch-db.ts";
import type { Schema_User } from "@jlmr/shared/modules/auth/schemas/user";

import { table_readingSession } from "../db/index.ts";

/** Removes every reading session of one book, on every device. */
export async function service_readingSession_deleteBookSessions(
  ctx: { db: DatabaseClient },
  args: { userId: Schema_User["id"]; contentHash: Schema_Book["contentHash"] },
) {
  const [deleteErr] = await tryCatchDb(() =>
    ctx.db
      .delete(table_readingSession)
      .where(
        and(eq(table_readingSession.userId, args.userId), eq(table_readingSession.bookContentHash, args.contentHash)),
      ),
  );
  if (deleteErr) return err({ reason: "reading-session/delete-book-sessions/delete-failed" });

  return ok(undefined);
}
