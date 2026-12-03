import type { Schema_Shelf } from "@jlmr/shared/modules/library/schemas/shelf";

import type { LibraryBook } from "@jlmr/shared/modules/library/library-book";

/** What the library views can ask the page to do. The page owns the dialogs and the requests. */
export type LibraryActions = {
  /** The reader's shelves, in order, for "Move to shelf". */
  shelves: Pick<Schema_Shelf, "id" | "name">[];
  onEdit: (book: LibraryBook) => void;
  onDelete: (book: LibraryBook) => void;
  /** Null moves the book off every shelf, to "Unsorted". */
  onMove: (contentHash: LibraryBook["contentHash"], shelfId: Schema_Shelf["id"] | null) => void;
  /** Opens "New shelf", which moves the book onto the shelf it creates. */
  onNewShelfFor: (book: LibraryBook) => void;
  onEditShelves: () => void;
};
