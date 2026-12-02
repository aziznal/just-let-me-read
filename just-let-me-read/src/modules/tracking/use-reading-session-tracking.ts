import { jlmrDate_isoInstantNow } from "@jlmr/shared/date-and-time/iso-instant";
import type { Schema_User } from "@jlmr/shared/modules/auth/schemas/user";
import type { Schema_ReadingLocation } from "@jlmr/shared/modules/reader/schemas/reading-location";
import { schema_readingSession } from "@jlmr/shared/modules/reading-session/schemas/reading-session";
import { constants_openingSpot } from "@jlmr/shared/modules/tracking/constants";
import {
  type SessionTrackerState,
  sessionTracker_pause,
  sessionTracker_resume,
  sessionTracker_settle,
} from "@jlmr/shared/modules/tracking/session-tracker";
import * as Crypto from "expo-crypto";
import { useEffect, useRef } from "react";
import { AppState } from "react-native";

import { appDb } from "@/integrations/drizzle/drizzle-client";

import type { Schema_LibraryBook } from "../library/schemas/library-book";

import {
  serverTrackingSender_request,
  serverTrackingSender_requestAndWait,
  serverTrackingSender_requestThrottled,
} from "./server-tracking-sender";
import { service_serverTracking_save } from "./services/save-server-tracking";

/**
 * Turns the open book's settles into reading sessions and saves each change to server tracking.
 * Returns the function to call on every settle, and `saveNow` for the reader's "Save spot" button.
 * Pass a null book while the book is loading.
 */
export function useReadingSessionTracking(
  book: { id: Schema_LibraryBook["id"]; location: Schema_ReadingLocation | null } | null,
  userId: Schema_User["id"] | null,
) {
  const tracker = useRef<SessionTrackerState | null>(null);
  // Saves run one after another, so saveNow can wait for every save before it sends.
  const saves = useRef<Promise<unknown>>(Promise.resolve());
  const bookId = book?.id ?? null;
  const openingSpot = book?.location ?? constants_openingSpot.FIRST_PAGE;

  useEffect(() => {
    if (!bookId || !userId) return;

    tracker.current = sessionTracker_resume({ spot: openingSpot, at: jlmrDate_isoInstantNow() });

    const appState = AppState.addEventListener("change", (state) => {
      const current = tracker.current;
      if (!current) return;
      if (state === "background") tracker.current = sessionTracker_pause(current);
      if (state === "active") tracker.current = sessionTracker_resume({ spot: current.spot, at: jlmrDate_isoInstantNow() });
    });

    return () => {
      appState.remove();
      tracker.current = null;
      serverTrackingSender_request(userId);
    };
    // The spot the book opened at only matters when the book opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bookId, userId]);

  function onSettle(spot: Schema_ReadingLocation) {
    const current = tracker.current;
    if (!current || !bookId || !userId) return;

    const next = sessionTracker_settle(current, {
      spot,
      at: jlmrDate_isoInstantNow(),
      newId: () => schema_readingSession.shape.id.parse(Crypto.randomUUID()),
    });
    tracker.current = next;

    const session = next.session;
    saves.current = saves.current.then(async () => {
      const [saveError] = await service_serverTracking_save({ db: appDb() }, { userId, bookId, session });
      if (saveError) console.warn("Saving the reading session failed", saveError.reason);
    });
    serverTrackingSender_requestThrottled(userId);
  }

  /**
   * Settles the current spot and sends the unsent sessions at once, without the send interval.
   * Resolves with true when the server has the spot.
   */
  async function saveNow() {
    const current = tracker.current;
    if (!current || !userId) return false;
    onSettle(current.spot);
    await saves.current;
    return serverTrackingSender_requestAndWait(userId);
  }

  return { onSettle, saveNow };
}
