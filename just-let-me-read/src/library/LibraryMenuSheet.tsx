import { type BookOrder, bookOrder_label, getBookOrders } from "@jlmr/shared/modules/library/types/book-order";
import { StyleSheet, Text, View } from "react-native";

import { JlmrIconPalette } from "@/lib/design-tokens/icons/JlmrIconPalette";
import { JlmrIconShelf } from "@/lib/design-tokens/icons/JlmrIconShelf";
import { JlmrIconSignOut } from "@/lib/design-tokens/icons/JlmrIconSignOut";
import { JlmrIconSync } from "@/lib/design-tokens/icons/JlmrIconSync";

import { libraryColors } from "./library-colors";
import { Sheet, SheetItem } from "./Sheet";
import { jlmrText } from "@/lib/design-tokens/text";

/** The header's "⋯" menu: the order of books, sync, shelves, the library look and sign out. */
export function LibraryMenuSheet(props: {
  visible: boolean;
  onClose: () => void;
  order: BookOrder;
  onOrder: (order: BookOrder) => void;
  /** Null when signed out, because there is nothing to sync with. */
  onSync: (() => void) | null;
  syncing: boolean;
  /** Null when signed out, because shelves and the look live on the server. */
  onEditShelves: (() => void) | null;
  onLook: (() => void) | null;
  onSignOut: () => void;
}) {
  const close = (action: () => void) => () => {
    props.onClose();
    action();
  };
  return (
    <Sheet visible={props.visible} onClose={props.onClose}>
      <Text style={styles.label}>Order</Text>
      {getBookOrders().map((order) => (
        <SheetItem
          key={order}
          label={bookOrder_label(order)}
          selected={order === props.order}
          onPress={close(() => props.onOrder(order))}
        />
      ))}
      <View style={styles.separator} />
      {props.onSync !== null && (
        <SheetItem icon={<JlmrIconSync />} label={props.syncing ? "Syncing…" : "Sync"} disabled={props.syncing} onPress={close(props.onSync)} />
      )}
      {props.onEditShelves !== null && <SheetItem icon={<JlmrIconShelf />} label="Edit shelves" onPress={close(props.onEditShelves)} />}
      {props.onLook !== null && <SheetItem icon={<JlmrIconPalette />} label="Library look" onPress={close(props.onLook)} />}
      <View style={styles.separator} />
      <SheetItem icon={<JlmrIconSignOut />} label="Sign out" onPress={close(props.onSignOut)} />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  label: {
    paddingHorizontal: 20,
    paddingBottom: 4,
    ...jlmrText.small,
    color: libraryColors.muted,
  },
  separator: {
    height: 1,
    marginVertical: 6,
    backgroundColor: libraryColors.border,
  },
});
