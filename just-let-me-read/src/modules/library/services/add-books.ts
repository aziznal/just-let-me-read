import { jlmrDate_isoInstantNow } from "@jlmr/shared/date-and-time/iso-instant";
import { err, ok, tryCatch, tryCatchSync } from "@jlmr/shared/result";
import { eq } from "drizzle-orm";
import type { DocumentPickerAsset } from "expo-document-picker";
import { File } from "expo-file-system";

import type { DatabaseClient } from "@/integrations/drizzle/drizzle-client";

import PdfPages from "../../../../modules/pdf-pages";
import { table_libraryBook } from "../db";
import { libraryBook_newId } from "../library-book-id";
import { pdfsFolder } from "../library-files";
import { schema_libraryBook } from "../schemas/library-book";

import { service_library_load } from "./load-library";

/**
 * Moves picked PDFs into the library and returns the whole library. A PDF whose bytes the library
 * already holds is skipped, and its title is returned so the screen can say so (card 03 U8).
 */
export async function service_library_addBooks(ctx: { db: DatabaseClient }, args: { assets: DocumentPickerAsset[] }) {
  const folder = pdfsFolder();
  const [folderError] = tryCatchSync(() => folder.create({ idempotent: true, intermediates: true }));
  if (folderError) return err({ reason: "library/add-books/folder-create-failed" });

  const skipped: string[] = [];
  for (const asset of args.assets) {
    const title = asset.name.replace(/\.pdf$/i, "");
    const picked = new File(asset.uri);

    // Hashing the picked copy first lets a duplicate be dropped before anything moves.
    const [hashError, digest] = await tryCatch(() => picked.digest("SHA-256"));
    if (hashError) return err({ reason: "library/add-books/hash-failed" });

    const contentHash = schema_libraryBook.shape.contentHash.safeParse(digest);
    if (!contentHash.success) return err({ reason: "library/add-books/invalid-book" });

    const [findError, existing] = await tryCatch(() =>
      ctx.db
        .select({ id: table_libraryBook.id })
        .from(table_libraryBook)
        .where(eq(table_libraryBook.contentHash, contentHash.data))
        .limit(1),
    );
    if (findError) return err({ reason: "library/add-books/find-failed" });
    if (existing.length > 0) {
      skipped.push(title);
      // The picked copy sits in the cache folder, which Android clears on its own, so a failed
      // delete only costs space until then.
      const [deleteError] = tryCatchSync(() => picked.delete());
      if (deleteError) console.warn("Deleting a duplicate picked PDF failed", deleteError.message);
      continue;
    }

    const id = libraryBook_newId();
    const pdf = new File(folder, `${id}.pdf`);

    // The picker already copied the file into the cache folder. Moving that copy, rather than
    // copying it again, keeps one copy of the PDF on the device.
    const [moveError] = await tryCatch(() => picked.move(pdf));
    if (moveError) return err({ reason: "library/add-books/move-failed" });

    const [pageCountError, pageCount] = await tryCatch(() => PdfPages.getPageCount(pdf.uri));
    if (pageCountError) return err({ reason: "library/add-books/page-count-failed" });

    const book = schema_libraryBook.safeParse({
      id,
      title,
      pageCount,
      addedAt: jlmrDate_isoInstantNow(),
      contentHash: contentHash.data,
    });
    if (!book.success) return err({ reason: "library/add-books/invalid-book" });

    const [insertError] = await tryCatch(() => ctx.db.insert(table_libraryBook).values(book.data));
    if (insertError) return err({ reason: "library/add-books/insert-failed" });
  }

  const [loadError, books] = await service_library_load(ctx);
  if (loadError) return err(loadError);

  return ok({ books, skipped });
}
