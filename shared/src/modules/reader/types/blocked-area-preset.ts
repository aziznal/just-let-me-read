import { exhaustiveGuard } from "../../../result";

/** Ready-made sets of blocked areas. The reader can still edit each area after picking one. */
export const BlockedAreaPresets = {
  FourEdges: "four-edges",
  LeftAndRight: "left-and-right",
} as const;

export type BlockedAreaPreset = (typeof BlockedAreaPresets)[keyof typeof BlockedAreaPresets];

export function getBlockedAreaPresets(): readonly [BlockedAreaPreset] {
  return Object.values(BlockedAreaPresets) as [BlockedAreaPreset];
}

export function isBlockedAreaPreset(value: string): value is BlockedAreaPreset {
  return getBlockedAreaPresets().includes(value as BlockedAreaPreset);
}

export function blockedAreaPreset_label(preset: BlockedAreaPreset): string {
  switch (preset) {
    case BlockedAreaPresets.FourEdges:
      return "Four edges";
    case BlockedAreaPresets.LeftAndRight:
      return "Left and right";
    default:
      return exhaustiveGuard(preset);
  }
}
