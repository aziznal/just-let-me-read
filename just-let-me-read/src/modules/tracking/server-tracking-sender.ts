import type { Schema_User } from "@jlmr/shared/modules/auth/schemas/user";
import { constants_serverTrackingSender } from "@jlmr/shared/modules/tracking/constants";

import { appDb } from "@/integrations/drizzle/drizzle-client";
import { orpcClient } from "@/integrations/orpc/client";

import { service_serverTracking_send } from "./services/send-server-tracking";

let running: Promise<boolean> | null = null;
let requestedAgain = false;
let lastStartedAt = 0;

export function serverTrackingSender_request(userId: Schema_User["id"]) {
  void serverTrackingSender_requestAndWait(userId);
}

/** Resolves with true when every session in the send went out. */
export function serverTrackingSender_requestAndWait(userId: Schema_User["id"]) {
  if (running) {
    requestedAgain = true;
    return running;
  }
  running = sendUntilQuiet(userId).finally(() => {
    running = null;
  });
  return running;
}

/** Asks for a send unless one started within the send interval. */
export function serverTrackingSender_requestThrottled(userId: Schema_User["id"]) {
  if (Date.now() - lastStartedAt < constants_serverTrackingSender.SEND_INTERVAL_MS) return;
  serverTrackingSender_request(userId);
}

async function sendUntilQuiet(userId: Schema_User["id"]) {
  do {
    requestedAgain = false;
    lastStartedAt = Date.now();
    const [sendError] = await service_serverTracking_send({ db: appDb(), orpc: orpcClient }, { userId });
    if (sendError) {
      console.warn("Sending reading sessions failed", sendError.reason);
      return false;
    }
  } while (requestedAgain);
  return true;
}
