import {
  jlmrDate_msBetween,
  type Schema_JlmrDate_IsoInstant,
} from "../../date-and-time/iso-instant";
import type { Schema_ReadingLocation } from "../reader/schemas/reading-location";

import { constants_jumpGuard } from "./constants";

export type JumpGuardState = {
  /** The last committed location. */
  spot: Schema_ReadingLocation;
  /** The latest location after a big jump, and when the jump happened. Null without a jump. */
  pending: { location: Schema_ReadingLocation; since: Schema_JlmrDate_IsoInstant } | null;
};

type JumpGuardStep = { state: JumpGuardState; commit: Schema_ReadingLocation | null };

export function jumpGuard_open(spot: Schema_ReadingLocation): JumpGuardState {
  return { spot, pending: null };
}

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

/** The reader chose to keep the pending jump. Commits the jump at once. */
export function jumpGuard_save(state: JumpGuardState): JumpGuardStep {
  if (state.pending === null) return { state, commit: null };
  return { state: { spot: state.pending.location, pending: null }, commit: state.pending.location };
}

/** Time passed with no settle. Commits a pending jump that is old enough. */
export function jumpGuard_tick(state: JumpGuardState, args: { at: Schema_JlmrDate_IsoInstant }): JumpGuardStep {
  const pending = state.pending;
  if (pending === null || jlmrDate_msBetween(pending.since, args.at) < constants_jumpGuard.CONFIRM_MS) {
    return { state, commit: null };
  }
  return { state: { spot: pending.location, pending: null }, commit: pending.location };
}
