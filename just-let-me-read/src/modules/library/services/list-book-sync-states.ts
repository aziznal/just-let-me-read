import type { Schema_User } from "@jlmr/shared/modules/auth/schemas/user";
import { constants_bookFile } from "@jlmr/shared/modules/library/constants";
import { err, ok, tryCatch, tryCatchSync } from "@jlmr/shared/result";
import { File } from "expo-file-system";
import { eq } from "drizzle-orm";

import type { DatabaseClient } from "@/integrations/drizzle/drizzle-client";

import { table_bookUpload } from "../db";
import { libraryFiles_bookUri } from "../library-files";
import type { Schema_LibraryBook } from "../schemas/library-book";
import { type BookSyncState, BookSyncStates } from "../types/book-sync-state";


export async function service_bookSync_listStates(
  ctx: { db: DatabaseClient },
  args: { userId: Schema_User["id"]; books: Schema_LibraryBook[] },
) {
  const [loadError, rows] = await tryCatch(() =>
    ctx.db
      .select({ bookId: table_bookUpload.bookId })
      .from(table_bookUpload)
      .where(eq(table_bookUpload.userId, args.userId)),
  );
  if (loadError) return err({ reason: "book-sync/list-states/load-failed" });

  const synced = new Set(rows.map((row) => row.bookId));
  const states = new Map<Schema_LibraryBook["id"], BookSyncState>();
  for (const book of args.books) {
    if (synced.has(book.id)) {
      states.set(book.id, BookSyncStates.Synced);
      continue;
    }
    const [sizeError, size] = tryCatchSync(() => new File(libraryFiles_bookUri(book.id)).size);
    // A size that cannot be read counts as uploadable, so the uploader reports the real problem.
    if (sizeError) {
      states.set(book.id, BookSyncStates.DeviceOnly);
      continue;
    }
    states.set(book.id, size > constants_bookFile.MAX_BYTES ? BookSyncStates.TooLarge : BookSyncStates.DeviceOnly);
  }

  return ok(states);
}
