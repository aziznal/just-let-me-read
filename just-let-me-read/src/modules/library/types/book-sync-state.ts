export const BookSyncStates = {
  Synced: "synced",
  DeviceOnly: "device-only",
  TooLarge: "too-large",
} as const;

export type BookSyncState = (typeof BookSyncStates)[keyof typeof BookSyncStates];

export function getBookSyncStates(): readonly [BookSyncState] {
  return Object.values(BookSyncStates) as [BookSyncState];
}

export function isBookSyncState(value: string): value is BookSyncState {
  return getBookSyncStates().includes(value as BookSyncState);
}
