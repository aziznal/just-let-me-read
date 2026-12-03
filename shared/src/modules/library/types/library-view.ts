import { exhaustiveGuard } from "../../../result";

/**
 * How the library page lays out the shelves.
 * - `shelf`: a bookcase with the books spine out.
 * - `covers`: each shelf as a grid of covers.
 * - `panes`: shelves, books and the chosen book's details side by side.
 */
export const LibraryViews = {
  Shelf: "shelf",
  Covers: "covers",
  Panes: "panes",
} as const;

export type LibraryView = (typeof LibraryViews)[keyof typeof LibraryViews];

export function getLibraryViews(): readonly [LibraryView] {
  return Object.values(LibraryViews) as [LibraryView];
}

export function isLibraryView(value: string): value is LibraryView {
  return getLibraryViews().includes(value as LibraryView);
}

export function libraryView_label(view: LibraryView): string {
  switch (view) {
    case LibraryViews.Shelf:
      return "Shelf";
    case LibraryViews.Covers:
      return "Covers";
    case LibraryViews.Panes:
      return "Details";
    default:
      return exhaustiveGuard(view);
  }
}
