/**
 * Which directions scrolling may move the pages.
 * - `free`: any direction, diagonals included.
 * - `auto`: one axis per scroll gesture, picked from the gesture's first movement.
 * - `horizontal`: left and right only.
 * - `vertical`: up and down only.
 */
export const AxisModes = {
  Free: "free",
  Auto: "auto",
  Horizontal: "horizontal",
  Vertical: "vertical",
} as const;

export type AxisMode = (typeof AxisModes)[keyof typeof AxisModes];

export function getAxisModes(): readonly [AxisMode] {
  return Object.values(AxisModes) as [AxisMode];
}

export function isAxisMode(value: string): value is AxisMode {
  return getAxisModes().includes(value as AxisMode);
}
