/**
 * Which kind of shelf the library shows.
 * - `recent`: "Recently read", filled by the app.
 * - `new`: "New books", the books never opened on any device, filled by the app.
 * - `own`: a shelf the reader named.
 * - `unsorted`: the books on none of the above.
 */
export const LibraryShelfKinds = {
  Recent: "recent",
  New: "new",
  Own: "own",
  Unsorted: "unsorted",
} as const;

export type LibraryShelfKind = (typeof LibraryShelfKinds)[keyof typeof LibraryShelfKinds];

export function getLibraryShelfKinds(): readonly [LibraryShelfKind] {
  return Object.values(LibraryShelfKinds) as [LibraryShelfKind];
}

export function isLibraryShelfKind(value: string): value is LibraryShelfKind {
  return getLibraryShelfKinds().includes(value as LibraryShelfKind);
}
