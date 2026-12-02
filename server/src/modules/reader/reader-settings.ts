import { schema_readerSettings } from "@jlmr/shared/modules/reader/schemas/reader-settings";
import { z } from "zod";

import { storedJson_read, storedJson_write } from "#/lib/stored-json.ts";

import { constants_readerSettings } from "./constants.ts";

// The shared settings plus the ones only the web app has.
const schema_browserReaderSettings = schema_readerSettings.extend({
  // Whether a scroll step glides or moves at once.
  smoothScroll: z.boolean().catch(true),
  // Whether every wheel event moves one scroll step, for a mouse the notch check misjudges (W33).
  forceWheelStep: z.boolean().catch(false),
  // Whether the pointer near the top of the screen shows the toolbar, as well as the center click.
  toolbarHoverReveal: z.boolean().catch(false),
});
export type ReaderSettings = z.infer<typeof schema_browserReaderSettings>;

/** The saved settings. A setting missing from storage takes its default. */
export function readerSettings_load(): ReaderSettings {
  return storedJson_read(constants_readerSettings.STORAGE_KEY, schema_browserReaderSettings) ??
    schema_browserReaderSettings.parse({});
}

export function readerSettings_save(settings: ReaderSettings) {
  if (!storedJson_write(constants_readerSettings.STORAGE_KEY, settings)) {
    console.warn("Saving the reader settings failed");
  }
}
