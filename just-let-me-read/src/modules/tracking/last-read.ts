import type { Schema_JlmrDate_IsoInstant } from "@jlmr/shared/date-and-time/iso-instant";
import type { Schema_Device } from "@jlmr/shared/modules/device/schemas/device";
import type { Schema_ReadingLocation } from "@jlmr/shared/modules/reader/schemas/reading-location";

import type { Schema_LibraryBook } from "../library/schemas/library-book";

type ServerLastRead = {
  book: { contentHash: Schema_LibraryBook["contentHash"] };
  deviceId: Schema_Device["id"];
  deviceName: string;
  endLocation: Schema_ReadingLocation;
  endedAt: Schema_JlmrDate_IsoInstant;
};

/**
 * The book for the library's "Continue reading" row (LS6): the newer of this device's last read
 * and the server's. The server's last read counts only when its book is in this device's library,
 * because the row must open the book. `deviceName` is null when the spot is this device's.
 */
export function lastRead_pick(args: {
  local: { bookId: Schema_LibraryBook["id"]; location: Schema_ReadingLocation; updatedAt: Schema_JlmrDate_IsoInstant } | null;
  server: ServerLastRead | null;
  books: Schema_LibraryBook[];
  deviceId: Schema_Device["id"] | null;
}) {
  const localBook = args.books.find((book) => book.id === args.local?.bookId);
  const localPick =
    args.local === null || localBook === undefined
      ? null
      : { book: localBook, page: args.local.location.page, deviceName: null };

  const server = args.server;
  if (server === null || server.deviceId === args.deviceId) return localPick;
  const serverBook = args.books.find((candidate) => candidate.contentHash === server.book.contentHash);
  if (serverBook === undefined) return localPick;
  // Iso instants sort as strings.
  if (args.local !== null && args.local.updatedAt >= server.endedAt) return localPick;

  return { book: serverBook, page: server.endLocation.page, deviceName: server.deviceName };
}
