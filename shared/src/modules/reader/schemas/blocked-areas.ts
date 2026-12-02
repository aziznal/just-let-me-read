import { z } from "zod";

import { BlockedAreaLooks, getBlockedAreaLooks } from "../types/blocked-area-look";
import { type BlockedAreaPreset, BlockedAreaPresets } from "../types/blocked-area-preset";

const fraction = z.number().min(0).max(1);

/**
 * One rectangle over the pages where touches and clicks do nothing. Each value is a fraction of the
 * page area's width or height, so an area follows a window resize or a rotation.
 */
export const schema_blockedArea = z.object({
  left: fraction,
  top: fraction,
  width: fraction,
  height: fraction,
});
export type Schema_BlockedArea = z.infer<typeof schema_blockedArea>;

export const schema_blockedAreas = z.object({
  enabled: z.boolean().catch(false),
  areas: z.array(schema_blockedArea).catch([]),
  look: z.enum(getBlockedAreaLooks()).catch(BlockedAreaLooks.Off),
});
export type Schema_BlockedAreas = z.infer<typeof schema_blockedAreas>;

// A side strip covers this fraction of the width, and a top or bottom strip this fraction of the height.
const SIDE_STRIP = 0.12;
const END_STRIP = 0.04;

export function blockedAreas_fromPreset(preset: BlockedAreaPreset): Schema_BlockedArea[] {
  const sides = [
    { left: 0, top: 0, width: SIDE_STRIP, height: 1 },
    { left: 1 - SIDE_STRIP, top: 0, width: SIDE_STRIP, height: 1 },
  ];
  if (preset === BlockedAreaPresets.LeftAndRight) return sides;
  return [
    ...sides,
    { left: 0, top: 0, width: 1, height: END_STRIP },
    { left: 0, top: 1 - END_STRIP, width: 1, height: END_STRIP },
  ];
}

/** The preset the areas came from, or null once the reader has changed them. */
export function blockedAreas_matchPreset(areas: Schema_BlockedArea[]): BlockedAreaPreset | null {
  for (const preset of Object.values(BlockedAreaPresets)) {
    const presetAreas = blockedAreas_fromPreset(preset);
    if (
      presetAreas.length === areas.length &&
      presetAreas.every((presetArea, index) => {
        const area = areas[index];
        return (
          area !== undefined &&
          area.left === presetArea.left &&
          area.top === presetArea.top &&
          area.width === presetArea.width &&
          area.height === presetArea.height
        );
      })
    ) {
      return preset;
    }
  }
  return null;
}
