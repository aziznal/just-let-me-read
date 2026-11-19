import { jlmrDate_isoInstantNow } from "@jlmr/shared/date-and-time/iso-instant";
import type { Schema_User } from "@jlmr/shared/modules/auth/schemas/user";
import type { Schema_ReadingLocation } from "@jlmr/shared/modules/reader/schemas/reading-location";
import { schema_readingSession } from "@jlmr/shared/modules/reading-session/schemas/reading-session";
import * as Crypto from "expo-crypto";
import { useEffect, useRef } from "react";
import { AppState } from "react-native";

import { appDb } from "@/integrations/drizzle/drizzle-client";

import type { Schema_LibraryBook } from "../library/schemas/library-book";

import { serverTrackingSender_request, serverTrackingSender_requestThrottled } from "./server-tracking-sender";
import { service_serverTracking_save } from "./services/save-server-tracking";
import {
  type SessionTrackerState,
  sessionTracker_pause,
  sessionTracker_resume,
  sessionTracker_settle,
} from "./session-tracker";

// Where PageList opens a book that has no saved spot.
export const firstPageSpot: Schema_ReadingLocation = { page: 0, pageY: 0, zoom: 1, centerX: 0.5 };

const newSessionId = () => schema_readingSession.shape.id.parse(Crypto.randomUUID());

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
  const openedAt = book?.location ?? firstPageSpot;

  useEffect(() => {
    if (!bookId || !userId) return;

    tracker.current = sessionTracker_resume({ spot: openedAt, at: jlmrDate_isoInstantNow() });

    // The app-wide sync sends on background. The session only has to end here.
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

    const next = sessionTracker_settle(current, { spot, at: jlmrDate_isoInstantNow(), newId: newSessionId });
    tracker.current = next;

    service_serverTracking_save({ db: appDb() }, { userId, bookId, session: next.session }).then(([saveError]) => {
      if (saveError) console.warn("Saving the reading session failed", saveError.reason);
    });
    serverTrackingSender_requestThrottled(userId);
  };
}
