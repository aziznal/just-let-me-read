import { Pressable, StyleSheet, Text } from "react-native";

type BookRowProps = {
  title: string;
  pageCount: number;
  /** Null hides the label. */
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
