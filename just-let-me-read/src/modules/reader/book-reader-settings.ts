import type { Schema_LibraryBook } from "@/modules/library/schemas/library-book";
import { File, Paths } from "expo-file-system";
import { z } from "zod";

// Reader choices that belong to one book. One JSON file per book, settings/books/<content hash>.json,
// in the app's document folder.

const schema_bookReaderSettings = z.object({
  // The reader hid the bookmark ribbon in this book, for example because it covered text.
  bookmarkHidden: z.boolean().catch(false),
});
export type BookReaderSettings = z.infer<typeof schema_bookReaderSettings>;

export function bookReaderSettings_file(contentHash: Schema_LibraryBook["contentHash"]) {
  return new File(Paths.document, `settings/books/${contentHash}.json`);
}

/** The book's saved settings. A setting missing from the file takes its default. */
export async function bookReaderSettings_load(contentHash: Schema_LibraryBook["contentHash"]): Promise<BookReaderSettings> {
  const file = bookReaderSettings_file(contentHash);
  if (!file.exists) return schema_bookReaderSettings.parse({});
  return schema_bookReaderSettings.parse(JSON.parse(await file.text()));
}

export async function bookReaderSettings_save(
  contentHash: Schema_LibraryBook["contentHash"],
  settings: BookReaderSettings,
): Promise<void> {
  const file = bookReaderSettings_file(contentHash);
  if (!file.exists) file.create({ intermediates: true });
  await file.write(JSON.stringify(settings));
}
