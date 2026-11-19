import { Pressable, StyleSheet, Text } from "react-native";

// One library row: the title, a sync label when signed in (card 03 U7), and the page count. A book
// that is on the server only is dimmed, and a tap downloads it.

type BookRowProps = {
  title: string;
  pageCount: number;
  /** Null when signed out, or before the state has loaded. */
  label: string | null;
  dimmed: boolean;
  onPress: () => void;
};

export function BookRow({ title, pageCount, label, dimmed, onPress }: BookRowProps) {
  return (
    <Pressable style={styles.row} onPress={onPress}>
      <Text style={[styles.title, dimmed && styles.dimmed]} numberOfLines={1}>
        {title}
      </Text>
      {label !== null && <Text style={styles.label}>{label}</Text>}
      <Text style={styles.pageCount}>{pageCount} p.</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#d4d4d4",
  },
  title: {
    flex: 1,
    fontSize: 16,
  },
  dimmed: {
    color: "#a3a3a3",
  },
  label: {
    color: "#a3a3a3",
    fontSize: 13,
  },
  pageCount: {
    color: "#737373",
  },
});
