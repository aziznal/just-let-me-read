import { Pressable, StyleSheet, Text } from "react-native";
import Animated, { FadeIn, FadeOut } from "react-native-reanimated";

// A short note over the bottom of the pages, with an optional action: "Continued from Phone"
// (LS8) or a way back after a big jump (LS5). The reader decides when the note goes, and the
// exiting animation fades it out.

type ReaderNoteProps = {
  text: string;
  action: { label: string; onPress: () => void } | null;
};

export function ReaderNote({ text, action }: ReaderNoteProps) {
  return (
    <Animated.View entering={FadeIn} exiting={FadeOut} style={styles.note}>
      <Text style={styles.text}>{text}</Text>
      {action !== null && (
        <Pressable onPress={action.onPress} accessibilityRole="button" style={styles.action}>
          <Text style={styles.actionText}>{action.label}</Text>
        </Pressable>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  note: {
    position: "absolute",
    bottom: 32,
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: "#262626",
  },
  text: {
    color: "#ffffff",
  },
  action: {
    paddingVertical: 4,
  },
  actionText: {
    color: "#ffffff",
    fontWeight: "600",
    textDecorationLine: "underline",
  },
});
