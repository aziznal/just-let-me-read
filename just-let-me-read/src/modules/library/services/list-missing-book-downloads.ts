import type { Schema_User } from "@jlmr/shared/modules/auth/schemas/user";
import { err, ok, tryCatch } from "@jlmr/shared/result";
import { eq } from "drizzle-orm";

import type { DatabaseClient } from "@/integrations/drizzle/drizzle-client";
import type { orpcClient } from "@/integrations/orpc/client";

import { table_bookRemoval, table_bookUpload, table_libraryBook } from "../db";

/**
 * Compares the user's books on the server with this device.
 * - `missing`: books the server holds a file for and this device lacks, oldest first. A book the
 *   user removed from this device carries `removedHere`, and the downloader skips it.
 * - `deletedElsewhere`: books this device uploaded for the user that the server no longer lists,
 *   because another device deleted them (card 11 LM7).
 */
export async function service_bookDownload_listMissing(
  ctx: { db: DatabaseClient; orpc: typeof orpcClient },
  args: { userId: Schema_User["id"] },
) {
  const [listError, list] = await tryCatch(() => ctx.orpc.library.listBooks());
  if (listError) return err({ reason: "book-download/list-missing/request-failed" });
  const [listRejected, server] = list;
  if (listRejected) return err({ reason: "book-download/list-missing/rejected" });

  const [loadError, local] = await tryCatch(() =>
    ctx.db.select({ id: table_libraryBook.id, contentHash: table_libraryBook.contentHash }).from(table_libraryBook),
  );
  if (loadError) return err({ reason: "book-download/list-missing/load-failed" });

  const [uploadsError, uploads] = await tryCatch(() =>
    ctx.db.select({ bookId: table_bookUpload.bookId }).from(table_bookUpload).where(eq(table_bookUpload.userId, args.userId)),
  );
  if (uploadsError) return err({ reason: "book-download/list-missing/uploads-load-failed" });

  const [removalsError, removals] = await tryCatch(() =>
    ctx.db
      .select({ contentHash: table_bookRemoval.contentHash })
      .from(table_bookRemoval)
      .where(eq(table_bookRemoval.userId, args.userId)),
  );
  if (removalsError) return err({ reason: "book-download/list-missing/removals-load-failed" });

  const onDevice = new Set(local.map((book) => book.contentHash));
  const removed = new Set(removals.map((removal) => removal.contentHash));
  const missing = server.books.flatMap((book) =>
    book.uploadedAt !== null && book.fileSize !== null && !onDevice.has(book.contentHash)
      ? [
          {
            contentHash: book.contentHash,
            title: book.title,
            pageCount: book.pageCount,
            fileSize: book.fileSize,
            removedHere: removed.has(book.contentHash),
          },
        ]
      : [],
  );

  // An empty answer from the server reads the same as "every book was deleted". A server that lost
  // its data must never empty the device, so an empty list removes nothing.
  const onServer = new Set(server.books.map((book) => book.contentHash));
  const uploaded = new Set(uploads.map((upload) => upload.bookId));
  const deletedElsewhere =
    server.books.length === 0 ? [] : local.filter((book) => uploaded.has(book.id) && !onServer.has(book.contentHash));

  return ok({ missing, deletedElsewhere });
}
