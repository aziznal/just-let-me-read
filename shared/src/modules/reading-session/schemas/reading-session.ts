import { z } from "zod";

import { schema_jlmrDate_isoInstant } from "../../../date-and-time/iso-instant";
import { schema_device } from "../../device/schemas/device";
import { schema_book } from "../../library/schemas/book";
import { schema_readingLocation } from "../../reader/schemas/reading-location";
import { constants_readingSessionSync } from "../constants";

/** One stretch of reading one book on one device. The app chooses the id, so a resent session updates the same row. */
export const schema_readingSession = z.object({
  id: z.uuid().brand<"reading-session-id">(),
  startLocation: schema_readingLocation,
  endLocation: schema_readingLocation,
  /** The highest zero-based page reached during the session. */
  furthestPage: z.int().nonnegative(),
  startedAt: schema_jlmrDate_isoInstant,
  endedAt: schema_jlmrDate_isoInstant,
});
export type Schema_ReadingSession = z.infer<typeof schema_readingSession>;

// Each session carries its book, so the server can create the book row the session points at.
export const schema_saveReadingSessions = z.object({
  deviceId: schema_device.shape.id,
  sessions: z
    .array(schema_readingSession.extend({ book: schema_book }))
    .min(1)
    .max(constants_readingSessionSync.MAX_BATCH),
});
export type Schema_SaveReadingSessions = z.infer<typeof schema_saveReadingSessions>;
