import type { Schema_User } from "@jlmr/shared/modules/auth/schemas/user";

import { appDb } from "@/integrations/drizzle/drizzle-client";
import { orpcClient } from "@/integrations/orpc/client";

import type { Schema_LibraryBook } from "./schemas/library-book";
import { service_bookUpload_send } from "./services/send-book-uploads";

// Every trigger asks for uploads here, so only one run uploads at a time, like the tracking
// sender. A request during a run makes the run go once more, so a book added mid-run still goes
// out. A failed run does not repeat. The next trigger tries again. The library reads the snapshot
// to label each row (card 03 U7).

/** `current` is the book uploading now. `confirmed` counts the books confirmed since launch. */
export type BookUploadSnapshot = {
  current: { bookId: Schema_LibraryBook["id"]; percent: number } | null;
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

/** Asks for uploads and resolves once the run ends: true when every upload went through. */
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
  let more = false;
  do {
    requestedAgain = false;
    const [sendError, sent] = await service_bookUpload_send(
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
    more = sent.more;
  } while (requestedAgain || more);
  return true;
}

function setSnapshot(next: BookUploadSnapshot) {
  snapshot = next;
  for (const listener of listeners) listener();
}
