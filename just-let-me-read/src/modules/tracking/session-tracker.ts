import {
  jlmrDate_msBetween,
  type Schema_JlmrDate_IsoInstant,
} from "@jlmr/shared/date-and-time/iso-instant";
import type { Schema_ReadingLocation } from "@jlmr/shared/modules/reader/schemas/reading-location";
import type { Schema_ReadingSession } from "@jlmr/shared/modules/reading-session/schemas/reading-session";

import { constants_sessionTracker } from "./constants";

// The session tracker turns reader events for one open book into reading sessions. It is plain
// logic: every function takes the tracker state and an event, and returns the next state. The
// caller owns the clock, the ids and the files.
//
// A session starts at the first settle after the book opens or the app returns to the
// foreground, grows on every settle after that, and ends when the app goes to the background,
// the book closes, or two settles are further apart than the idle limit.

export type SessionTrackerState = {
  /** Where the reader is now. A new session starts here. */
  spot: Schema_ReadingLocation;
  /** When the book opened or the app came back, until the first settle uses it. */
  resumedAt: Schema_JlmrDate_IsoInstant | null;
  /** The session being read, or null between sessions. */
  session: Schema_ReadingSession | null;
};

/** The book opened at `spot`, or the app came back to the foreground with the book open. */
export function sessionTracker_resume(args: {
  spot: Schema_ReadingLocation;
  at: Schema_JlmrDate_IsoInstant;
}): SessionTrackerState {
  return { spot: args.spot, resumedAt: args.at, session: null };
}

/**
 * The reader settled at `spot`. Returns the next state. The state's session is the one to save,
 * because every settle changes it.
 */
export function sessionTracker_settle(
  state: SessionTrackerState,
  args: {
    spot: Schema_ReadingLocation;
    at: Schema_JlmrDate_IsoInstant;
    newId: () => Schema_ReadingSession["id"];
  },
): SessionTrackerState & { session: Schema_ReadingSession } {
  const current = state.session;
  if (current && jlmrDate_msBetween(current.endedAt, args.at) <= constants_sessionTracker.IDLE_LIMIT_MS) {
    return {
      spot: args.spot,
      resumedAt: null,
      session: {
        ...current,
        endLocation: args.spot,
        furthestPage: Math.max(current.furthestPage, args.spot.page),
        endedAt: args.at,
      },
    };
  }

  // Reading began when the book opened, unless the reader sat idle before the first settle.
  const startedAt =
    state.resumedAt && jlmrDate_msBetween(state.resumedAt, args.at) <= constants_sessionTracker.IDLE_LIMIT_MS
      ? state.resumedAt
      : args.at;

  return {
    spot: args.spot,
    resumedAt: null,
    session: {
      id: args.newId(),
      startLocation: state.spot,
      endLocation: args.spot,
      furthestPage: Math.max(state.spot.page, args.spot.page),
      startedAt,
      endedAt: args.at,
    },
  };
}

/**
 * The app went to the background or the book closed. The session ends. The last settle already
 * saved it, so nothing new needs saving.
 */
export function sessionTracker_pause(state: SessionTrackerState): SessionTrackerState {
  return { spot: state.spot, resumedAt: null, session: null };
}
