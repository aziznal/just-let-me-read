import { err, ok, tryCatch } from "@jlmr/shared/result";

import type { DatabaseClient } from "@/integrations/drizzle/drizzle-client";
import type { orpcClient } from "@/integrations/orpc/client";

import { table_libraryBook } from "../db";

/** The user's books that the server holds a file for and this device lacks, oldest first. */
export async function service_bookDownload_listMissing(ctx: { db: DatabaseClient; orpc: typeof orpcClient }) {
  const [listError, list] = await tryCatch(() => ctx.orpc.library.listBooks());
  if (listError) return err({ reason: "book-download/list-missing/request-failed" });
  const [listRejected, server] = list;
  if (listRejected) return err({ reason: "book-download/list-missing/rejected" });

  const [loadError, local] = await tryCatch(() =>
    ctx.db.select({ contentHash: table_libraryBook.contentHash }).from(table_libraryBook),
  );
  if (loadError) return err({ reason: "book-download/list-missing/load-failed" });

  const onDevice = new Set(local.map((book) => book.contentHash));
  const missing = server.books.flatMap((book) =>
    book.uploadedAt !== null && book.fileSize !== null && !onDevice.has(book.contentHash)
      ? [{ contentHash: book.contentHash, title: book.title, pageCount: book.pageCount, fileSize: book.fileSize }]
      : [],
  );

  return ok(missing);
}
