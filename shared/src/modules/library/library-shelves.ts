import { exhaustiveGuard } from "../../result";
import { constants_libraryShelf } from "./constants";
import { type LibraryBook, libraryBook_byRecent, libraryBook_order, libraryBook_spineSize } from "./library-book";
import type { Schema_LibraryLook } from "./schemas/library-look";
import type { Schema_Shelf } from "./schemas/shelf";
import { type BookOrder, BookOrders } from "./types/book-order";
import { type LibraryShelfKind, LibraryShelfKinds } from "./types/library-shelf-kind";

/** One shelf as the library shows it. */
export type LibraryShelf = {
  key: string;
  kind: LibraryShelfKind;
  /** The reader's shelf behind an `own` shelf. Null for the shelves the app fills. */
  shelfId: Schema_Shelf["id"] | null;
  name: string;
  books: LibraryBook[];
};

/**
 * Puts every book on exactly one shelf (card 11 LMD9, LMD10). A recently read book leaves its own
 * shelf while it is recent. A book the reader moved by hand after last reading it stays on the
 * shelf the reader chose (LMD19). "Recently read" and "New books" hide when empty. The reader's shelves
 * show even when empty, so a new shelf is visible before it holds a book.
 */
export function libraryShelves_group(args: {
  books: LibraryBook[];
  shelves: Pick<Schema_Shelf, "id" | "name">[];
  order: BookOrder;
  look: Schema_LibraryLook;
}): LibraryShelf[] {
  const recent = args.books
    .filter((book) => book.lastReadAt !== null && (book.shelvedAt === null || book.lastReadAt > book.shelvedAt))
    .sort(libraryBook_byRecent)
    .slice(0, args.look.recentCount);
  const placed = new Set(recent);
  const unread = args.books.filter(
    (book) => book.lastReadAt === null && book.furthestPage === null && book.shelvedAt === null,
  );
  for (const book of unread) placed.add(book);

  const own = args.shelves.map((shelf) => ({ shelf, books: [] as LibraryBook[] }));
  const byId = new Map(own.map((entry) => [entry.shelf.id, entry.books]));
  const unsorted: LibraryBook[] = [];
  for (const book of args.books) {
    if (placed.has(book)) continue;
    // A shelf id with no shelf belongs to a shelf another device deleted a moment ago.
    (book.shelfId === null ? unsorted : (byId.get(book.shelfId) ?? unsorted)).push(book);
  }

  const order = (books: LibraryBook[]) => libraryBook_order(books, args.order, args.look);
  return [
    { key: "recent", kind: LibraryShelfKinds.Recent, shelfId: null, name: "Recently read", books: libraryBook_order(recent, BookOrders.Recent, args.look) },
    { key: "new", kind: LibraryShelfKinds.New, shelfId: null, name: "New books", books: order(unread) },
    ...own.map(({ shelf, books }) => ({ key: shelf.id, kind: LibraryShelfKinds.Own, shelfId: shelf.id, name: shelf.name, books: order(books) })),
    { key: "unsorted", kind: LibraryShelfKinds.Unsorted, shelfId: null, name: own.length === 0 ? "Your books" : "Unsorted", books: order(unsorted) },
  ].filter((shelf) => shelf.kind === LibraryShelfKinds.Own || shelf.books.length > 0);
}

/**
 * The shelf a book dropped on `shelf` moves to: a shelf id, null for "Unsorted", or undefined when the
 * shelf takes no drops. The app fills "Recently read" and "New books", so neither takes drops.
 */
export function libraryShelf_dropTarget(shelf: LibraryShelf): Schema_Shelf["id"] | null | undefined {
  switch (shelf.kind) {
    case LibraryShelfKinds.Own:
      return shelf.shelfId;
    case LibraryShelfKinds.Unsorted:
      return null;
    case LibraryShelfKinds.Recent:
    case LibraryShelfKinds.New:
      return undefined;
    default:
      return exhaustiveGuard(shelf.kind);
  }
}

/** Packs spines into boards no wider than `room` px, the way books fill a real shelf. */
export function libraryShelf_packBoards(books: LibraryBook[], room: number, look: Schema_LibraryLook): LibraryBook[][] {
  const boards: LibraryBook[][] = [];
  let board: LibraryBook[] = [];
  let used = 0;
  for (const book of books) {
    const spine = libraryBook_spineSize(book, look).width + constants_libraryShelf.SPINE_GAP;
    if (board.length > 0 && used + spine > room) {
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

/** The first shelves that hold books, each cut to a few books, for the look screen's preview. */
export function libraryShelves_preview(shelves: LibraryShelf[]): LibraryShelf[] {
  return shelves
    .filter((shelf) => shelf.books.length > 0)
    .slice(0, constants_libraryShelf.PREVIEW_SHELVES)
    .map((shelf) => ({ ...shelf, books: shelf.books.slice(0, constants_libraryShelf.PREVIEW_BOOKS) }));
}
