/**
 * Where the reader is with a book.
 * - `reading`: opened and not finished.
 * - `unread`: never opened.
 * - `finished`: read to the last pages.
 */
export const BookProgressStates = {
  Reading: "reading",
  Unread: "unread",
  Finished: "finished",
} as const;

export type BookProgressState = (typeof BookProgressStates)[keyof typeof BookProgressStates];

export function getBookProgressStates(): readonly [BookProgressState] {
  return Object.values(BookProgressStates) as [BookProgressState];
}

export function isBookProgressState(value: string): value is BookProgressState {
  return getBookProgressStates().includes(value as BookProgressState);
}
