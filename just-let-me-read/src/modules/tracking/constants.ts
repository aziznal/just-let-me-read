export const constants_sessionTracker = {
  // A gap longer than this between two settles ends the session (LS10 on card 03).
  IDLE_LIMIT_MS: 5 * 60 * 1000,
};

export const constants_serverTrackingSender = {
  // While reading, a settle sends the unsent sessions at most this often.
  SEND_INTERVAL_MS: 30 * 1000,
};

export const constants_bookSpots = {
  // Opening a book waits this long at most for the other devices' spots (card 03 notes).
  REQUEST_TIMEOUT_MS: 10 * 1000,
};

export const constants_jumpGuard = {
  // A settle further than this many pages from the reader's spot is a big jump (LS5).
  JUMP_PAGES: 10,
  // A big jump becomes the reader's spot after this long, unless the reader goes back.
  CONFIRM_MS: 60 * 1000,
};

export const constants_lastRead = {
  // The library shows this device's last read at once, and swaps in the server's answer when it comes.
  REQUEST_TIMEOUT_MS: 10 * 1000,
};
