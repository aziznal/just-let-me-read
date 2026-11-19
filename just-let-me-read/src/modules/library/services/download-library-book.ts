import { jlmrDate_isoInstantNow } from "@jlmr/shared/date-and-time/iso-instant";
import type { Schema_User } from "@jlmr/shared/modules/auth/schemas/user";
import type { Schema_Book } from "@jlmr/shared/modules/library/schemas/book";
import { err, ok, tryCatch, tryCatchSync } from "@jlmr/shared/result";
import { File, Paths } from "expo-file-system";

import type { DatabaseClient } from "@/integrations/drizzle/drizzle-client";
import type { orpcClient } from "@/integrations/orpc/client";

import { constants_bookDownloader } from "../constants";
import { table_bookUpload, table_libraryBook } from "../db";
import { libraryBook_newId } from "../library-book-id";
import { pdfsFolder } from "../library-files";
import { schema_libraryBook } from "../schemas/library-book";

/**
 * Downloads one book's PDF from storage into the library (card 03 U5). The file lands in the cache
 * folder first and moves into the library only after its SHA-256 matches, so a cut-off or damaged
 * download never shows up as a book.
 */
export async function service_bookDownload_download(
  ctx: { db: DatabaseClient; orpc: typeof orpcClient },
  args: {
    userId: Schema_User["id"];
    book: Schema_Book & { fileSize: number };
    /** Called as bytes arrive, with the share received so far, from 0 to 1. */
    onProgress: (fraction: number) => void;
  },
) {
  const [spaceError, freeBytes] = tryCatchSync(() => Paths.availableDiskSpace);
  if (spaceError) return err({ reason: "book-download/download/space-check-failed" });
  if (freeBytes < args.book.fileSize + constants_bookDownloader.FREE_SPACE_HEADROOM_BYTES) {
    return err({ reason: "book-download/download/no-space" });
  }

  const [urlError, urlResult] = await tryCatch(() =>
    ctx.orpc.library.getDownloadUrl({ contentHash: args.book.contentHash }),
  );
  if (urlError) return err({ reason: "book-download/download/url-request-failed" });
  const [urlRejected, download] = urlResult;
  if (urlRejected) return err({ reason: "book-download/download/url-rejected" });

  const book = schema_libraryBook.safeParse({
    id: libraryBook_newId(),
    title: args.book.title,
    pageCount: args.book.pageCount,
    addedAt: jlmrDate_isoInstantNow(),
    contentHash: args.book.contentHash,
  });
  if (!book.success) return err({ reason: "book-download/download/invalid-book" });

  // Docs: https://docs.expo.dev/versions/v58.0.0/sdk/filesystem/
  const partial = new File(Paths.cache, `${book.data.id}.pdf`);
  const [fetchError] = await tryCatch(() => File.downloadFileAsync(download.url, partial, {
      idempotent: true,
      onProgress: ({ bytesWritten, totalBytes }) =>
        args.onProgress(bytesWritten / (totalBytes > 0 ? totalBytes : args.book.fileSize)),
    }));
  if (fetchError) {
    discard(partial);
    return err({ reason: "book-download/download/fetch-failed" });
  }

  const [hashError, hash] = await tryCatch(() => partial.digest("SHA-256"));
  if (hashError) {
    discard(partial);
    return err({ reason: "book-download/download/hash-failed" });
  }
  if (hash !== args.book.contentHash) {
    discard(partial);
    return err({ reason: "book-download/download/hash-mismatch" });
  }

  const folder = pdfsFolder();
  const [moveError] = tryCatchSync(() => {
    folder.create({ idempotent: true, intermediates: true });
    partial.move(new File(folder, `${book.data.id}.pdf`));
  });
  if (moveError) {
    discard(partial);
    return err({ reason: "book-download/download/move-failed" });
  }

  const [insertError] = await tryCatch(() => ctx.db.insert(table_libraryBook).values(book.data));
  if (insertError) return err({ reason: "book-download/download/insert-failed" });

  // The server holds the file already, so the uploader has nothing to send for this book. A failed
  // insert costs one `startUpload` call later, which answers `uploaded`, so the error is only logged.
  const [uploadRowError] = await tryCatch(() =>
    ctx.db
      .insert(table_bookUpload)
      .values({ userId: args.userId, bookId: book.data.id, uploadedAt: jlmrDate_isoInstantNow() })
      .onConflictDoNothing(),
  );
  if (uploadRowError) console.warn("Recording a downloaded book as uploaded failed", uploadRowError.message);

  return ok(book.data);
}

function discard(file: File) {
  const [deleteError] = tryCatchSync(() => {
    if (file.exists) file.delete();
  });
  if (deleteError) console.warn("Deleting a partial download failed", deleteError.message);
}
