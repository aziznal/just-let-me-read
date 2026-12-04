import { oklch_toHex } from "../../color/oklch";
import type { Schema_JlmrDate_IsoInstant } from "../../date-and-time/iso-instant";
import { exhaustiveGuard } from "../../result";
import type { Schema_Book } from "./schemas/book";
import type { Schema_LibraryLook } from "./schemas/library-look";
import type { Schema_Shelf } from "./schemas/shelf";
import { type BookOrder, BookOrders } from "./types/book-order";
import { type BookProgressState, BookProgressStates } from "./types/book-progress-state";
import { type CoverPalette, CoverPalettes } from "./types/cover-palette";
import { SpineWidths } from "./types/spine-width";

export type ListedBook = {
  contentHash: Schema_Book["contentHash"];
  title: string;
  customTitle: string | null;
  coverHue: number | null;
  pageCount: number;
  furthestPage: number | null;
  lastReadAt: Schema_JlmrDate_IsoInstant | null;
  shelfId: Schema_Shelf["id"] | null;
  /** When the reader last moved the book by hand. Null when never moved. */
  shelvedAt: Schema_JlmrDate_IsoInstant | null;
  uploadedAt: Schema_JlmrDate_IsoInstant | null;
};

/** A book as the library shows it: the reader's own title and hue applied, and nothing unset left to check. */
export type LibraryBook = {
  contentHash: Schema_Book["contentHash"];
  /** The reader's own title when set, else the file's title. */
  title: string;
  fileTitle: string;
  /** The reader's own hue when set, else a hue taken from the file's title, so a rename keeps the color. */
  hue: number;
  /** Picks dark or light covers in the varied palette, so neighbouring books differ. */
  seed: number;
  pageCount: number;
  furthestPage: number | null;
  lastReadAt: ListedBook["lastReadAt"];
  shelfId: ListedBook["shelfId"];
  shelvedAt: ListedBook["shelvedAt"];
  /** False until the PDF reaches the server, so no device can open the book yet. */
  uploaded: boolean;
};

export function libraryBook_from(book: ListedBook): LibraryBook {
  const seed = libraryBook_hash(book.title);
  return {
    contentHash: book.contentHash,
    title: book.customTitle ?? book.title,
    fileTitle: book.title,
    hue: book.coverHue ?? libraryBook_autoHue(seed),
    seed,
    pageCount: book.pageCount,
    furthestPage: book.furthestPage,
    lastReadAt: book.lastReadAt,
    shelfId: book.shelfId,
    shelvedAt: book.shelvedAt,
    uploaded: book.uploadedAt !== null,
  };
}

export function libraryBook_autoHue(seed: LibraryBook["seed"]): number {
  return seed % 360;
}

function libraryBook_hash(text: string): number {
  let hash = 0;
  for (const char of text) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return hash;
}

/** From 0 to 1. Null for a book never opened. */
export function libraryBook_progress(book: LibraryBook): number | null {
  return book.furthestPage === null ? null : Math.min((book.furthestPage + 1) / book.pageCount, 1);
}

export function libraryBook_state(book: LibraryBook): BookProgressState {
  const progress = libraryBook_progress(book);
  if (progress === null) return BookProgressStates.Unread;
  // A last page that is only a colophon or an index still counts as finished.
  return progress >= 0.98 ? BookProgressStates.Finished : BookProgressStates.Reading;
}

export function libraryBook_percent(book: LibraryBook): string {
  return `${Math.round((libraryBook_progress(book) ?? 0) * 100)}%`;
}

export function libraryBook_pagesLeft(book: LibraryBook): number {
  return book.pageCount - (book.furthestPage === null ? 0 : book.furthestPage + 1);
}

export function libraryBook_matches(book: LibraryBook, query: string): boolean {
  return book.title.toLowerCase().includes(query.trim().toLowerCase());
}

// ---------------------------------------------------------------------------------------------
// Order

function libraryBook_sortTitle(title: string): string {
  return title.replace(/^(the|a|an) /i, "");
}

export function libraryBook_byRecent(a: LibraryBook, b: LibraryBook): number {
  return (b.lastReadAt ?? "").localeCompare(a.lastReadAt ?? "");
}

export function libraryBook_order(books: LibraryBook[], order: BookOrder, look: Schema_LibraryLook): LibraryBook[] {
  const sorted = [...books];
  switch (order) {
    case BookOrders.Title:
      return sorted.sort((a, b) => libraryBook_sortTitle(a.title).localeCompare(libraryBook_sortTitle(b.title)));
    case BookOrders.Recent:
      return sorted.sort(libraryBook_byRecent);
    case BookOrders.Color: {
      // Sorting by hue alone put a light and a dark blue side by side, which read as no order.
      const key = (book: LibraryBook): [number, number] => {
        const colors = libraryBook_colors(book, look);
        return [colors.light ? 1 : 0, look.palette === CoverPalettes.Mono ? colors.lightness : book.hue];
      };
      return sorted.sort((a, b) => {
        const [aLight, aHue] = key(a);
        const [bLight, bHue] = key(b);
        return aLight - bLight || aHue - bHue;
      });
    }
    case BookOrders.Size:
      return sorted.sort((a, b) => b.pageCount - a.pageCount);
    default:
      return exhaustiveGuard(order);
  }
}

// ---------------------------------------------------------------------------------------------
// Colors and sizes

/** The cloth, ink and trim colors of one book under the reader's palette, as hex strings. */
export function libraryBook_colors(book: LibraryBook, look: Schema_LibraryLook) {
  const variant = book.seed % 3;
  const light =
    look.palette === CoverPalettes.Pastel ||
    (look.palette === CoverPalettes.Varied && variant === 1) ||
    (look.palette === CoverPalettes.Mono && variant === 2);
  const shades: Record<CoverPalette, [number, number]> = {
    [CoverPalettes.Mono]: [light ? 0.88 : variant === 0 ? 0.26 : 0.38, 0.01],
    [CoverPalettes.Pastel]: [0.86, 0.06],
    [CoverPalettes.Deep]: [0.38, 0.1],
    [CoverPalettes.Varied]: [light ? 0.88 : 0.42, light ? 0.04 : 0.09],
  };
  const [lightness, chroma] = shades[look.palette];
  return {
    light,
    lightness,
    cloth: oklch_toHex(lightness, chroma, book.hue),
    clothDark: oklch_toHex(lightness - 0.1, chroma, book.hue),
    ink: light ? oklch_toHex(0.3, Math.max(chroma, 0.03), book.hue) : oklch_toHex(0.96, 0.02, book.hue),
    trim: light ? oklch_toHex(0.45, 0.09, book.hue) : oklch_toHex(0.82, 0.1, 85),
  };
}

/** A spine's size in px: thickness from the page count, height varied a little per book. */
export function libraryBook_spineSize(book: LibraryBook, look: Schema_LibraryLook) {
  const width = look.spineWidth === SpineWidths.Even ? 34 : Math.min(Math.max(book.pageCount / 8, 22), 58);
  const height = 168 + (book.seed % 6) * 9;
  return { width: Math.round(width * look.bookScale), height: Math.round(height * look.bookScale) };
}

/** The swatch for a hue in the "Edit title and color" picker. */
export function libraryBook_hueSwatch(hue: number): string {
  return oklch_toHex(0.5, 0.11, hue);
}
