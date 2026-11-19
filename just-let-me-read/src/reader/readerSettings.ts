import { File, Paths } from "expo-file-system";

import type { AxisMode } from "./PageList";

// Reader choices that carry over from book to book and across app restarts. One JSON file,
// settings/reader.json, in the app's document folder.

export type ReaderSettings = {
  axisMode: AxisMode;
  darkMode: boolean;
};

const DEFAULT_SETTINGS: ReaderSettings = { axisMode: "auto", darkMode: false };

// A function rather than a module constant, for the same reason as in src/modules/library/library-files.ts.
const settingsFile = () => new File(Paths.document, "settings/reader.json");

/** The saved settings. A setting missing from the file takes its default. */
export async function loadReaderSettings(): Promise<ReaderSettings> {
  const file = settingsFile();
  if (!file.exists) return DEFAULT_SETTINGS;
  return {
    ...DEFAULT_SETTINGS,
    ...(JSON.parse(await file.text()) as Partial<ReaderSettings>),
  };
}

// Saves run one after another, so a quick double toggle cannot leave the older value on disk.
let saving = Promise.resolve();

export function saveReaderSettings(settings: ReaderSettings): Promise<void> {
  saving = saving
    .catch(() => {})
    .then(async () => {
      const file = settingsFile();
      if (!file.exists) file.create({ intermediates: true });
      await file.write(JSON.stringify(settings));
    });
  return saving;
}
