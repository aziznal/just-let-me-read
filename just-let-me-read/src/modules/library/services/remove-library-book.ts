import { jlmrDate_isoInstantNow } from "@jlmr/shared/date-and-time/iso-instant";
import type { Schema_User } from "@jlmr/shared/modules/auth/schemas/user";
import { err, ok, tryCatch, tryCatchSync } from "@jlmr/shared/result";
import { eq } from "drizzle-orm";
import { File } from "expo-file-system";

import type { DatabaseClient } from "@/integrations/drizzle/drizzle-client";

import { bookReaderSettings_file } from "../../../reader/bookReaderSettings";
import { table_serverTracking } from "../../tracking/db";
import { table_bookRemoval, table_libraryBook } from "../db";
import { bookFileUri, bookPageCacheFolder } from "../library-files";
import type { Schema_LibraryBook } from "../schemas/library-book";

/**
 * Takes one book off this device: the row, the saved spot, the upload record, the PDF, the rendered
 * pages and the book's reader settings (card 11 LM6). The server keeps the book.
 *
 * Reading sessions not yet sent to the server block the removal, so no reading history is lost,
 * unless `dropUnsentSessions` is set. A book deleted on every device sets the flag, because the
 * server has nowhere to keep those sessions.
 *
 * `markRemovedFor` records the removal for one user, so the downloader leaves the book on the
 * server until the user taps it.
 */
export async function service_library_removeFromDevice(
  ctx: { db: DatabaseClient },
  args: {
    book: Pick<Schema_LibraryBook, "id" | "contentHash">;
    markRemovedFor: Schema_User["id"] | null;
    dropUnsentSessions: boolean;
  },
) {
  const [countError, unsent] = await tryCatch(() =>
    ctx.db
      .select({ id: table_serverTracking.id })
      .from(table_serverTracking)
      .where(eq(table_serverTracking.bookId, args.book.id))
      .limit(1),
  );
  if (countError) return err({ reason: "library/remove/load-failed" });
  if (unsent.length > 0 && !args.dropUnsentSessions) return err({ reason: "library/remove/unsent-sessions" });

  // The mark goes first: a removal cut short then leaves a marked book on the device, which the
  // next removal finishes, and never an unmarked gap the downloader would fill again.
  if (args.markRemovedFor !== null) {
    const mark = { userId: args.markRemovedFor, contentHash: args.book.contentHash, removedAt: jlmrDate_isoInstantNow() };
    const [markError] = await tryCatch(() =>
      ctx.db
        .insert(table_bookRemoval)
        .values(mark)
        .onConflictDoUpdate({ target: [table_bookRemoval.userId, table_bookRemoval.contentHash], set: { removedAt: mark.removedAt } }),
    );
    if (markError) return err({ reason: "library/remove/mark-failed" });
  }

  if (unsent.length > 0) {
    const [sessionsError] = await tryCatch(() =>
      ctx.db.delete(table_serverTracking).where(eq(table_serverTracking.bookId, args.book.id)),
    );
    if (sessionsError) return err({ reason: "library/remove/sessions-delete-failed" });
  }

  // The cascade takes the saved spot and the upload records with the row.
  const [deleteError] = await tryCatch(() => ctx.db.delete(table_libraryBook).where(eq(table_libraryBook.id, args.book.id)));
  if (deleteError) return err({ reason: "library/remove/delete-failed" });

  // The row is gone, so a file left behind only costs space. Each failure is reported and skipped.
  const leftBehind: string[] = [];
  const pdf = new File(bookFileUri(args.book.id));
  const settings = bookReaderSettings_file(args.book.contentHash);
  const pages = bookPageCacheFolder(args.book.id);
  for (const [name, entry] of [
    ["pdf", pdf],
    ["settings", settings],
    ["pages", pages],
  ] as const) {
    const [fileError] = tryCatchSync(() => {
      if (entry.exists) entry.delete();
    });
    if (fileError) leftBehind.push(name);
  }

  return ok({ leftBehind });
}
