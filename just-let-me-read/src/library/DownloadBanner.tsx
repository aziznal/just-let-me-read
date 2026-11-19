import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";

import type { BookDownloaderState } from "../modules/library/book-downloader";

import { formatMegabytes } from "./format-megabytes";

// A quiet strip at the top of the library while books from the user's other devices download, or
// while the downloader waits for a yes on mobile data (card 03 U5). Nothing shows when idle.

type DownloadBannerProps = {
  state: BookDownloaderState;
  onDownload: () => void;
  onNotNow: () => void;
};

export function DownloadBanner({ state, onDownload, onNotNow }: DownloadBannerProps) {
  switch (state.status) {
    case "idle":
      return null;
    case "downloading":
      return (
        <View style={styles.banner}>
          <ActivityIndicator size="small" color="#737373" />
          <Text style={styles.text}>
            Downloading books from your other devices · {state.done + 1} of {state.total}
          </Text>
        </View>
      );
    case "asking":
      return (
        <View style={styles.banner}>
          <Text style={styles.text}>
            {state.bookCount === 1 ? "1 book" : `${state.bookCount} books`} from your other devices (
            {formatMegabytes(state.totalBytes)}). You are on mobile data.
          </Text>
          <Pressable accessibilityRole="button" hitSlop={8} onPress={onNotNow}>
            <Text style={styles.secondary}>Not now</Text>
          </Pressable>
          <Pressable accessibilityRole="button" hitSlop={8} onPress={onDownload}>
            <Text style={styles.primary}>Download</Text>
          </Pressable>
        </View>
      );
  }
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "#f5f5f5",
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#d4d4d4",
  },
  text: {
    flex: 1,
    color: "#404040",
  },
  secondary: {
    color: "#737373",
  },
  primary: {
    fontWeight: "600",
  },
});
