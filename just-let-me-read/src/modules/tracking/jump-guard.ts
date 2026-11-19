import {
  jlmrDate_msBetween,
  type Schema_JlmrDate_IsoInstant,
} from "@jlmr/shared/date-and-time/iso-instant";
import type { Schema_ReadingLocation } from "@jlmr/shared/modules/reader/schemas/reading-location";

import { constants_jumpGuard } from "./constants";

// The jump guard keeps a fumbled scrub from becoming the reader's spot (LS5). It is plain logic,
// like the session tracker: every function takes the state and an event, and returns the next
// state plus the location to commit, if any. Committing means saving the location locally and
// feeding it to the session tracker. Until a big jump is committed, the old spot stays saved.
//
// A settle more than JUMP_PAGES from the spot is a big jump. The jump commits once CONFIRM_MS has
// passed since it, and is dropped when the reader settles back within JUMP_PAGES of the spot.

export type JumpGuardState = {
  /** The last committed location. */
  spot: Schema_ReadingLocation;
  /** The latest location after a big jump, and when the jump happened. Null without a jump. */
  pending: { location: Schema_ReadingLocation; since: Schema_JlmrDate_IsoInstant } | null;
};

type JumpGuardStep = { state: JumpGuardState; commit: Schema_ReadingLocation | null };

/** The book opened at `spot`. */
export function jumpGuard_open(spot: Schema_ReadingLocation): JumpGuardState {
  return { spot, pending: null };
}

/** The reader settled at `location`. */
export function jumpGuard_settle(
  state: JumpGuardState,
  args: { location: Schema_ReadingLocation; at: Schema_JlmrDate_IsoInstant },
): JumpGuardStep {
  const far = Math.abs(args.location.page - state.spot.page) > constants_jumpGuard.JUMP_PAGES;
  if (!far) return { state: { spot: args.location, pending: null }, commit: args.location };

  // A second jump during a pending one keeps the first jump's time.
  const since = state.pending?.since ?? args.at;
  if (jlmrDate_msBetween(since, args.at) >= constants_jumpGuard.CONFIRM_MS) {
    return { state: { spot: args.location, pending: null }, commit: args.location };
  }
  return { state: { spot: state.spot, pending: { location: args.location, since } }, commit: null };
}

/** Time passed with no settle. Commits a pending jump that is old enough. */
export function jumpGuard_tick(state: JumpGuardState, args: { at: Schema_JlmrDate_IsoInstant }): JumpGuardStep {
  const pending = state.pending;
  if (pending === null || jlmrDate_msBetween(pending.since, args.at) < constants_jumpGuard.CONFIRM_MS) {
    return { state, commit: null };
  }
  return { state: { spot: pending.location, pending: null }, commit: pending.location };
}
