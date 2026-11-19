import type { Schema_StartUpload } from "@jlmr/shared/modules/library/schemas/book";
import { err, ok } from "@jlmr/shared/result";
import { and, eq } from "drizzle-orm";

import type { DatabaseClient } from "#/integrations/drizzle/drizzle-client.ts";
import { service_storage_presignUpload } from "#/lib/modules/storage/services/presign-storage-upload.ts";
import { tryCatchDb } from "#/lib/try-catch-db.ts";
import type { Schema_User } from "@jlmr/shared/modules/auth/schemas/user";

import { bookFile_key } from "../book-file.ts";
import { table_book } from "../db/index.ts";

import { service_library_saveBooks } from "./save-library-books.ts";

/**
 * Starts an upload of a book's PDF. Creates the book when the server has not seen it. Returns a
 * presigned PUT URL with the headers the PUT must send, or `uploaded` when storage already holds
 * the checked file.
 */
export async function service_library_startUpload(
  ctx: { db: DatabaseClient },
  args: { userId: Schema_User["id"]; book: Schema_StartUpload },
) {
  const { fileSize, ...book } = args.book;
  const [saveErr] = await service_library_saveBooks(ctx, { userId: args.userId, books: [book] });
  if (saveErr) return err({ reason: "library/start-upload/save-failed" });

  const whereBook = and(eq(table_book.userId, args.userId), eq(table_book.contentHash, book.contentHash));
  const [updateErr, rows] = await tryCatchDb(() =>
    ctx.db
      .update(table_book)
      .set({ fileSize })
      .where(whereBook)
      .returning({ uploadedAt: table_book.uploadedAt }),
  );
  if (updateErr) return err({ reason: "library/start-upload/update-failed" });

  // The row exists after the save above, so an empty answer is not expected.
  const row = rows[0];
  if (!row) return err({ reason: "library/start-upload/update-failed" });
  if (row.uploadedAt !== null) return ok({ status: "uploaded" as const });

  const [presignErr, presigned] = await service_storage_presignUpload({
    key: bookFile_key(args.userId, book.contentHash),
    size: fileSize,
    sha256Hex: book.contentHash,
  });
  if (presignErr) return err({ reason: "library/start-upload/presign-failed" });

  return ok({ status: "upload" as const, url: presigned.url, headers: presigned.headers });
}
