import { jlmrDate_isoInstantNow } from "@jlmr/shared/date-and-time/iso-instant";
import type { Schema_FinishUpload } from "@jlmr/shared/modules/library/schemas/book";
import { err, exhaustiveGuard, ok } from "@jlmr/shared/result";
import { and, eq } from "drizzle-orm";

import type { DatabaseClient } from "#/integrations/drizzle/drizzle-client.ts";
import { service_storage_getObject } from "#/lib/modules/storage/services/get-storage-object.ts";
import { tryCatchDb } from "#/lib/try-catch-db.ts";
import type { Schema_User } from "@jlmr/shared/modules/auth/schemas/user";

import { bookFile_key } from "../book-file.ts";
import { table_book } from "../db/index.ts";

/**
 * Marks a book's PDF as uploaded, once storage holds a file with the book's hash and size. Safe to
 * call again: an uploaded book stays uploaded.
 */
export async function service_library_finishUpload(
  ctx: { db: DatabaseClient },
  args: { userId: Schema_User["id"]; contentHash: Schema_FinishUpload["contentHash"] },
) {
  const whereBook = and(eq(table_book.userId, args.userId), eq(table_book.contentHash, args.contentHash));
  const [findErr, rows] = await tryCatchDb(() =>
    ctx.db
      .select({ fileSize: table_book.fileSize, uploadedAt: table_book.uploadedAt })
      .from(table_book)
      .where(whereBook)
      .limit(1),
  );
  if (findErr) return err({ reason: "library/finish-upload/load-failed" });

  const book = rows[0];
  if (!book) return err({ reason: "library/finish-upload/not-found" });
  if (book.uploadedAt !== null) return ok({ uploadedAt: book.uploadedAt });

  const [objectErr, object] = await service_storage_getObject({ key: bookFile_key(args.userId, args.contentHash) });
  if (objectErr) {
    const reason = objectErr.reason;

    switch (reason) {
      case "storage/get-object/not-found":
        return err({ reason: "library/finish-upload/file-missing" });
      case "storage/get-object/load-failed":
        return err({ reason: "library/finish-upload/file-check-failed" });
      default:
        return exhaustiveGuard(reason);
    }
  }
  // The presigned PUT already made storage check the hash (LS26). This check guards the row.
  if (object.sha256Hex !== args.contentHash || object.size !== book.fileSize) {
    return err({ reason: "library/finish-upload/file-mismatch" });
  }

  const uploadedAt = jlmrDate_isoInstantNow();
  const [updateErr] = await tryCatchDb(() => ctx.db.update(table_book).set({ uploadedAt }).where(whereBook));
  if (updateErr) return err({ reason: "library/finish-upload/update-failed" });

  return ok({ uploadedAt });
}
