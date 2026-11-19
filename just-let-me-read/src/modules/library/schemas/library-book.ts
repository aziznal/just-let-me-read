import { schema_jlmrDate_isoInstant } from "@jlmr/shared/date-and-time/iso-instant";
import { schema_book } from "@jlmr/shared/modules/library/schemas/book";
import { z } from "zod";

export const schema_libraryBook = schema_book.pick({ contentHash: true, title: true, pageCount: true }).extend({
  /** Names the PDF file in the pdfs folder, and is local to this device. */
  id: z.string().min(1).max(32).brand<"library-book-id">(),
  addedAt: schema_jlmrDate_isoInstant,
});
export type Schema_LibraryBook = z.infer<typeof schema_libraryBook>;
