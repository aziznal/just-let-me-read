import type { Schema_User } from "@jlmr/shared/modules/auth/schemas/user";
import { schema_book } from "@jlmr/shared/modules/library/schemas/book";

import { storedJson_read } from "#/lib/stored-json.ts";

import { constants_trackingStorage } from "../constants.ts";
import { type Schema_LocalTrackingSpot, schema_localTrackingStore } from "../schemas/stored-tracking.ts";

/** The book last read in this browser, with its spot. Null before the first spot. */
export function service_localTracking_getLastRead(args: { userId: Schema_User["id"] }) {
  const store = storedJson_read(constants_trackingStorage.LOCAL_TRACKING_KEY_PREFIX + args.userId, schema_localTrackingStore);

  let newest: { contentHash: string; spot: Schema_LocalTrackingSpot } | null = null;
  for (const [contentHash, spot] of Object.entries(store ?? {})) {
    // Iso instants sort as strings.
    if (newest === null || spot.updatedAt > newest.spot.updatedAt) newest = { contentHash, spot };
  }
  const contentHash = schema_book.shape.contentHash.safeParse(newest?.contentHash);
  if (newest === null || !contentHash.success) return null;

  return { contentHash: contentHash.data, ...newest.spot };
}
