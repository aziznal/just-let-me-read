import { jlmrDate_timeAgo } from "@jlmr/shared/date-and-time/time-ago";
import type { Schema_Shelf } from "@jlmr/shared/modules/library/schemas/shelf";
import { type ReactNode, useState } from "react";

import { JlmrIconBookmark } from "#/lib/design-tokens/icons/JlmrIconBookmark.tsx";
import { JlmrIconBookOpen } from "#/lib/design-tokens/icons/JlmrIconBookOpen.tsx";
import { JlmrIconHourglass } from "#/lib/design-tokens/icons/JlmrIconHourglass.tsx";
import { JlmrIconLibrary } from "#/lib/design-tokens/icons/JlmrIconLibrary.tsx";
import { JlmrIconPages } from "#/lib/design-tokens/icons/JlmrIconPages.tsx";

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
import { BookCover } from "./BookCover.tsx";
import { BookLink } from "./BookLink.tsx";
import type { LibraryActions } from "../library-actions.ts";
import { BookContextMenu, BookMenu } from "./BookMenu.tsx";
import { BookProgressBar, BookStatus } from "./BookStatus.tsx";
import { LibraryShelfIcon } from "./LibraryShelfTitle.tsx";
import { constants_button } from "#/lib/ui/constants.ts";

const ALL = "all";

/** Shelves on the left, the chosen shelf's books in the middle, the chosen book's details on the right. */
export function PanesView({ shelves, query, actions }: { shelves: LibraryShelf[]; query: string; actions: LibraryActions }) {
  const [shelfKey, setShelfKey] = useState<string>(ALL);
  const [selectedHash, setSelectedHash] = useState<string | null>(null);
  const shelf = shelves.find((candidate) => candidate.key === shelfKey);
  const books = (shelf?.books ?? shelves.flatMap((each) => each.books)).filter((book) => libraryBook_matches(book, query));
  const selected = books.find((book) => book.contentHash === selectedHash) ?? books[0] ?? null;
  const total = shelves.reduce((sum, each) => sum + each.books.length, 0);

  return (
    <div className="grid min-h-[calc(100vh-10rem)] grid-cols-1 overflow-hidden rounded-md border border-border md:grid-cols-[220px_minmax(0,380px)_1fr]">
      <nav className="hidden flex-col gap-1 border-r border-border bg-surface p-3 md:flex">
        <PlaceButton target={undefined} onMove={actions.onMove} active={shelf === undefined} icon={<JlmrIconLibrary size="small" />} label="All books" count={total} onClick={() => setShelfKey(ALL)} />
        {shelves.map((each) => (
          <PlaceButton
            key={each.key}
            target={libraryShelf_dropTarget(each)}
            onMove={actions.onMove}
            active={each.key === shelf?.key}
            icon={<LibraryShelfIcon kind={each.kind} />}
            label={each.name}
            count={each.books.length}
            onClick={() => setShelfKey(each.key)}
          />
        ))}
      </nav>

      <section className="flex min-h-0 flex-col border-r border-border">
        <header className="flex h-12 items-center gap-2 border-b border-border px-4 font-semibold">
          {shelf?.name ?? "All books"}
          <span className="font-normal text-muted">{books.length}</span>
        </header>
        <ul className="max-h-[calc(100vh-13rem)] min-h-0 flex-1 overflow-y-auto">
          {books.length === 0 && <li className="p-4 text-small text-muted">No books here.</li>}
          {books.map((book) => (
            <li key={book.contentHash} className="[contain-intrinsic-size:auto_96px] [content-visibility:auto]">
              <BookContextMenu book={book} actions={actions}>
                <button
                  {...bookDrag_source(book)}
                  type="button"
                  onClick={() => setSelectedHash(book.contentHash)}
                  className={`flex w-full items-center gap-3 border-b border-border/60 px-4 py-3 text-left ${selected?.contentHash === book.contentHash ? "bg-accent-soft" : "hover:bg-foreground/3"}`}
                >
                  <BookCover book={book} className="w-14" />
                  <span className="flex min-w-0 flex-1 flex-col gap-1.5">
                    <span className="line-clamp-2 text-small font-semibold">{book.title}</span>
                    <BookStatus book={book} />
                    {libraryBook_state(book) === BookProgressStates.Reading && (
                      <BookProgressBar value={libraryBook_progress(book) ?? 0} className="w-36" />
                    )}
                  </span>
                </button>
              </BookContextMenu>
            </li>
          ))}
        </ul>
      </section>

      <section className="hidden min-h-0 overflow-y-auto md:block">
        {selected !== null && <BookDetail book={selected} actions={actions} />}
      </section>
    </div>
  );
}

function PlaceButton({
  target,
  onMove,
  active,
  icon,
  label,
  count,
  onClick,
}: {
  target: Schema_Shelf["id"] | null | undefined;
  onMove: LibraryActions["onMove"];
  active: boolean;
  icon: ReactNode;
  label: string;
  count: number;
  onClick: () => void;
}) {
  const drop = useShelfDrop(target, onMove);
  return (
    <button
      {...drop.props}
      type="button"
      onClick={onClick}
      className={`flex items-center gap-2.5 rounded-md px-3 py-2 text-left text-small ${active ? "bg-accent-soft font-semibold" : "hover:bg-foreground/5"} ${drop.over ? constants_bookDrag.OVER : ""}`}
    >
      <span className={active ? "text-accent" : "text-muted"}>{icon}</span>
      <span className="flex-1 truncate">{label}</span>
      <span className="text-muted">{count}</span>
    </button>
  );
}

function BookDetail({ book, actions }: { book: LibraryBook; actions: LibraryActions }) {
  const state = libraryBook_state(book);
  const stats: [ReactNode, string, string][] = [
    [<JlmrIconPages key="pages" size="small" />, "Pages", String(book.pageCount)],
    [<JlmrIconHourglass key="left" size="small" />, "Pages left", String(libraryBook_pagesLeft(book))],
    [<JlmrIconBookOpen key="at" size="small" />, "Furthest page", book.furthestPage === null ? "—" : String(book.furthestPage + 1)],
    [<JlmrIconBookmark key="last" size="small" />, "Last read", book.lastReadAt === null ? "Never" : jlmrDate_timeAgo(book.lastReadAt)],
  ];
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-6 px-8 py-10 text-center">
      <BookCover book={book} className="w-44" />
      <div className="flex flex-col items-center gap-1">
        <h2 className="font-serif text-heading1">{book.title}</h2>
        {book.title !== book.fileTitle && <p className="text-small text-muted">File: {book.fileTitle}</p>}
      </div>
      <div className="w-full">
        <BookProgressBar value={libraryBook_progress(book) ?? 0} />
        <p className="mt-2 text-small text-muted">{libraryBook_percent(book)} read</p>
      </div>
      <dl className="grid w-full grid-cols-2 gap-3 text-left text-small">
        {stats.map(([icon, term, value]) => (
          <div key={term} className="flex flex-col gap-1 rounded-md bg-surface p-3">
            <dt className="flex items-center gap-1.5 text-muted">
              {icon} {term}
            </dt>
            <dd className="text-heading4">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="flex w-full gap-2">
        <BookLink
          book={book}
          className={`flex-1 ${constants_button.SHAPE} ${constants_button.MD} ${constants_button.ACCENT}`}
        >
          <JlmrIconBookOpen size="small" />
          {!book.uploaded ? "Not uploaded yet" : state === BookProgressStates.Unread ? "Start reading" : state === BookProgressStates.Finished ? "Read again" : "Continue"}
        </BookLink>
        <BookMenu book={book} actions={actions} className="size-control-md border border-border" />
      </div>
    </div>
  );
}
