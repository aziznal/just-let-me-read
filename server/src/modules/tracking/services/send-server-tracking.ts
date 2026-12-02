import type { Schema_User } from "@jlmr/shared/modules/auth/schemas/user";
import { constants_readingSessionSync } from "@jlmr/shared/modules/reading-session/constants";
import { err, ok, tryCatch } from "@jlmr/shared/result";

import type { orpcClient } from "#/integrations/orpc/client.ts";
import { storedJson_read, storedJson_write } from "#/lib/stored-json.ts";
import { service_browserDevice_get } from "#/modules/device/services/get-browser-device.ts";

import { constants_trackingStorage } from "../constants.ts";
import { schema_serverTrackingStore } from "../schemas/stored-tracking.ts";

/**
 * Sends every unsent session to the server, one batch at a time, and removes each batch the server
 * accepts. A failure stops the send, and the unsent sessions wait for the next one.
 */
export async function service_serverTracking_send(
  ctx: { orpc: typeof orpcClient },
  args: { userId: Schema_User["id"] },
) {
  const [deviceError, device] = service_browserDevice_get();
  if (deviceError) return err(deviceError);

  // The server keeps an existing device row, so registering before every send costs one request
  // and covers a browser the server has never seen.
  const [registerRequestError, registerResult] = await tryCatch(() =>
    ctx.orpc.device.register({ id: device.id, name: device.name }),
  );
  if (registerRequestError) return err({ reason: "server-tracking/send/request-failed" });
  const [registerError] = registerResult;
  if (registerError) return err({ reason: "server-tracking/send/register-rejected" });

  const key = constants_trackingStorage.SERVER_TRACKING_KEY_PREFIX + args.userId;
  for (;;) {
    const sessions = (storedJson_read(key, schema_serverTrackingStore) ?? []).slice(
      0,
      constants_readingSessionSync.MAX_BATCH,
    );
    if (sessions.length === 0) break;

    const [saveRequestError, saveResult] = await tryCatch(() =>
      ctx.orpc.readingSession.save({ deviceId: device.id, sessions }),
    );
    if (saveRequestError) return err({ reason: "server-tracking/send/request-failed" });
    const [saveError] = saveResult;
    if (saveError) return err({ reason: "server-tracking/send/save-rejected" });

    // A session that grew while the request was in flight has a later end time than the one sent,
    // so it stays and goes out with the next send.
    const sent = new Set(sessions.map((session) => `${session.id}@${session.endedAt}`));
    const left = (storedJson_read(key, schema_serverTrackingStore) ?? []).filter(
      (entry) => !sent.has(`${entry.id}@${entry.endedAt}`),
    );
    if (!storedJson_write(key, left)) return err({ reason: "server-tracking/send/write-failed" });

    if (sessions.length < constants_readingSessionSync.MAX_BATCH) break;
  }

  return ok(undefined);
}
