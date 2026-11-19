import { jlmrDate_isoInstantNow } from "@jlmr/shared/date-and-time/iso-instant";
import type { Schema_User } from "@jlmr/shared/modules/auth/schemas/user";
import { constants_bookFile } from "@jlmr/shared/modules/library/constants";
import { err, ok, tryCatch, tryCatchSync } from "@jlmr/shared/result";
import { File, UploadType } from "expo-file-system";

import type { DatabaseClient } from "@/integrations/drizzle/drizzle-client";
import type { orpcClient } from "@/integrations/orpc/client";

import { constants_bookUploadSender } from "../constants";
import { table_bookUpload } from "../db";
import { bookFileUri } from "../library-files";
import type { Schema_LibraryBook } from "../schemas/library-book";

import { service_bookUpload_listPending } from "./list-pending-book-uploads";

/**
 * Uploads the PDFs the server lacks, one book at a time (card 03 U4). Per book: `startUpload`, a
 * PUT straight to storage when the server needs the file, `finishUpload`, then a `book_upload` row.
 * A failure stops the run, and the book waits for the next one. Returns how many books it confirmed.
 */
export async function service_bookUpload_send(
  ctx: { db: DatabaseClient; orpc: typeof orpcClient },
  args: {
    userId: Schema_User["id"];
    /** Called as the PUT sends bytes, with the share sent so far, from 0 to 1. */
    onProgress: (bookId: Schema_LibraryBook["id"], fraction: number) => void;
    /** Called once the book's row is written. */
    onConfirmed: (bookId: Schema_LibraryBook["id"]) => void;
  },
) {
  const [pendingError, pending] = await service_bookUpload_listPending(ctx, {
    userId: args.userId,
    limit: constants_bookUploadSender.MAX_BOOKS_PER_RUN,
  });
  if (pendingError) return err({ reason: "book-upload/send/list-failed" });

  let confirmed = 0;
  for (const book of pending) {
    const pdf = new File(bookFileUri(book.id));
    const [sizeError, fileSize] = tryCatchSync(() => pdf.size);
    if (sizeError) return err({ reason: "book-upload/send/file-read-failed" });
    // A book too large for the server never uploads. Skipping it keeps the books after it moving.
    if (fileSize > constants_bookFile.MAX_BYTES) continue;

    const [startError, start] = await tryCatch(() =>
      ctx.orpc.library.startUpload({
        contentHash: book.contentHash,
        title: book.title,
        pageCount: book.pageCount,
        fileSize,
      }),
    );
    if (startError) return err({ reason: "book-upload/send/start-request-failed" });
    const [startRejected, started] = start;
    if (startRejected) return err({ reason: "book-upload/send/start-rejected" });

    if (started.status === "upload") {
      // The headers carry the checksum that storage checks against the bytes (card 03 LS26).
      // Docs: https://docs.expo.dev/versions/v58.0.0/sdk/filesystem/
      const [putError, put] = await tryCatch(() =>
        pdf.upload(started.url, {
          httpMethod: "PUT",
          uploadType: UploadType.BINARY_CONTENT,
          headers: started.headers,
          mimeType: "application/pdf",
          onProgress: ({ bytesSent, totalBytes }) => args.onProgress(book.id, totalBytes > 0 ? bytesSent / totalBytes : 0),
        }),
      );
      if (putError) return err({ reason: "book-upload/send/put-failed" });
      if (put.status !== 200) {
        console.warn("Storage rejected the upload", put.status, put.body.slice(0, 300));
        return err({ reason: "book-upload/send/put-rejected" });
      }

      const [finishError, finish] = await tryCatch(() =>
        ctx.orpc.library.finishUpload({ contentHash: book.contentHash }),
      );
      if (finishError) return err({ reason: "book-upload/send/finish-request-failed" });
      const [finishRejected] = finish;
      if (finishRejected) return err({ reason: "book-upload/send/finish-rejected" });
    }

    const [insertError] = await tryCatch(() =>
      ctx.db
        .insert(table_bookUpload)
        .values({ userId: args.userId, bookId: book.id, uploadedAt: jlmrDate_isoInstantNow() })
        .onConflictDoNothing(),
    );
    if (insertError) return err({ reason: "book-upload/send/insert-failed" });
    confirmed += 1;
    args.onConfirmed(book.id);
  }

  return ok({ confirmed, more: pending.length === constants_bookUploadSender.MAX_BOOKS_PER_RUN });
}
