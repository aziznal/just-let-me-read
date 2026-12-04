import { Pressable, StyleSheet, Text } from "react-native";
import Animated, { FadeIn, FadeOut } from "react-native-reanimated";

type ReaderNoteProps = {
  text: string;
  actions: { label: string; onPress: () => void }[];
};

export function ReaderNote({ text, actions }: ReaderNoteProps) {
  return (
    <Animated.View entering={FadeIn} exiting={FadeOut} style={styles.note}>
      <Text style={styles.text}>{text}</Text>
      {actions.map((action) => (
        <Pressable key={action.label} onPress={action.onPress} accessibilityRole="button" style={styles.action}>
          <Text style={styles.actionText}>{action.label}</Text>
        </Pressable>
      ))}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  note: {
    position: "absolute",
    // Clears the toolbar's bottom bar, 36 dp tall, and a system navigation bar of up to 48 dp.
    bottom: 96,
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
