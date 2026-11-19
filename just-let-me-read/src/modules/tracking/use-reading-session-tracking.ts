import { jlmrDate_isoInstantNow } from "@jlmr/shared/date-and-time/iso-instant";
import type { Schema_User } from "@jlmr/shared/modules/auth/schemas/user";
import type { Schema_ReadingLocation } from "@jlmr/shared/modules/reader/schemas/reading-location";
import { schema_readingSession } from "@jlmr/shared/modules/reading-session/schemas/reading-session";
import * as Crypto from "expo-crypto";
import { useEffect, useRef } from "react";
import { AppState } from "react-native";

import { appDb } from "@/integrations/drizzle/drizzle-client";

import type { Schema_LibraryBook } from "../library/schemas/library-book";

import { constants_openingSpot } from "./constants";
import { serverTrackingSender_request, serverTrackingSender_requestThrottled } from "./server-tracking-sender";
import { service_serverTracking_save } from "./services/save-server-tracking";
import {
  type SessionTrackerState,
  sessionTracker_pause,
  sessionTracker_resume,
  sessionTracker_settle,
} from "./session-tracker";

/**
 * Turns the open book's settles into reading sessions and saves each change to server tracking.
 * Returns the function to call on every settle. Pass a null book while the book is loading.
 */
export function useReadingSessionTracking(
  book: { id: Schema_LibraryBook["id"]; location: Schema_ReadingLocation | null } | null,
  userId: Schema_User["id"] | null,
) {
  const tracker = useRef<SessionTrackerState | null>(null);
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

  return function onSettle(spot: Schema_ReadingLocation) {
    const current = tracker.current;
    if (!current || !bookId || !userId) return;

    const next = sessionTracker_settle(current, {
      spot,
      at: jlmrDate_isoInstantNow(),
      newId: () => schema_readingSession.shape.id.parse(Crypto.randomUUID()),
    });
    tracker.current = next;

    service_serverTracking_save({ db: appDb() }, { userId, bookId, session: next.session }).then(([saveError]) => {
      if (saveError) console.warn("Saving the reading session failed", saveError.reason);
    });
    serverTrackingSender_requestThrottled(userId);
  };
}
