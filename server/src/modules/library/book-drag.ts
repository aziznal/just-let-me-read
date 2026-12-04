import type { DragEvent } from "react";

import { constants_bookDrag } from "./constants.ts";
import type { LibraryBook } from "@jlmr/shared/modules/library/library-book";

/**
 * Makes a book draggable with the browser's own drag and drop. The drag carries the book's hash
 * under its own type, so a drop zone for files ignores it. Touch screens have no drag and drop in
 * the browser, so they move books with "Move to shelf".
 * Docs: https://developer.mozilla.org/en-US/docs/Web/API/HTML_Drag_and_Drop_API
 */
export function bookDrag_source(book: LibraryBook) {
  return {
    draggable: true,
    onDragStart(event: DragEvent<HTMLElement>) {
      event.dataTransfer.setData(constants_bookDrag.TYPE, book.contentHash);
      event.dataTransfer.effectAllowed = "move";
    },
  };
}
