import { CoverFonts, type CoverFont } from "@jlmr/shared/modules/library/types/cover-font";

export const constants_libraryNotice = {
  // How long a library notice stays up.
  VISIBLE_MS: 6 * 1000,
};

export const constants_bookFont = {
  FAMILIES: {
    [CoverFonts.Serif]: "ui-serif, Georgia, 'Iowan Old Style', serif",
    [CoverFonts.Sans]: "ui-sans-serif, system-ui, sans-serif",
    [CoverFonts.Mono]: "ui-monospace, 'SF Mono', Menlo, monospace",
  } satisfies Record<CoverFont, string>,
};

export const constants_bookSpine = {
  // A spine title wraps onto at most this many lines, then ends with "…".
  MAX_LINES: 3,
  // In px. A title that would need a smaller font keeps fewer lines.
  MIN_FONT: 8,
  MAX_FONT: 15,
  LINE_HEIGHT: 1.15,
  // The rough width of one character as a share of the font size, to estimate a title's length.
  CHAR_WIDTH: 0.55,
  // The share of the spine's height the title may fill, leaving room for the bands.
  TITLE_SHARE: 0.72,
  // In px: the gap between two spines, and the inner padding of a board.
  GAP: 2,
  BOARD_PADDING: 24,
};

export const constants_bookFlip = {
  // How long a book takes to move between the shelf and the covers.
  DURATION_MS: 420,
  EASING: "cubic-bezier(0.2, 0.8, 0.2, 1)",
};

// The library's dialogs share one frame.

export const constants_bookDrag = {
  /** The drag data type for a book. Only the library's shelves read it. */
  TYPE: "application/x-jlmr-book",
  /** Classes for a shelf while a book is dragged over it. */
  OVER: "outline-2 outline-offset-4 outline-accent outline-dashed",
};
