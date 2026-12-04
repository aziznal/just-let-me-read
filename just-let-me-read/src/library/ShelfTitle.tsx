import type { LibraryShelf } from "@jlmr/shared/modules/library/library-shelves";
import { LibraryShelfKinds } from "@jlmr/shared/modules/library/types/library-shelf-kind";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { JlmrIconPencil } from "@/lib/design-tokens/icons/JlmrIconPencil";

import { libraryColors } from "./library-colors";
import { jlmrText } from "@/lib/design-tokens/text";
import { constants_hitArea } from "@/lib/design-tokens/hit-area";

/** A shelf's name and book count. The reader's shelves and "Unsorted" also offer "Edit shelves". */
export function ShelfTitle({ shelf, onEditShelves }: { shelf: LibraryShelf; onEditShelves: () => void }) {
  const editable = shelf.kind === LibraryShelfKinds.Own || shelf.kind === LibraryShelfKinds.Unsorted;
  return (
    <View style={styles.row}>
      <Text style={styles.name} numberOfLines={1}>
        {shelf.name}
      </Text>
      <Text style={styles.count}>{shelf.books.length}</Text>
      {editable && (
        <Pressable accessibilityRole="button" hitSlop={constants_hitArea.TEXT} onPress={onEditShelves} style={styles.edit}>
          <JlmrIconPencil size="small" color="accent" />
          <Text style={styles.editText}>Edit shelves</Text>
        </Pressable>
      )}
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
    ...jlmrText.heading3,
    color: libraryColors.foreground,
  },
  count: {
    ...jlmrText.small,
    color: libraryColors.muted,
  },
  edit: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginLeft: "auto",
    alignSelf: "center",
  },
  editText: {
    ...jlmrText.small,
    color: libraryColors.accent,
  },
});
