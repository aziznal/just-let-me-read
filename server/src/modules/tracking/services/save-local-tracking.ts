import { jlmrDate_isoInstantNow } from "@jlmr/shared/date-and-time/iso-instant";
import type { Schema_User } from "@jlmr/shared/modules/auth/schemas/user";
import type { Schema_Book } from "@jlmr/shared/modules/library/schemas/book";
import type { Schema_ReadingLocation } from "@jlmr/shared/modules/reader/schemas/reading-location";
import { err, ok } from "@jlmr/shared/result";

import { storedJson_read, storedJson_write } from "#/lib/stored-json.ts";

import { constants_trackingStorage } from "../constants.ts";
import { schema_localTrackingStore } from "../schemas/stored-tracking.ts";

/** Saves this browser's spot in the book. */
export function service_localTracking_save(args: {
  userId: Schema_User["id"];
  contentHash: Schema_Book["contentHash"];
  location: Schema_ReadingLocation;
}) {
  const key = constants_trackingStorage.LOCAL_TRACKING_KEY_PREFIX + args.userId;
  const store = storedJson_read(key, schema_localTrackingStore) ?? {};
  store[args.contentHash] = { location: args.location, updatedAt: jlmrDate_isoInstantNow() };
  if (!storedJson_write(key, store)) return err({ reason: "local-tracking/save/write-failed" });

  return ok(undefined);
}
