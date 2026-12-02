import { type Schema_ReaderSettings, schema_readerSettings } from "@jlmr/shared/modules/reader/schemas/reader-settings";
import { File, Paths } from "expo-file-system";

// Reader choices that carry over from book to book and across app restarts. One JSON file,
// settings/reader.json, in the app's document folder.

export type ReaderSettings = Schema_ReaderSettings;

const settingsFile = new File(Paths.document, "settings/reader.json");

/** The saved settings. A setting missing from the file takes its default. */
export async function loadReaderSettings(): Promise<ReaderSettings> {
  const file = settingsFile;
  if (!file.exists) return schema_readerSettings.parse({});
  return schema_readerSettings.parse(JSON.parse(await file.text()));
}

// Saves run one after another, so a quick double toggle cannot leave the older value on disk.
let saving = Promise.resolve();

export function saveReaderSettings(settings: ReaderSettings): Promise<void> {
  saving = saving
    .catch(() => {})
    .then(async () => {
      const file = settingsFile;
      if (!file.exists) file.create({ intermediates: true });
      await file.write(JSON.stringify(settings));
    });
  return saving;
}
