import { jlmrDate_isoInstantNow } from "@jlmr/shared/date-and-time/iso-instant";
import type { Schema_Book } from "@jlmr/shared/modules/library/schemas/book";
import type { Schema_ReadingLocation } from "@jlmr/shared/modules/reader/schemas/reading-location";
import { constants_jumpGuard, constants_openingSpot } from "@jlmr/shared/modules/tracking/constants";
import {
  type JumpGuardState,
  jumpGuard_open,
  jumpGuard_save,
  jumpGuard_settle,
  jumpGuard_tick,
} from "@jlmr/shared/modules/tracking/jump-guard";
import { useEffect, useRef, useState } from "react";

/**
 * Holds back big jumps (LS5). Returns the function to call on every settle, the function to call
 * before a move the reader chose, and the spot to go back to while a jump is pending. `onCommit` runs for each location that becomes the reader's spot. Pass
 * a null book while the book is loading.
 */
export function useJumpGuard(
  book: { contentHash: Schema_Book["contentHash"]; location: Schema_ReadingLocation | null } | null,
  onCommit: (location: Schema_ReadingLocation) => void,
) {
  const guard = useRef<JumpGuardState | null>(null);
  const [backTo, setBackTo] = useState<Schema_ReadingLocation | null>(null);
  // The timer below outlives renders, so it reads the latest onCommit through a ref.
  const onCommitRef = useRef(onCommit);
  useEffect(() => {
    onCommitRef.current = onCommit;
  });

  const contentHash = book?.contentHash ?? null;
  useEffect(() => {
    if (book === null) return;
    guard.current = jumpGuard_open(book.location ?? constants_openingSpot.FIRST_PAGE);
    return () => {
      guard.current = null;
      setBackTo(null);
    };
    // The opening spot only matters when the book opens, so the effect leaves `book` out.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [contentHash]);

  function apply(step: { state: JumpGuardState; commit: Schema_ReadingLocation | null }) {
    guard.current = step.state;
    setBackTo(step.state.pending === null ? null : step.state.spot);
    if (step.commit !== null) onCommitRef.current(step.commit);
  }

  // Commits a pending jump once it is old enough, even when the reader never settles again. A
  // second jump keeps the first jump's time and the same backTo, so the timer keeps running.
  useEffect(() => {
    if (backTo === null) return;
    const timer = setTimeout(() => {
      if (guard.current !== null) apply(jumpGuard_tick(guard.current, { at: jlmrDate_isoInstantNow() }));
    }, constants_jumpGuard.CONFIRM_MS);
    return () => clearTimeout(timer);
  }, [backTo]);

  function onSettle(location: Schema_ReadingLocation) {
    if (guard.current === null) return;
    apply(jumpGuard_settle(guard.current, { location, at: jlmrDate_isoInstantNow() }));
  }

  // The reader is about to go to `location` on purpose, such as a "Back to" click. The guard takes
  // the location as the spot, so the move is no jump.
  function expect(location: Schema_ReadingLocation) {
    if (guard.current === null) return;
    apply({ state: jumpGuard_open(location), commit: null });
  }

  // The reader chose "Save this spot" while a jump is pending.
  function save() {
    if (guard.current === null) return;
    apply(jumpGuard_save(guard.current));
  }

  return { onSettle, expect, save, backTo };
}
