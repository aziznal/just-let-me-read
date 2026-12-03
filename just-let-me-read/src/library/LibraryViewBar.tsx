import { getLibraryViews, type LibraryView, libraryView_label } from "@jlmr/shared/modules/library/types/library-view";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { libraryColors } from "./library-colors";

/** Picks one of the three library views. */
export function LibraryViewBar({ view, onView }: { view: LibraryView; onView: (view: LibraryView) => void }) {
  return (
    <View style={styles.bar} accessibilityRole="tablist">
      {getLibraryViews().map((each) => (
        <Pressable
          key={each}
          accessibilityRole="tab"
          accessibilityState={{ selected: each === view }}
          onPress={() => onView(each)}
          style={[styles.segment, each === view && styles.chosen]}
        >
          <Text style={[styles.label, each === view && styles.chosenLabel]} numberOfLines={1}>
            {libraryView_label(each)}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: "row",
    marginHorizontal: 16,
    marginTop: 8,
    padding: 3,
    borderRadius: 8,
    backgroundColor: libraryColors.surface,
  },
  segment: {
    flex: 1,
    minHeight: 36,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 6,
  },
  chosen: {
    backgroundColor: libraryColors.raised,
    elevation: 1,
  },
  label: {
    fontSize: 14,
    color: libraryColors.muted,
  },
  chosenLabel: {
    fontWeight: "600",
    color: libraryColors.foreground,
  },
});
