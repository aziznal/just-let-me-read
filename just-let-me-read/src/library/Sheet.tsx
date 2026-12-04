import type { ReactNode } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { JlmrIconCheck } from "@/lib/design-tokens/icons/JlmrIconCheck";

import { libraryColors } from "./library-colors";
import { jlmrText } from "@/lib/design-tokens/text";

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
  icon,
  onPress,
  danger = false,
  selected = false,
  disabled = false,
}: {
  label: string;
  icon?: ReactNode;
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
      <View style={styles.check}>{selected ? <JlmrIconCheck color="accent" /> : icon}</View>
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
    ...jlmrText.body,
    color: libraryColors.foreground,
  },
  danger: {
    color: libraryColors.danger,
  },
  check: {
    width: 24,
    alignItems: "center",
  },
});
