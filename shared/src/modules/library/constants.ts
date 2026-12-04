import { schema_libraryLook } from "./schemas/library-look";

export const constants_bookFile = {
  // A larger PDF is rejected before any bytes move (card 03 LS30).
  MAX_BYTES: 200 * 1024 * 1024,
};

export const constants_coverHue = {
  // The hues a reader can pick for a cover: twelve steps around the color wheel.
  CHOICES: [0, 25, 45, 75, 110, 150, 185, 215, 245, 275, 305, 335],
};

export const constants_libraryShelf = {
  // In px: the gap between two spines on a board.
  SPINE_GAP: 2,
  // In px: the height of a board at book scale 1.
  BOARD_HEIGHT: 230,
  // The look screen previews this many shelves, each cut to this many books.
  PREVIEW_SHELVES: 3,
  PREVIEW_BOOKS: 14,
};

export const constants_libraryLook = {
  // Every field of the look at its default.
  DEFAULT: schema_libraryLook.parse({}),
};
