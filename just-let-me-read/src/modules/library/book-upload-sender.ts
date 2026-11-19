import type { Schema_User } from "@jlmr/shared/modules/auth/schemas/user";

import { appDb } from "@/integrations/drizzle/drizzle-client";
import { orpcClient } from "@/integrations/orpc/client";

import type { Schema_LibraryBook } from "./schemas/library-book";
import { service_bookUpload_send } from "./services/send-book-uploads";

export type BookUploadSnapshot = {
  current: { bookId: Schema_LibraryBook["id"]; percent: number } | null;
  // Books confirmed since launch.
  confirmed: number;
};

let snapshot: BookUploadSnapshot = { current: null, confirmed: 0 };
const listeners = new Set<() => void>();
let running: Promise<boolean> | null = null;
let requestedAgain = false;

export function bookUploadSender_subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function bookUploadSender_snapshot() {
  return snapshot;
}

export function bookUploadSender_request(userId: Schema_User["id"]) {
  void bookUploadSender_requestAndWait(userId);
}

/** Resolves with true when every upload in the run went through. */
export function bookUploadSender_requestAndWait(userId: Schema_User["id"]) {
  if (running) {
    requestedAgain = true;
    return running;
  }
  running = sendUntilQuiet(userId).finally(() => {
    running = null;
    setSnapshot({ ...snapshot, current: null });
  });
  return running;
}

async function sendUntilQuiet(userId: Schema_User["id"]) {
  do {
    requestedAgain = false;
    const [sendError] = await service_bookUpload_send(
      { db: appDb(), orpc: orpcClient },
      {
        userId,
        onProgress: (bookId, fraction) => {
          // Progress events arrive many times a second. Only a new whole percent re-renders.
          const percent = Math.floor(fraction * 100);
          if (snapshot.current?.bookId === bookId && snapshot.current.percent === percent) return;
          setSnapshot({ ...snapshot, current: { bookId, percent } });
        },
        onConfirmed: () => setSnapshot({ current: null, confirmed: snapshot.confirmed + 1 }),
      },
    );
    if (sendError) {
      console.warn("Uploading books failed", sendError.reason);
      return false;
    }
  } while (requestedAgain);
  return true;
}

function setSnapshot(next: BookUploadSnapshot) {
  snapshot = next;
  for (const listener of listeners) listener();
}
