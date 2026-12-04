import { type ReaderTheme, ReaderThemes } from "@jlmr/shared/modules/reader/types/reader-theme";

export const constants_readerZoom = {
  // Zoom 1 fits a page to the page column. Below 1, pages shrink and sit centered.
  MIN: 0.25,
  MAX: 8,
  // Zoom change per ctrl+wheel delta unit, as an exponent: zoom × e^(−deltaY × WHEEL_STEP). One
  // mouse wheel notch (about 100 units) zooms by about 22%. A trackpad pinch sends small deltas.
  WHEEL_STEP: 0.002,
  // Zoom change per press of a zoom in or zoom out button.
  BUTTON_STEP: 1.25,
  // Each animation frame closes this fraction of the gap between the shown zoom and the target
  // zoom, so a zoom glides over about ten frames.
  GLIDE_FRACTION: 0.25,
  // The glide stops once the shown zoom is within this factor of the target (0.1%).
  GLIDE_DONE_RATIO: 0.001,
};

export const constants_readerLayout = {
  // The page column's widest size in CSS px. Zoom 1 fits a page to the column, so a book opens at a
  // readable size on a wide screen (card 05 WD3). Fit and Margins fill the whole box instead (W24).
  MAX_COLUMN_WIDTH: 900,
  // Space below each page at zoom 1, in CSS px. Part of each row's height, so row offsets stay exact.
  PAGE_GAP: 8,
  // Pages kept rendered above and below the screen, so a short scroll or a zoom out never shows a
  // blank page.
  OVERSCAN_PAGES: 2,
};

export const constants_readerRender = {
  // Largest page bitmap the reader draws: 16 megapixels.
  MAX_PIXELS: 4096 * 4096,
  // Pages re-render at the new zoom once the zoom has rested this long.
  SETTLE_MS: 200,
};

export const constants_readerWheel = {
  // A scroll gesture ends once no wheel event arrives for this long (axis lock).
  GESTURE_GAP_MS: 200,
  // Some mice scroll by lines. One line counts as this many CSS px.
  LINE_PX: 16,
  // A pixel-mode wheel event with a whole-number delta at least this big counts as one mouse wheel
  // notch. Chrome sends 100 or 120 per notch, and Firefox on macOS sends 48 (3 lines of 16 px). A
  // trackpad sends many smaller events.
  NOTCH_MIN_PX: 40,
  // Each animation frame of a smooth step closes this fraction of the distance left.
  STEP_GLIDE_FRACTION: 0.3,
};

export const constants_readerDrag = {
  // In the Auto pan mode, a drag picks its axis once the pointer has moved this many CSS px.
  AXIS_PICK_PX: 6,
  // A throw's speed comes from the scroll positions of the drag's last 100 ms.
  THROW_SAMPLE_MS: 100,
  // A drag held still this long before the release throws nothing.
  THROW_REST_MS: 50,
  // A release slower than this, in CSS px per ms, throws nothing, so a careful drag stays put.
  THROW_MIN_SPEED: 0.1,
  // A throw travels the release speed times this time (0.8 s in Ariya Hidayat's kinetic scrolling).
  THROW_DISTANCE_MS: 800,
  // The distance a throw has left shrinks by a factor of e every this many ms (the iOS feel).
  THROW_TIME_CONSTANT_MS: 325,
};

export const constants_readerSettle = {
  // The pages count as settled once scrolling and zooming have rested this long.
  MS: 250,
};

export const constants_readerNote = {
  // How long a note that needs no answer stays up, such as the note about another device's spot.
  VISIBLE_MS: 6 * 1000,
};

export const constants_contentBounds = {
  // Pages scanned for the Margins preset, starting at the current page.
  PAGES_TO_SCAN: 4,
  // Breathing room kept on each side of the text, as a fraction of the page width.
  PADDING: 0.02,
  // The scan draws each page this wide in px.
  SCAN_WIDTH_PX: 300,
  // A pixel is ink when any color channel is darker than this (0 = black, 255 = white).
  INK_THRESHOLD: 200,
  // A column needs this many ink pixels to count, so one speck of scan noise is ignored.
  MIN_INK_PIXELS: 2,
};

export const constants_readerSettings = {
  STORAGE_KEY: "jlmr-reader-settings",
  // Followed by the book's content hash.
  BOOK_STORAGE_KEY_PREFIX: "jlmr-book-reader-settings:",
};

export const constants_readerToolbar = {
  // A bar slides out of view the way it came in. Opacity covers the shadow.
  SLIDE: "motion-safe:transition-[translate,opacity] motion-safe:duration-200",
  HIDDEN_UP: "-translate-y-[calc(100%+1.5rem)] opacity-0 pointer-events-none",
  HIDDEN_DOWN: "translate-y-[calc(100%+1.5rem)] opacity-0 pointer-events-none",
  // The theme button moves to the next theme in this order.
  NEXT_THEME: {
    [ReaderThemes.Light]: ReaderThemes.Dark,
    [ReaderThemes.Dark]: ReaderThemes.System,
    [ReaderThemes.System]: ReaderThemes.Light,
  } satisfies Record<ReaderTheme, ReaderTheme>,
};

export const constants_toolbarAutoHide = {
  // The center click counts only in the middle of the screen: this fraction of the width and of the height.
  CENTER_FRACTION: 1 / 3,
  // Hover reveal shows the toolbar while the pointer is within this distance below the toolbar, in CSS px.
  HOVER_REACH_PX: 100,
  // A press that moves further than this, in CSS px, is a drag, so its click does not toggle the toolbar.
  CLICK_MAX_MOVE_PX: 5,
};
