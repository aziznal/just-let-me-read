import type { Schema_ReadingLocation } from "../reader/schemas/reading-location";

export const constants_openingSpot = {
  // Where a book with no saved spot opens.
  FIRST_PAGE: { page: 0, pageY: 0, zoom: 1, centerX: 0.5 } satisfies Schema_ReadingLocation,
};

export const constants_sessionTracker = {
  // A gap longer than this between two settles ends the session (LS10 on card 03).
  IDLE_LIMIT_MS: 5 * 60 * 1000,
};

export const constants_serverTrackingSender = {
  // While reading, a settle sends the unsent sessions at most this often.
  SEND_INTERVAL_MS: 30 * 1000,
};

export const constants_bookSpots = {
  // Opening a book waits this long at most for the other devices' spots.
  REQUEST_TIMEOUT_MS: 10 * 1000,
};

export const constants_jumpGuard = {
  // A settle further than this many pages from the reader's spot is a big jump (LS5).
  JUMP_PAGES: 10,
  // A big jump becomes the reader's spot after this long, unless the reader goes back.
  CONFIRM_MS: 60 * 1000,
};

export const constants_lastRead = {
  // The library waits this long at most for the server's last read.
  REQUEST_TIMEOUT_MS: 10 * 1000,
};

export const constants_saveSpot = {
  // The "Save spot" button shows Saved or Not saved for this long, then its plain label again.
  RESULT_MS: 3 * 1000,
};
