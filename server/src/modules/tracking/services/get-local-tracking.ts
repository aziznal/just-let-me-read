import type { Schema_User } from "@jlmr/shared/modules/auth/schemas/user";
import type { Schema_Book } from "@jlmr/shared/modules/library/schemas/book";

import { storedJson_read } from "#/lib/stored-json.ts";

import { constants_trackingStorage } from "../constants.ts";
import { schema_localTrackingStore } from "../schemas/stored-tracking.ts";

/** This browser's spot in the book. Both fields are null before the first spot. A missing or unreadable store reads as no spot. */
export function service_localTracking_get(args: { userId: Schema_User["id"]; contentHash: Schema_Book["contentHash"] }) {
  const store = storedJson_read(constants_trackingStorage.LOCAL_TRACKING_KEY_PREFIX + args.userId, schema_localTrackingStore);
  const spot = store?.[args.contentHash];
  return { location: spot?.location ?? null, updatedAt: spot?.updatedAt ?? null };
}
