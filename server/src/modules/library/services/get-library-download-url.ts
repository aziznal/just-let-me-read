import type { Schema_GetDownloadUrl } from "@jlmr/shared/modules/library/schemas/book";
import { err, ok } from "@jlmr/shared/result";
import { and, eq } from "drizzle-orm";

import type { DatabaseClient } from "#/integrations/drizzle/drizzle-client.ts";
import { service_storage_presignDownload } from "#/lib/modules/storage/services/presign-storage-download.ts";
import { tryCatchDb } from "#/lib/try-catch-db.ts";
import type { Schema_User } from "@jlmr/shared/modules/auth/schemas/user";

import { bookFile_key } from "../book-file.ts";
import { table_book } from "../db/index.ts";

/** A presigned GET URL for a book's PDF. Only the user's own, uploaded books get one (LS27). */
export async function service_library_getDownloadUrl(
  ctx: { db: DatabaseClient },
  args: { userId: Schema_User["id"]; contentHash: Schema_GetDownloadUrl["contentHash"] },
) {
  const [findErr, rows] = await tryCatchDb(() =>
    ctx.db
      .select({ fileSize: table_book.fileSize, uploadedAt: table_book.uploadedAt })
      .from(table_book)
      .where(and(eq(table_book.userId, args.userId), eq(table_book.contentHash, args.contentHash)))
      .limit(1),
  );
  if (findErr) return err({ reason: "library/get-download-url/load-failed" });

  const book = rows[0];
  if (!book) return err({ reason: "library/get-download-url/not-found" });
  if (book.uploadedAt === null) return err({ reason: "library/get-download-url/not-uploaded" });

  const [presignErr, presigned] = await service_storage_presignDownload({
    key: bookFile_key(args.userId, args.contentHash),
  });
  if (presignErr) return err({ reason: "library/get-download-url/presign-failed" });

  return ok({ url: presigned.url, fileSize: book.fileSize });
}
