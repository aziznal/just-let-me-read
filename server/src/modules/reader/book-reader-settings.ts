import type { Schema_Book } from "@jlmr/shared/modules/library/schemas/book";
import { z } from "zod";

import { storedJson_read, storedJson_write } from "#/lib/stored-json.ts";

import { constants_readerSettings } from "./constants.ts";

// Reader choices that belong to one book, kept in localStorage. The web app only.

const schema_bookReaderSettings = z.object({
  // How far, in CSS px, one mouse wheel notch or arrow key moves the pages. Null keeps the browser's own step.
  scrollStepPx: z.number().int().positive().nullable().catch(null),
  // The reader hid the bookmark ribbon in this book, for example because it covered text.
  bookmarkHidden: z.boolean().catch(false),
});
export type BookReaderSettings = z.infer<typeof schema_bookReaderSettings>;

function storageKey(contentHash: Schema_Book["contentHash"]) {
  return `${constants_readerSettings.BOOK_STORAGE_KEY_PREFIX}${contentHash}`;
}

/** The book's saved settings. A setting missing from storage takes its default. */
export function bookReaderSettings_load(contentHash: Schema_Book["contentHash"]): BookReaderSettings {
  return storedJson_read(storageKey(contentHash), schema_bookReaderSettings) ?? schema_bookReaderSettings.parse({});
}

export function bookReaderSettings_save(contentHash: Schema_Book["contentHash"], settings: BookReaderSettings) {
  if (!storedJson_write(storageKey(contentHash), settings)) {
    console.warn("Saving the book's reader settings failed");
  }
}
