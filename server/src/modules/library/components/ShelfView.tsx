import { Tooltip } from "@base-ui/react/tooltip";
import type { Schema_LibraryLook } from "@jlmr/shared/modules/library/schemas/library-look";
import { type ReactNode, useLayoutEffect, useMemo, useRef, useState } from "react";

import { constants_bookDrag, constants_bookSpine } from "../constants.ts";
import { bookDrag_source, useShelfDrop } from "../hooks/use-book-drag.ts";
import { useLibraryLook } from "../hooks/use-library-look.ts";
import { type LibraryBook, libraryBook_matches, libraryBook_spineSize } from "@jlmr/shared/modules/library/library-book";
import { type LibraryShelf, libraryShelf_dropTarget } from "@jlmr/shared/modules/library/library-shelves";
import type { LibraryActions } from "../library-actions.ts";
import { BookContextMenu } from "./BookMenu.tsx";
import { BookLink } from "./BookLink.tsx";
import { BookSpine } from "./BookSpine.tsx";
import { BookStatus } from "./BookStatus.tsx";
import { LibraryShelfTitle } from "./LibraryShelfTitle.tsx";

/** Packs spines into boards as wide as the bookcase, the way books fill a real shelf. */
function shelfView_pack(books: LibraryBook[], width: number, look: Schema_LibraryLook): LibraryBook[][] {
  const boards: LibraryBook[][] = [];
  let board: LibraryBook[] = [];
  let used = 0;
  for (const book of books) {
    const spine = libraryBook_spineSize(book, look).width + constants_bookSpine.GAP;
    if (board.length > 0 && used + spine > width - constants_bookSpine.BOARD_PADDING) {
      boards.push(board);
      board = [];
      used = 0;
    }
    board.push(book);
    used += spine;
  }
  if (board.length > 0) boards.push(board);
  return boards;
}

/** The library as a bookcase: every shelf has a label above its boards, and books stand spine out. */
export function ShelfView({ shelves, query, actions }: { shelves: LibraryShelf[]; query: string; actions: LibraryActions }) {
  const look = useLibraryLook();
  const caseRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);

  useLayoutEffect(() => {
    const element = caseRef.current;
    if (element === null) return;
    const observer = new ResizeObserver(([entry]) => entry !== undefined && setWidth(entry.contentRect.width));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  // Packing depends on the width and the books only, so typing a search never repacks.
  const packed = useMemo(
    () => shelves.map((shelf) => ({ shelf, boards: shelfView_pack(shelf.books, width, look) })),
    [shelves, width, look],
  );

  return (
    <Tooltip.Provider delay={250}>
      <div ref={caseRef} className="flex flex-col gap-8">
        {width > 0 &&
          packed.map(({ shelf, boards }) => (
            <ShelfCase key={shelf.key} shelf={shelf} boards={boards} query={query} actions={actions} />
          ))}
      </div>
    </Tooltip.Provider>
  );
}

function ShelfCase({
  shelf,
  boards,
  query,
  actions,
}: {
  shelf: LibraryShelf;
  boards: LibraryBook[][];
  query: string;
  actions: LibraryActions;
}) {
  const look = useLibraryLook();
  const drop = useShelfDrop(libraryShelf_dropTarget(shelf), actions.onMove);
  const searching = query.trim() !== "";
  return (
    <section>
      <LibraryShelfTitle shelf={shelf} onEditShelves={actions.onEditShelves} />
      <div
        {...drop.props}
        className={`rounded-md border-x-[14px] border-t-[14px] border-wood-dark bg-shelf-back shadow-[inset_0_8px_24px_rgba(0,0,0,0.25)] ${drop.over ? constants_bookDrag.OVER : ""}`}
      >
        {(boards.length === 0 ? [[]] : boards).map((board, index) => (
          <Board key={index} height={230 * look.bookScale}>
            {board.length === 0 && (
              <p className="self-center text-small text-muted">This shelf is empty. Drag a book here, or use “Move to shelf”.</p>
            )}
            {board.map((book) => (
              <ShelvedBook key={book.contentHash} book={book} actions={actions} dim={searching && !libraryBook_matches(book, query)} />
            ))}
          </Board>
        ))}
      </div>
    </section>
  );
}

function Board({ height, children }: { height: number; children: ReactNode }) {
  return (
    // The browser skips layout and paint for boards far off screen, so a large library stays fast.
    <div style={{ contentVisibility: "auto", containIntrinsicSize: `auto ${height + 16}px` }}>
      <div className="flex items-end gap-[2px] px-3 pt-6" style={{ minHeight: height }}>
        {children}
      </div>
      {/* The board: a lit front edge and a shadow cast on the board below. */}
      <div className="relative h-4 bg-wood shadow-[0_6px_10px_-2px_rgba(0,0,0,0.4)]">
        <span className="absolute inset-x-0 top-0 h-px bg-wood-light" />
      </div>
    </div>
  );
}

function ShelvedBook({ book, actions, dim }: { book: LibraryBook; actions: LibraryActions; dim: boolean }) {
  return (
    <BookContextMenu book={book} actions={actions}>
      <div
        {...bookDrag_source(book)}
        data-book-flip={book.contentHash}
        className={`transition-[translate,opacity] duration-normal hover:-translate-y-2.5 ${dim ? "opacity-15" : ""}`}
      >
        <Tooltip.Root>
          <Tooltip.Trigger render={<div />}>
            <BookLink book={book} className="block">
              <BookSpine book={book} />
            </BookLink>
          </Tooltip.Trigger>
          <Tooltip.Portal>
            <Tooltip.Positioner sideOffset={10} className="z-note">
              <Tooltip.Popup className="flex max-w-64 origin-(--transform-origin) flex-col gap-1 rounded-md bg-overlay px-3 py-2 text-overlay-fg shadow-lg transition-[opacity,scale] duration-fast data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0">
                <span className="text-small font-semibold">{book.title}</span>
                <BookStatus book={book} className="text-overlay-fg/75!" />
              </Tooltip.Popup>
            </Tooltip.Positioner>
          </Tooltip.Portal>
        </Tooltip.Root>
      </div>
    </BookContextMenu>
  );
}
