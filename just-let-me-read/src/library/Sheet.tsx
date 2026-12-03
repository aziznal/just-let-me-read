import type { ReactNode } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { libraryColors } from "./library-colors";

/**
 * A panel that slides up from the bottom over a dimmed screen. The Android back button and a tap
 * on the dimmed area both close it. Docs: https://reactnative.dev/docs/modal
 */
export function Sheet({ visible, onClose, children }: { visible: boolean; onClose: () => void; children: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <View style={styles.root}>
        <Pressable style={styles.scrim} accessibilityLabel="Close" onPress={onClose} />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + 12 }]}>{children}</View>
      </View>
    </Modal>
  );
}

/** One row in a sheet. */
export function SheetItem({
  label,
  onPress,
  danger = false,
  selected = false,
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  danger?: boolean;
  selected?: boolean;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.item, pressed && styles.itemPressed, disabled && styles.itemDisabled]}
    >
      <View style={styles.check}>{selected && <View style={styles.checkDot} />}</View>
      <Text style={[styles.itemText, danger && styles.danger]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: "flex-end",
  },
  scrim: {
    ...StyleSheet.absoluteFill,
    backgroundColor: libraryColors.scrim,
    opacity: 0.45,
  },
  sheet: {
    maxHeight: "85%",
    paddingTop: 12,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    backgroundColor: libraryColors.raised,
    elevation: 12,
  },
  item: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 48,
    paddingHorizontal: 20,
  },
  itemPressed: {
    backgroundColor: libraryColors.surface,
  },
  itemDisabled: {
    opacity: 0.4,
  },
  itemText: {
    flexShrink: 1,
    fontSize: 16,
    color: libraryColors.foreground,
  },
  danger: {
    color: libraryColors.danger,
  },
  check: {
    width: 16,
    alignItems: "center",
  },
  checkDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: libraryColors.accent,
  },
});
