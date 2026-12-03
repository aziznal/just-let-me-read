import { exhaustiveGuard } from "../../../result";

/**
 * Which way a spine's title reads.
 * - `down`: top to bottom, as on most English books.
 * - `up`: bottom to top, as on many European books.
 */
export const SpineTitleDirections = {
  Down: "down",
  Up: "up",
} as const;

export type SpineTitleDirection = (typeof SpineTitleDirections)[keyof typeof SpineTitleDirections];

export function getSpineTitleDirections(): readonly [SpineTitleDirection] {
  return Object.values(SpineTitleDirections) as [SpineTitleDirection];
}

export function isSpineTitleDirection(value: string): value is SpineTitleDirection {
  return getSpineTitleDirections().includes(value as SpineTitleDirection);
}

export function spineTitleDirection_label(value: SpineTitleDirection): string {
  switch (value) {
    case SpineTitleDirections.Down:
      return "Top to bottom";
    case SpineTitleDirections.Up:
      return "Bottom to top";
    default:
      return exhaustiveGuard(value);
  }
}
