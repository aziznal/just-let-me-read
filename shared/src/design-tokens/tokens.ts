const color = {
  background: { light: "#ffffff", dark: "#0a0a0a" },
  foreground: { light: "#171717", dark: "#f5f5f5" },
  /** A raised or set-apart area, such as a notice or the "Continue reading" row. */
  surface: { light: "#f5f5f5", dark: "#171717" },
  surfaceFg: { light: "#404040", dark: "#d4d4d4" },
  /** Secondary text, such as a page count. */
  muted: { light: "#737373", dark: "#a3a3a3" },
  /** Text that steps back further, such as a busy or disabled label. */
  faint: { light: "#a3a3a3", dark: "#737373" },
  border: { light: "#d4d4d4", dark: "#404040" },
  /** Controls drawn as an outline, such as the reader toolbar buttons. */
  borderStrong: { light: "#a3a3a3", dark: "#525252" },
  primary: { light: "#171717", dark: "#f5f5f5" },
  primaryFg: { light: "#ffffff", dark: "#171717" },
  /** The toolbars: a dark bar in both themes. In dark mode the bar is a lifted charcoal, so the bar stands off the near-black page. */
  toolbar: { light: "#171717", dark: "#2a2a2a" },
  toolbarFg: { light: "#ffffff", dark: "#f5f5f5" },
  /** A note floating over the pages, such as "Jumped from p. 12". */
  overlay: { light: "#262626", dark: "#e5e5e5" },
  overlayFg: { light: "#ffffff", dark: "#171717" },
  /** Dims the page behind a dialog, so the dialog stands out. Black in both themes, used at partial opacity. */
  scrim: { light: "#000000", dark: "#000000" },
  /** A dialog or popup, lifted one step above the page. */
  raised: { light: "#ffffff", dark: "#1f1f1f" },
  /** Behind a PDF page while it draws. Dark mode inverts the drawn page, so paper stays white. */
  paper: { light: "#ffffff", dark: "#ffffff" },
  danger: { light: "#dc2626", dark: "#f87171" },
  dangerFg: { light: "#ffffff", dark: "#0a0a0a" },
  /** The library's highlight, such as the main button, the chosen item and progress bars. */
  accent: { light: "#b75131", dark: "#ee8f63" },
  accentFg: { light: "#ffffff", dark: "#1e130e" },
  /** Behind a chosen item, such as the selected book in a list. */
  accentSoft: { light: "#ffe9dd", dark: "#482a1d" },
  /** The bookshelf's boards. */
  wood: { light: "#875f3e", dark: "#573b28" },
  /** The lit front edge of a bookshelf board. */
  woodLight: { light: "#a98262", dark: "#7a5639" },
  /** The bookshelf's frame. */
  woodDark: { light: "#523623", dark: "#341e12" },
  /** Inside the bookshelf, behind the books. */
  shelfBack: { light: "#e6dcd0", dark: "#201914" },
  /** The reading ribbon on a book in progress. */
  ribbon: { light: "#b02a2d", dark: "#b02a2d" },
} as const;

// Size and line height in px.
const text = {
  heading1: { size: 28, lineHeight: 34, weight: 600 },
  heading2: { size: 22, lineHeight: 28, weight: 600 },
  heading3: { size: 18, lineHeight: 24, weight: 600 },
  heading4: { size: 16, lineHeight: 22, weight: 600 },
  body: { size: 16, lineHeight: 24, weight: 400 },
  small: { size: 14, lineHeight: 20, weight: 400 },
} as const;

// Icon sizes in px, one per text step an icon sits beside (CONVENTIONS.md T3).
const iconSize = {
  small: 16,
  body: 20,
  heading: 24,
} as const;

// In px.
const controlHeight = {
  sm: 32,
  md: 40,
  lg: 48,
} as const;

// In px.
const radius = {
  sm: 6,
  md: 8,
} as const;

const layer = {
  toolbar: 10,
  panel: 20,
  note: 30,
} as const;

// In ms.
const duration = {
  fast: 150,
  normal: 200,
} as const;

export const designTokens = { color, text, iconSize, controlHeight, radius, layer, duration } as const;
