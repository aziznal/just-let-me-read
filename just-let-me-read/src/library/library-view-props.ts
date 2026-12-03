import type { LibraryBook } from "@jlmr/shared/modules/library/library-book";
import type { LibraryShelf } from "@jlmr/shared/modules/library/library-shelves";
import type { ReactElement } from "react";
import type { RefreshControlProps } from "react-native";

import type { LibraryEntry } from "./library-entry";

/** What every library view receives from the screen. */
export type LibraryViewProps = {
  shelves: LibraryShelf[];
  entries: Map<LibraryBook["contentHash"], LibraryEntry>;
  /** One line under a book, such as "42% · 120 pages left" or "Downloading 12%". */
  statusOf: (entry: LibraryEntry) => string;
  /** A tap: opens the book, or downloads it when it is on the server only. */
  onOpen: (entry: LibraryEntry) => void;
  /** A long press or the "⋯" button: opens the book's actions. */
  onActions: (entry: LibraryEntry) => void;
  onEditShelves: () => void;
  refreshControl?: ReactElement<RefreshControlProps>;
  /** Room at the end of the list for the add button. */
  bottomPadding: number;
};
