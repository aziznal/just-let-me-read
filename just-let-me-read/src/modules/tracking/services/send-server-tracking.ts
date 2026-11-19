import { constants_readingSessionSync } from "@jlmr/shared/modules/reading-session/constants";
import type { Schema_User } from "@jlmr/shared/modules/auth/schemas/user";
import { err, ok, tryCatch } from "@jlmr/shared/result";

import type { DatabaseClient } from "@/integrations/drizzle/drizzle-client";
import type { orpcClient } from "@/integrations/orpc/client";

import { service_device_get } from "../../device/services/get-device";

import { service_serverTracking_deleteSent } from "./delete-server-tracking";
import { service_serverTracking_listUnsent } from "./list-server-tracking";

/**
 * Sends every unsent session to the server, one batch at a time, and deletes each batch the
 * server accepts. Returns how many sessions went out. A failure stops the send, and the unsent
 * rows wait for the next one.
 */
export async function service_serverTracking_send(
  ctx: { db: DatabaseClient; orpc: typeof orpcClient },
  args: { userId: Schema_User["id"] },
) {
  const [deviceError, device] = await service_device_get();
  if (deviceError) return err(deviceError);

  // The server keeps an existing device row, so registering before every send costs one request
  // and covers a device the server has never seen.
  const [registerRequestError, registerResult] = await tryCatch(() =>
    ctx.orpc.device.register({ id: device.id, name: device.name }),
  );
  if (registerRequestError) return err({ reason: "server-tracking/send/request-failed" });
  const [registerError] = registerResult;
  if (registerError) return err({ reason: "server-tracking/send/register-rejected" });

  let sent = 0;
  for (;;) {
    const [listError, unsent] = await service_serverTracking_listUnsent(ctx, args);
    if (listError) return err(listError);
    if (unsent.sessions.length === 0) break;

    const [saveRequestError, saveResult] = await tryCatch(() =>
      ctx.orpc.readingSession.save({ deviceId: device.id, sessions: unsent.sessions }),
    );
    if (saveRequestError) return err({ reason: "server-tracking/send/request-failed" });
    const [saveError] = saveResult;
    if (saveError) return err({ reason: "server-tracking/send/save-rejected" });

    const [deleteError] = await service_serverTracking_deleteSent(ctx, { userId: args.userId, sessions: unsent.sessions });
    if (deleteError) return err(deleteError);

    sent += unsent.sessions.length;
    if (unsent.sessions.length < constants_readingSessionSync.MAX_BATCH) break;
  }

  return ok({ sent });
}
