import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";

import type { BookDownloaderState } from "../modules/library/book-downloader";
import { BookDownloaderStatuses } from "../modules/library/types/book-downloader-status";

import { formatMegabytes } from "./format-megabytes";
import { constants_hitArea } from "@/lib/design-tokens/hit-area";

type DownloadBannerProps = {
  state: BookDownloaderState;
  onDownload: () => void;
  onNotNow: () => void;
};

export function DownloadBanner({ state, onDownload, onNotNow }: DownloadBannerProps) {
  switch (state.status) {
    case BookDownloaderStatuses.Idle:
      return null;
    case BookDownloaderStatuses.Downloading:
      return (
        <View style={styles.banner}>
          <ActivityIndicator size="small" color="#737373" />
          <Text style={styles.text}>
            Downloading books from your other devices · {state.done + 1} of {state.total}
          </Text>
        </View>
      );
    case BookDownloaderStatuses.Asking:
      return (
        <View style={styles.banner}>
          <Text style={styles.text}>
            {state.bookCount === 1 ? "1 book" : `${state.bookCount} books`} from your other devices (
            {formatMegabytes(state.totalBytes)}). You are on mobile data.
          </Text>
          <Pressable accessibilityRole="button" hitSlop={constants_hitArea.TEXT} onPress={onNotNow}>
            <Text style={styles.secondary}>Not now</Text>
          </Pressable>
          <Pressable accessibilityRole="button" hitSlop={constants_hitArea.TEXT} onPress={onDownload}>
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
