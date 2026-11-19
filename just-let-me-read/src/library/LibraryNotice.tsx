import { useEffect } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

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
