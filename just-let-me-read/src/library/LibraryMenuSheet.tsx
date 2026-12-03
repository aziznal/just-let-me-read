import { type BookOrder, bookOrder_label, getBookOrders } from "@jlmr/shared/modules/library/types/book-order";
import { StyleSheet, Text, View } from "react-native";

import { libraryColors } from "./library-colors";
import { Sheet, SheetItem } from "./Sheet";

/** The header's "⋯" menu: the order of books, sync and sign out. */
export function LibraryMenuSheet(props: {
  visible: boolean;
  onClose: () => void;
  order: BookOrder;
  onOrder: (order: BookOrder) => void;
  /** Null when signed out, because there is nothing to sync with. */
  onSync: (() => void) | null;
  syncing: boolean;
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
        <SheetItem label={props.syncing ? "Syncing…" : "Sync"} disabled={props.syncing} onPress={close(props.onSync)} />
      )}
      <SheetItem label="Sign out" onPress={close(props.onSignOut)} />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  label: {
    paddingHorizontal: 20,
    paddingBottom: 4,
    fontSize: 13,
    color: libraryColors.muted,
  },
  separator: {
    height: 1,
    marginVertical: 6,
    backgroundColor: libraryColors.border,
  },
});
