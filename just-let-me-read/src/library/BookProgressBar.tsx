import { StyleSheet, View } from "react-native";

import { libraryColors } from "./library-colors";

/** A thin bar for reading progress, from 0 to 1. */
export function BookProgressBar({ value }: { value: number }) {
  return (
    <View style={styles.track} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(value * 100) }}>
      <View style={[styles.fill, { width: `${Math.round(value * 100)}%` }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    height: 3,
    borderRadius: 2,
    backgroundColor: libraryColors.border,
    overflow: "hidden",
  },
  fill: {
    height: "100%",
    backgroundColor: libraryColors.accent,
  },
});
