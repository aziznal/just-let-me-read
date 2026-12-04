import { type DragEvent, type MouseEvent, type PointerEvent, useRef, useState } from "react";

import { JlmrIconCheck } from "#/lib/design-tokens/icons/JlmrIconCheck.tsx";
import { JlmrIconHourglass } from "#/lib/design-tokens/icons/JlmrIconHourglass.tsx";

import { constants_bookDrag } from "../constants.ts";
import { bookDrag_source } from "../book-drag.ts";
import { useShelfDrop } from "../hooks/use-shelf-drop.ts";
import {
  type LibraryBook,
  libraryBook_matches,
  libraryBook_pagesLeft,
  libraryBook_percent,
  libraryBook_progress,
  libraryBook_state,
} from "@jlmr/shared/modules/library/library-book";
import { type LibraryShelf, libraryShelf_dropTarget } from "@jlmr/shared/modules/library/library-shelves";
import { BookProgressStates } from "@jlmr/shared/modules/library/types/book-progress-state";
import { LibraryShelfKinds } from "@jlmr/shared/modules/library/types/library-shelf-kind";
import { BookCover } from "./BookCover.tsx";
import { BookLink } from "./BookLink.tsx";
import type { LibraryActions } from "../library-actions.ts";
import { BookContextMenu, BookMenu } from "./BookMenu.tsx";
import { BookProgressBar } from "./BookStatus.tsx";
import { LibraryShelfTitle } from "./LibraryShelfTitle.tsx";

/** The library as covers: "Recently read" as a large row, every other shelf as a grid. */
export function CoversView({ shelves, query, actions }: { shelves: LibraryShelf[]; query: string; actions: LibraryActions }) {
  return (
    <div className="flex flex-col gap-12">
      {shelves.map((shelf) => {
        const books = shelf.books.filter((book) => libraryBook_matches(book, query));
        // A search hides the shelves it empties. Without one, an empty shelf of the reader's still shows.
        if (books.length === 0 && query.trim() !== "") return null;
        return <CoverShelf key={shelf.key} shelf={{ ...shelf, books }} actions={actions} />;
      })}
    </div>
  );
}

function CoverShelf({ shelf, actions }: { shelf: LibraryShelf; actions: LibraryActions }) {
  const drop = useShelfDrop(libraryShelf_dropTarget(shelf), actions.onMove);
  return (
    <section {...drop.props} className={`rounded-md ${drop.over ? constants_bookDrag.OVER : ""}`}>
      <LibraryShelfTitle shelf={shelf} onEditShelves={actions.onEditShelves} />
      {shelf.kind === LibraryShelfKinds.Recent ? (
        <RecentRow books={shelf.books} actions={actions} />
      ) : (
        <CoverGrid books={shelf.books} actions={actions} />
      )}
    </section>
  );
}

function RecentRow({ books, actions }: { books: LibraryBook[]; actions: LibraryActions }) {
  const drag = useDragScroll();
  return (
    <ul {...drag.props} className={`-mx-4 flex gap-6 overflow-x-auto px-4 pt-1 pb-4 sm:-mx-6 sm:px-6 ${drag.className}`}>
      {books.map((book) => (
        <li key={book.contentHash} className="group flex w-44 shrink-0 flex-col gap-2.5 sm:w-52">
          <BookContextMenu book={book} actions={actions}>
            <div data-book-flip={book.contentHash}>
              <BookLink book={book} className="block transition-transform duration-normal group-hover:-translate-y-1">
                <BookCover book={book} />
              </BookLink>
            </div>
          </BookContextMenu>
          <BookProgressBar value={libraryBook_progress(book) ?? 0} />
          <div className="flex items-start gap-1">
            <div className="min-w-0 flex-1">
              <p className="truncate text-small font-semibold">{book.title}</p>
              <p className="text-small text-muted">{libraryBook_percent(book)}</p>
              <p className="flex items-center gap-1 text-small text-muted">
                <JlmrIconHourglass size="small" /> {libraryBook_pagesLeft(book)} pages left
              </p>
            </div>
            <BookMenu book={book} actions={actions} className="-mt-1 -mr-2" />
          </div>
        </li>
      ))}
    </ul>
  );
}

function CoverGrid({ books, actions }: { books: LibraryBook[]; actions: LibraryActions }) {
  if (books.length === 0) {
    return <p className="text-small text-muted">This shelf is empty. Drag a book here, or use “Move to shelf”.</p>;
  }
  return (
    <ul className="grid grid-cols-[repeat(auto-fill,minmax(112px,1fr))] gap-x-5 gap-y-6">
      {books.map((book) => (
        // The browser skips layout and paint for covers far off screen, so a large library stays fast.
        <li key={book.contentHash} className="group flex flex-col gap-2 [contain-intrinsic-size:auto_240px] [content-visibility:auto]">
          <BookContextMenu book={book} actions={actions}>
            <div {...bookDrag_source(book)} data-book-flip={book.contentHash} className="relative">
              <BookLink book={book} className="block transition-transform duration-normal group-hover:-translate-y-1">
                <BookCover book={book} />
              </BookLink>
              {libraryBook_state(book) === BookProgressStates.Finished && (
                <span className="absolute right-1.5 bottom-1.5 grid size-5 place-items-center rounded-full bg-accent text-accent-fg">
                  <JlmrIconCheck size="small" />
                </span>
              )}
            </div>
          </BookContextMenu>
          <div className="flex items-start">
            <p className="line-clamp-2 min-w-0 flex-1 text-small leading-snug">{book.title}</p>
            <BookMenu
              book={book}
              actions={actions}
              className="-mt-1.5 -mr-2 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 data-popup-open:opacity-100"
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

/**
 * Lets a mouse drag a horizontal row, as well as scroll it. A drag past a few px swallows the
 * click that ends it, so dragging across a book does not open the book.
 */
function useDragScroll() {
  const drag = useRef<{ x: number; left: number; moved: boolean } | null>(null);
  const [dragging, setDragging] = useState(false);
  return {
    props: {
      onPointerDown(event: PointerEvent<HTMLElement>) {
        if (event.pointerType !== "mouse" || event.button !== 0) return;
        drag.current = { x: event.clientX, left: event.currentTarget.scrollLeft, moved: false };
      },
      onPointerMove(event: PointerEvent<HTMLElement>) {
        const state = drag.current;
        if (state === null) return;
        const dx = event.clientX - state.x;
        if (!state.moved && Math.abs(dx) > 5) {
          state.moved = true;
          setDragging(true);
          event.currentTarget.setPointerCapture(event.pointerId);
        }
        if (state.moved) event.currentTarget.scrollLeft = state.left - dx;
      },
      onPointerUp() {
        setDragging(false);
        // The click fires after pointerup, so the drag clears on the next frame.
        requestAnimationFrame(() => (drag.current = null));
      },
      onClickCapture(event: MouseEvent) {
        if (!drag.current?.moved) return;
        event.preventDefault();
        event.stopPropagation();
      },
      onDragStart(event: DragEvent) {
        event.preventDefault();
      },
    },
    className: dragging ? "cursor-grabbing select-none" : "cursor-grab",
  };
}
