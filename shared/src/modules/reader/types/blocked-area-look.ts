import { exhaustiveGuard } from "../../../result";

/**
 * How the reader marks blocked areas over the pages. A trial: the owner compares the three looks,
 * and the winner becomes a plain on/off "Show blocked areas" switch (card 05 W39).
 */
export const BlockedAreaLooks = {
  Off: "off",
  Tint: "tint",
  Outline: "outline",
  TintFlash: "tint-flash",
} as const;

export type BlockedAreaLook = (typeof BlockedAreaLooks)[keyof typeof BlockedAreaLooks];

export function getBlockedAreaLooks(): readonly [BlockedAreaLook] {
  return Object.values(BlockedAreaLooks) as [BlockedAreaLook];
}

export function isBlockedAreaLook(value: string): value is BlockedAreaLook {
  return getBlockedAreaLooks().includes(value as BlockedAreaLook);
}

export function blockedAreaLook_label(look: BlockedAreaLook): string {
  switch (look) {
    case BlockedAreaLooks.Off:
      return "Off";
    case BlockedAreaLooks.Tint:
      return "Tint";
    case BlockedAreaLooks.Outline:
      return "Outline";
    case BlockedAreaLooks.TintFlash:
      return "Tint + flash";
    default:
      return exhaustiveGuard(look);
  }
}
