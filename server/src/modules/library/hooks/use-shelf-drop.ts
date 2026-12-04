import { schema_book } from "@jlmr/shared/modules/library/schemas/book";
import type { Schema_Shelf } from "@jlmr/shared/modules/library/schemas/shelf";
import { type DragEvent, useState } from "react";

import { constants_bookDrag } from "../constants.ts";
import type { LibraryActions } from "../library-actions.ts";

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
