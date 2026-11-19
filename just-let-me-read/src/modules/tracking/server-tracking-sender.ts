import type { Schema_User } from "@jlmr/shared/modules/auth/schemas/user";

import { appDb } from "@/integrations/drizzle/drizzle-client";
import { orpcClient } from "@/integrations/orpc/client";

import { constants_serverTrackingSender } from "./constants";
import { service_serverTracking_send } from "./services/send-server-tracking";

// Every trigger in the app asks for a send here, so only one send runs at a time. A request that
// arrives during a send makes the send run once more when it finishes, so a session saved
// mid-send still goes out. A failed send does not repeat. The next trigger tries again.

let running: Promise<boolean> | null = null;
let requestedAgain = false;
let lastStartedAt = 0;

export function serverTrackingSender_request(userId: Schema_User["id"]) {
  void serverTrackingSender_requestAndWait(userId);
}

/** Asks for a send and resolves once the send ends: true when every session went out. */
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
