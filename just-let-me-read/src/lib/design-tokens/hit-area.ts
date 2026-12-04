/**
 * `hitSlop` values that grow a small control to Android's 48 dp touch target (CONVENTIONS.md T5).
 * Each value is (48 - visible size) / 2.
 */
export const constants_hitArea = {
  /** A 40 dp toolbar button. */
  TOOL: 4,
  /** A bare icon of 20 dp. */
  ICON: 14,
  /** A line of text used as a button, about 24 dp tall. */
  TEXT: 12,
} as const;
