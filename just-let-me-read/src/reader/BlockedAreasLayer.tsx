import type { Schema_BlockedAreas } from "@jlmr/shared/modules/reader/schemas/blocked-areas";
import { type BlockedAreaLook, BlockedAreaLooks } from "@jlmr/shared/modules/reader/types/blocked-area-look";
import { exhaustiveGuard } from "@jlmr/shared/result";
import { useState } from "react";
import { Animated, StyleSheet, View } from "react-native";

// How long a touched area takes to fade back from the flash to the plain tint, in ms.
const FLASH_FADE_MS = 1000;

// Views over the pages that take every touch inside a blocked area, so the pages never see it. The
// gesture handler gives a touch to the topmost view under the finger. A view with no gestures counts
// only when the view has a background, so each area draws at least an almost invisible one. The choice
// is made per finger, so a second finger outside the areas still pans and pinches.
// Docs: https://docs.swmansion.com/react-native-gesture-handler/docs/fundamentals/gesture-detectors
export function BlockedAreasLayer({ blockedAreas }: { blockedAreas: Schema_BlockedAreas }) {
  if (!blockedAreas.enabled) return null;
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      {blockedAreas.areas.map((area, index) => (
        <BlockedArea
          // An area has no id. The list only changes as a whole, so the index is stable enough.
          key={index}
          look={blockedAreas.look}
          position={{
            left: `${area.left * 100}%`,
            top: `${area.top * 100}%`,
            width: `${area.width * 100}%`,
            height: `${area.height * 100}%`,
          }}
        />
      ))}
    </View>
  );
}

type Percent = `${number}%`;

function BlockedArea({
  look,
  position,
}: {
  look: BlockedAreaLook;
  position: { left: Percent; top: Percent; width: Percent; height: Percent };
}) {
  // 1 while flashing, fading to 0. The animation runs on the native side. State created once holds
  // the value across renders, as a ref would, without reading a ref during render.
  // Docs: https://reactnative.dev/docs/animated
  const [flash] = useState(() => new Animated.Value(0));

  function onTouch() {
    if (look !== BlockedAreaLooks.TintFlash) return true;
    flash.setValue(1);
    Animated.timing(flash, { toValue: 0, duration: FLASH_FADE_MS, useNativeDriver: true }).start();
    // Takes the touch for React Native's own responders too, such as a press on a note.
    return true;
  }

  return (
    <View style={[styles.area, position, lookStyle(look)]} onStartShouldSetResponder={onTouch}>
      {look === BlockedAreaLooks.TintFlash && (
        <Animated.View style={[StyleSheet.absoluteFill, styles.flash, { opacity: flash }]} pointerEvents="none" />
      )}
    </View>
  );
}

function lookStyle(look: BlockedAreaLook) {
  switch (look) {
    case BlockedAreaLooks.Off:
      return styles.hidden;
    case BlockedAreaLooks.Tint:
    case BlockedAreaLooks.TintFlash:
      return styles.tint;
    case BlockedAreaLooks.Outline:
      return styles.outline;
    default:
      return exhaustiveGuard(look);
  }
}

const styles = StyleSheet.create({
  area: {
    position: "absolute",
  },
  hidden: {
    backgroundColor: "rgba(0, 0, 0, 0.01)",
  },
  // A mid grey reads on both light and dark pages.
  tint: {
    backgroundColor: "rgba(115, 115, 115, 0.25)",
  },
  outline: {
    backgroundColor: "rgba(0, 0, 0, 0.01)",
    borderWidth: 2,
    borderStyle: "dashed",
    borderColor: "rgba(115, 115, 115, 0.9)",
  },
  flash: {
    backgroundColor: "rgba(115, 115, 115, 0.6)",
  },
});
