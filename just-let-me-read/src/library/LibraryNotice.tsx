import { useEffect } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

// A one-line notice above the library list, for news that needs no answer, such as "already in
// your library" (card 03 U8). The notice hides itself after a few seconds, like an Android
// snackbar, and "OK" hides it at once.

const VISIBLE_MS = 6000;

type LibraryNoticeProps = {
  message: string | null;
  onDismiss: () => void;
};

export function LibraryNotice({ message, onDismiss }: LibraryNoticeProps) {
  useEffect(() => {
    if (message === null) return;
    const timer = setTimeout(onDismiss, VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [message, onDismiss]);

  if (message === null) return null;
  return (
    <View style={styles.notice} accessibilityLiveRegion="polite">
      <Text style={styles.text}>{message}</Text>
      <Pressable accessibilityRole="button" hitSlop={12} onPress={onDismiss}>
        <Text style={styles.action}>OK</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  notice: {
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
  action: {
    fontWeight: "600",
  },
});
