import { z } from "zod";

import { constants_textLength } from "../../../constants/text-length";
import { schema_jlmrDate_isoInstant } from "../../../date-and-time/iso-instant";
import { constants_bookFile } from "../constants";
import { schema_shelf } from "./shelf";

// A book has no id of its own. The content hash identifies the book on every device.
export const schema_book = z.object({
  /** SHA-256 of the PDF in lowercase hex. The same file has the same hash on every device. */
  contentHash: z
    .string()
    .max(64)
    .regex(/^[0-9a-f]{64}$/)
    .brand<"content-hash">(),
  /** The PDF's filename without the .pdf extension. */
  title: z.string().min(1).max(constants_textLength.TITLE),
  pageCount: z.int().positive(),
});
export type Schema_Book = z.infer<typeof schema_book>;

/** A book whose PDF is in storage, with the PDF's size. */
export const schema_storedBook = schema_book.extend({
  /** The PDF's size in bytes. */
  fileSize: z.int().positive().max(constants_bookFile.MAX_BYTES),
});
export type Schema_StoredBook = z.infer<typeof schema_storedBook>;

export const schema_listBookSpots = schema_book.pick({ contentHash: true });
export type Schema_ListBookSpots = z.infer<typeof schema_listBookSpots>;

export const schema_startUpload = schema_storedBook;
export type Schema_StartUpload = z.infer<typeof schema_startUpload>;

export const schema_finishUpload = schema_book.pick({ contentHash: true });
export type Schema_FinishUpload = z.infer<typeof schema_finishUpload>;

export const schema_getDownloadUrl = schema_book.pick({ contentHash: true });
export type Schema_GetDownloadUrl = z.infer<typeof schema_getDownloadUrl>;

export const schema_deleteBook = schema_book.pick({ contentHash: true });
export type Schema_DeleteBook = z.infer<typeof schema_deleteBook>;

/** Puts a book on a shelf. A null shelf puts the book on "Unsorted". */
export const schema_setBookShelf = schema_book.pick({ contentHash: true }).extend({
  shelfId: schema_shelf.shape.id.nullable(),
});
export type Schema_SetBookShelf = z.infer<typeof schema_setBookShelf>;

/** The reader's own title and cover hue for a book. Null goes back to the file's title or the title's hue. */
export const schema_editBook = schema_book.pick({ contentHash: true }).extend({
  customTitle: z.string().trim().min(1).max(constants_textLength.TITLE).nullable(),
  coverHue: z.int().min(0).max(359).nullable(),
});
export type Schema_EditBook = z.infer<typeof schema_editBook>;

/** A book as `library.listBooks` returns it. Every nullable field is null when unset or never read. */
export const schema_listedBook = schema_book.extend({
  customTitle: z.string().nullable(),
  coverHue: schema_editBook.shape.coverHue,
  furthestPage: z.int().nonnegative().nullable(),
  lastReadAt: schema_jlmrDate_isoInstant.nullable(),
  shelfId: schema_shelf.shape.id.nullable(),
  /** When the reader last moved the book by hand. */
  shelvedAt: schema_jlmrDate_isoInstant.nullable(),
  /** When storage got a checked copy of the PDF. */
  uploadedAt: schema_jlmrDate_isoInstant.nullable(),
});
export type Schema_ListedBook = z.infer<typeof schema_listedBook>;
