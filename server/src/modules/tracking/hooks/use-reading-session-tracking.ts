import { jlmrDate_isoInstantNow } from "@jlmr/shared/date-and-time/iso-instant";
import type { Schema_User } from "@jlmr/shared/modules/auth/schemas/user";
import type { Schema_Book } from "@jlmr/shared/modules/library/schemas/book";
import type { Schema_ReadingLocation } from "@jlmr/shared/modules/reader/schemas/reading-location";
import { schema_readingSession } from "@jlmr/shared/modules/reading-session/schemas/reading-session";
import { constants_openingSpot } from "@jlmr/shared/modules/tracking/constants";
import {
  type SessionTrackerState,
  sessionTracker_pause,
  sessionTracker_resume,
  sessionTracker_settle,
} from "@jlmr/shared/modules/tracking/session-tracker";
import { useEffect, useRef } from "react";

import {
  serverTrackingSender_request,
  serverTrackingSender_requestAndWait,
  serverTrackingSender_requestThrottled,
} from "../server-tracking-sender.ts";
import { service_serverTracking_save } from "../services/save-server-tracking.ts";

/**
 * Turns the open book's settles into reading sessions and saves each change to the sessions waiting
 * to be sent. Returns the function to call on every settle, and `saveNow` for the reader's "Save spot"
 * button.
 * Pass a null book while the book is loading.
 */
export function useReadingSessionTracking(
  book: { book: Schema_Book; location: Schema_ReadingLocation | null } | null,
  userId: Schema_User["id"],
) {
  const tracker = useRef<SessionTrackerState | null>(null);
  const contentHash = book?.book.contentHash ?? null;
  const openingSpot = book?.location ?? constants_openingSpot.FIRST_PAGE;

  useEffect(() => {
    if (!contentHash) return;

    tracker.current = sessionTracker_resume({ spot: openingSpot, at: jlmrDate_isoInstantNow() });

    // A hidden tab is the web's version of the app going to the background.
    // Docs: https://developer.mozilla.org/en-US/docs/Web/API/Document/visibilitychange_event
    function onVisibilityChange() {
      const current = tracker.current;
      if (!current) return;
      if (document.visibilityState === "hidden") {
        tracker.current = sessionTracker_pause(current);
        serverTrackingSender_request(userId);
      } else {
        tracker.current = sessionTracker_resume({ spot: current.spot, at: jlmrDate_isoInstantNow() });
      }
    }
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
      tracker.current = null;
      serverTrackingSender_request(userId);
    };
    // The spot the book opened at only matters when the book opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [contentHash, userId]);

  function onSettle(spot: Schema_ReadingLocation) {
    const current = tracker.current;
    if (!current || !book) return;

    const next = sessionTracker_settle(current, {
      spot,
      at: jlmrDate_isoInstantNow(),
      newId: () => schema_readingSession.shape.id.parse(crypto.randomUUID()),
    });
    tracker.current = next;

    const [saveError] = service_serverTracking_save({ userId, entry: { ...next.session, book: book.book } });
    if (saveError) console.warn("Saving the reading session failed", saveError.reason);
    serverTrackingSender_requestThrottled(userId);
  }

  /**
   * Settles the current spot and sends the unsent sessions at once, without the send interval.
   * Resolves with true when the server has the spot.
   */
  async function saveNow() {
    const current = tracker.current;
    if (!current) return false;
    onSettle(current.spot);
    return serverTrackingSender_requestAndWait(userId);
  }

  return { onSettle, saveNow };
}
