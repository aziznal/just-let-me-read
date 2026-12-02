import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";

import { JlmrIconSettings } from "@/lib/design-tokens/icons/JlmrIconSettings";
import { type SaveSpotStatus, saveSpotStatus_label } from "@/modules/tracking/use-save-spot";

// Placeholder toolbar. It collects reader controls until the reader gets a real design.

// How long the toolbar takes to slide in or out, in ms.
const SLIDE_MS = 200;

type ReaderToolbarProps = {
  /** Whether the toolbar is in view. A hidden toolbar slides up out of view. */
  shown: boolean;
  title: string;
  /** Leaves the reader for the library. */
  onBack: () => void;
  /** Zero-based index of the page at the top of the viewport. */
  currentPage: number;
  pageCount: number;
  /** Called with a zero-based page index. */
  onGoToPage: (pageIndex: number) => void;
  /** Committed zoom. 1 fits the page to the screen width. */
  zoom: number;
  onFitWidth: () => void;
  onFitMargins: () => void;
  onShowSettings: () => void;
  /** Opens the device list. Null hides the button, for example when signed out. */
  onShowDevices: (() => void) | null;
  saveSpotStatus: SaveSpotStatus;
  /** Sends the current spot to the server now. Null hides the button, for example when signed out. */
  onSaveSpot: (() => void) | null;
};

/**
 * The reader's controls, floating over the top of the pages. The toolbar slides up out of view when
 * hidden, so the pages never move when the toolbar shows or hides (card 17).
 */
export function ReaderToolbar({
  shown,
  title,
  onBack,
  currentPage,
  pageCount,
  onGoToPage,
  zoom,
  onFitWidth,
  onFitMargins,
  onShowSettings,
  onShowDevices,
  saveSpotStatus,
  onSaveSpot,
}: ReaderToolbarProps) {
  const [pageInput, setPageInput] = useState("");
  const height = useSharedValue(0);
  const slide = useAnimatedStyle(() => ({
    transform: [{ translateY: withTiming(shown ? 0 : -height.get(), { duration: SLIDE_MS }) }],
  }));

  function submitPage() {
    const pageNumber = Number.parseInt(pageInput, 10);
    setPageInput("");
    if (Number.isNaN(pageNumber)) return;
    // The reader types 1-based page numbers. The list uses 0-based indexes.
    onGoToPage(Math.min(Math.max(pageNumber, 1), pageCount) - 1);
  }

  return (
    <Animated.View
      style={[styles.toolbar, slide]}
      // A hidden toolbar lets taps through to the pages.
      pointerEvents={shown ? "auto" : "none"}
      onLayout={(event) => height.set(event.nativeEvent.layout.height)}
    >
      {/* Scrolls sideways when the controls are wider than the screen, as on a phone. "handled"
          lets a button take the tap while the page field still has the keyboard open. */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.controls}
      >
        <Pressable onPress={onBack} accessibilityRole="button" style={styles.button}>
          <Text>Library</Text>
        </Pressable>
        <Text style={[styles.label, styles.title]} numberOfLines={1}>
          {title}
        </Text>

        <Text style={[styles.label, styles.groupLabel]}>Page</Text>
        <TextInput
          style={styles.pageInput}
          value={pageInput}
          onChangeText={setPageInput}
          onSubmitEditing={submitPage}
          placeholder={String(currentPage + 1)}
          keyboardType="number-pad"
          returnKeyType="go"
          selectTextOnFocus
        />
        <Text>/ {pageCount}</Text>

        <Text style={[styles.label, styles.groupLabel]}>Zoom</Text>
        <Pressable
          onPress={onFitWidth}
          accessibilityRole="button"
          style={styles.button}
        >
          <Text>Fit</Text>
        </Pressable>
        <Pressable
          onPress={onFitMargins}
          accessibilityRole="button"
          style={styles.button}
        >
          <Text>Margins</Text>
        </Pressable>
        <Text style={styles.zoomReadout}>{Math.round(zoom * 100)}%</Text>


        {onSaveSpot !== null && (
          <Pressable
            onPress={onSaveSpot}
            accessibilityRole="button"
            style={[styles.button, styles.groupLabel, styles.saveSpot]}
          >
            <Text>{saveSpotStatus_label(saveSpotStatus)}</Text>
          </Pressable>
        )}
        {onShowDevices !== null && (
          <Pressable onPress={onShowDevices} accessibilityRole="button" style={[styles.button, styles.groupLabel]}>
            <Text>Devices</Text>
          </Pressable>
        )}
        <Pressable
          onPress={onShowSettings}
          accessibilityRole="button"
          accessibilityLabel="Settings"
          style={styles.button}
        >
          <JlmrIconSettings />
        </Pressable>
      </ScrollView>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  toolbar: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    elevation: 4,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "#a3a3a3",
    backgroundColor: "#ffffff",
  },
  controls: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  label: {
    fontWeight: "600",
  },
  title: {
    maxWidth: 320,
    marginLeft: 8,
  },
  groupLabel: {
    marginLeft: 16,
  },
  button: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: "#a3a3a3",
    borderRadius: 6,
  },
  // Wide enough for the longest label, so the toolbar does not shift while the label changes.
  saveSpot: {
    minWidth: 96,
    alignItems: "center",
  },
  zoomReadout: {
    minWidth: 48,
    fontVariant: ["tabular-nums"],
  },
  pageInput: {
    minWidth: 56,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: "#a3a3a3",
    borderRadius: 6,
    textAlign: "center",
  },
});
