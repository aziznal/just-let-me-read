import { getLibraryViews, type LibraryView, LibraryViews, libraryView_label } from "@jlmr/shared/modules/library/types/library-view";
import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { JlmrIconGrid } from "@/lib/design-tokens/icons/JlmrIconGrid";
import { JlmrIconList } from "@/lib/design-tokens/icons/JlmrIconList";
import { JlmrIconShelf } from "@/lib/design-tokens/icons/JlmrIconShelf";

import { libraryColors } from "./library-colors";
import { jlmrText } from "@/lib/design-tokens/text";

const VIEW_ICONS: Record<LibraryView, (chosen: boolean) => ReactNode> = {
  [LibraryViews.Shelf]: (chosen) => <JlmrIconShelf size="small" color={chosen ? "foreground" : "muted"} />,
  [LibraryViews.Covers]: (chosen) => <JlmrIconGrid size="small" color={chosen ? "foreground" : "muted"} />,
  [LibraryViews.Panes]: (chosen) => <JlmrIconList size="small" color={chosen ? "foreground" : "muted"} />,
};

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
          {VIEW_ICONS[each](each === view)}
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
    flexDirection: "row",
    gap: 6,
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
    ...jlmrText.small,
    color: libraryColors.muted,
  },
  chosenLabel: {
    fontWeight: "600",
    color: libraryColors.foreground,
  },
});
