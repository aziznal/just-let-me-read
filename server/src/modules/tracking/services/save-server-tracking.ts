import type { Schema_User } from "@jlmr/shared/modules/auth/schemas/user";
import { err, ok } from "@jlmr/shared/result";

import { storedJson_read, storedJson_write } from "#/lib/stored-json.ts";

import { constants_trackingStorage } from "../constants.ts";
import { type Schema_ServerTrackingEntry, schema_serverTrackingStore } from "../schemas/stored-tracking.ts";

/** Saves a session to send, replacing the stored copy with the same id. */
export function service_serverTracking_save(args: { userId: Schema_User["id"]; entry: Schema_ServerTrackingEntry }) {
  const key = constants_trackingStorage.SERVER_TRACKING_KEY_PREFIX + args.userId;
  const entries = storedJson_read(key, schema_serverTrackingStore) ?? [];
  const others = entries.filter((entry) => entry.id !== args.entry.id);
  if (!storedJson_write(key, [...others, args.entry])) return err({ reason: "server-tracking/save/write-failed" });

  return ok(undefined);
}
