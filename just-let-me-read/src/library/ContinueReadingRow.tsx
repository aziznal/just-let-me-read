import { Link } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";

import type { Schema_LibraryBook } from "../modules/library/schemas/library-book";

// The library's "Continue reading" row (LS6). The reader then picks the newest spot itself (LS8).

type ContinueReadingRowProps = {
  book: Schema_LibraryBook;
  page: number;
  /** Null when the spot is this device's. */
  deviceName: string | null;
};

export function ContinueReadingRow({ book, page, deviceName }: ContinueReadingRowProps) {
  return (
    <Link href={{ pathname: "/reader/[bookId]", params: { bookId: book.id } }} asChild>
      <Pressable style={styles.row}>
        <Text style={styles.label}>Continue reading</Text>
        <View style={styles.line}>
          <Text style={styles.title} numberOfLines={1}>
            {book.title}
          </Text>
          <Text style={styles.spot}>
            p. {page + 1} · {deviceName === null ? "on this device" : `on ${deviceName}`}
          </Text>
        </View>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  row: {
    gap: 4,
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: "#f5f5f5",
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#d4d4d4",
  },
  label: {
    color: "#737373",
    fontSize: 12,
    fontWeight: "600",
    textTransform: "uppercase",
  },
  line: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
  },
  title: {
    flex: 1,
    fontSize: 16,
    fontWeight: "600",
  },
  spot: {
    color: "#737373",
  },
});
