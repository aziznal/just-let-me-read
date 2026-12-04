import { schema_book } from "@jlmr/shared/modules/library/schemas/book";
import type { Schema_Shelf } from "@jlmr/shared/modules/library/schemas/shelf";
import { type DragEvent, useState } from "react";

import { constants_bookDrag } from "../constants.ts";
import type { LibraryActions } from "../library-actions.ts";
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

/**
 * Makes an element a drop zone for books. `target` is the shelf a dropped book moves to: a shelf
 * id, null for "Unsorted", or undefined for a place that takes no drops, such as "Recently read".
 */
export function useShelfDrop(target: Schema_Shelf["id"] | null | undefined, onMove: LibraryActions["onMove"]) {
  const [over, setOver] = useState(false);
  if (target === undefined) return { over: false, props: {} };
  const carriesBook = (event: DragEvent) => event.dataTransfer.types.includes(constants_bookDrag.TYPE);
  return {
    over,
    props: {
      onDragOver(event: DragEvent<HTMLElement>) {
        if (!carriesBook(event)) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = "move";
        setOver(true);
      },
      onDragLeave(event: DragEvent<HTMLElement>) {
        // Leaving for a child element fires dragleave too. Only leaving the zone counts.
        if (!(event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget))) setOver(false);
      },
      onDrop(event: DragEvent<HTMLElement>) {
        if (!carriesBook(event)) return;
        event.preventDefault();
        event.stopPropagation();
        setOver(false);
        const hash = schema_book.shape.contentHash.safeParse(event.dataTransfer.getData(constants_bookDrag.TYPE));
        if (hash.success) onMove(hash.data, target);
      },
    },
  };
}
