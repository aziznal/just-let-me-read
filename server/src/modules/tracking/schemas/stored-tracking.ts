import { schema_jlmrDate_isoInstant } from "@jlmr/shared/date-and-time/iso-instant";
import { schema_book } from "@jlmr/shared/modules/library/schemas/book";
import { schema_saveReadingSessions } from "@jlmr/shared/modules/reading-session/schemas/reading-session";
import { schema_readingLocation } from "@jlmr/shared/modules/reader/schemas/reading-location";
import { z } from "zod";

/** This browser's spot in one book. */
export const schema_localTrackingSpot = z.object({
  location: schema_readingLocation,
  updatedAt: schema_jlmrDate_isoInstant,
});
export type Schema_LocalTrackingSpot = z.infer<typeof schema_localTrackingSpot>;

/** Every book's spot in this browser, keyed by content hash. */
export const schema_localTrackingStore = z.record(schema_book.shape.contentHash, schema_localTrackingSpot);

/** One session waiting to be sent, with its book. */
export const schema_serverTrackingEntry = schema_saveReadingSessions.shape.sessions.element;
export type Schema_ServerTrackingEntry = z.infer<typeof schema_serverTrackingEntry>;

export const schema_serverTrackingStore = z.array(schema_serverTrackingEntry);
