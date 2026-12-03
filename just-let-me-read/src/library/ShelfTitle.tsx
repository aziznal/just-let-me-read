import type { LibraryShelf } from "@jlmr/shared/modules/library/library-shelves";
import { StyleSheet, Text, View } from "react-native";

import { libraryColors } from "./library-colors";

export function ShelfTitle({ shelf }: { shelf: LibraryShelf }) {
  return (
    <View style={styles.row}>
      <Text style={styles.name} numberOfLines={1}>
        {shelf.name}
      </Text>
      <Text style={styles.count}>{shelf.books.length}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 8,
    paddingHorizontal: 16,
    paddingTop: 24,
    paddingBottom: 10,
  },
  name: {
    flexShrink: 1,
    fontFamily: "serif",
    fontSize: 20,
    fontWeight: "600",
    color: libraryColors.foreground,
  },
  count: {
    fontSize: 13,
    color: libraryColors.muted,
  },
});
