import type { Schema_JlmrDate_IsoInstant } from "../../date-and-time/iso-instant";
import type { Schema_Device } from "../device/schemas/device";
import type { Schema_Book } from "../library/schemas/book";
import type { Schema_ReadingLocation } from "../reader/schemas/reading-location";

type ServerLastRead = {
  book: { contentHash: Schema_Book["contentHash"] };
  deviceId: Schema_Device["id"];
  deviceName: string;
  endLocation: Schema_ReadingLocation;
  endedAt: Schema_JlmrDate_IsoInstant;
};

/**
 * The book for the library's "Continue reading" row (LS6): the newer of this device's last read
 * and the server's. The server's last read counts only when its book is in `books`, because the
 * row must open the book. `deviceName` is null when the spot is this device's.
 */
export function lastRead_pick<Book extends { contentHash: Schema_Book["contentHash"] }>(args: {
  /** This device's last read. Null when there is none, or when its book is not in `books`. */
  local: { book: Book; location: Schema_ReadingLocation; updatedAt: Schema_JlmrDate_IsoInstant } | null;
  server: ServerLastRead | null;
  books: Book[];
  deviceId: Schema_Device["id"] | null;
}) {
  const localPick =
    args.local === null ? null : { book: args.local.book, page: args.local.location.page, deviceName: null };

  const server = args.server;
  if (server === null || server.deviceId === args.deviceId) return localPick;
  const serverBook = args.books.find((candidate) => candidate.contentHash === server.book.contentHash);
  if (serverBook === undefined) return localPick;
  // Iso instants sort as strings.
  if (args.local !== null && args.local.updatedAt >= server.endedAt) return localPick;

  return { book: serverBook, page: server.endLocation.page, deviceName: server.deviceName };
}
