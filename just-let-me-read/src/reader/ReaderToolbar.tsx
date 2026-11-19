import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";

import type { AxisMode } from "./PageList";

// Placeholder toolbar. It collects reader controls until the reader gets a real design.

const AXIS_OPTIONS: { mode: AxisMode; label: string }[] = [
  { mode: "free", label: "Free" },
  { mode: "auto", label: "Auto" },
  { mode: "horizontal", label: "Horizontal" },
  { mode: "vertical", label: "Vertical" },
];

type ReaderToolbarProps = {
  axisMode: AxisMode;
  onAxisModeChange: (mode: AxisMode) => void;
  /** Zero-based index of the page at the top of the viewport. */
  currentPage: number;
  pageCount: number;
  /** Called with a zero-based page index. */
  onGoToPage: (pageIndex: number) => void;
  /** Committed zoom. 1 fits the page to the screen width. */
  zoom: number;
  onFitWidth: () => void;
  onFitMargins: () => void;
  darkMode: boolean;
  onDarkModeChange: (darkMode: boolean) => void;
  /** Opens the device list. Null hides the button, for example when signed out. */
  onShowDevices: (() => void) | null;
};

export function ReaderToolbar({
  axisMode,
  onAxisModeChange,
  currentPage,
  pageCount,
  onGoToPage,
  zoom,
  onFitWidth,
  onFitMargins,
  darkMode,
  onDarkModeChange,
  onShowDevices,
}: ReaderToolbarProps) {
  const [pageInput, setPageInput] = useState("");

  function submitPage() {
    const pageNumber = Number.parseInt(pageInput, 10);
    setPageInput("");
    if (Number.isNaN(pageNumber)) return;
    // The reader types 1-based page numbers. The list uses 0-based indexes.
    onGoToPage(Math.min(Math.max(pageNumber, 1), pageCount) - 1);
  }

  return (
    <View style={styles.toolbar}>
      {/* Scrolls sideways when the controls are wider than the screen, as on a phone. "handled"
          lets a button take the tap while the page field still has the keyboard open. */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.controls}
      >
        <Text style={styles.label}>Pan</Text>
        <View style={styles.segments}>
          {AXIS_OPTIONS.map(({ mode, label }) => {
            const selected = mode === axisMode;
            return (
              <Pressable
                key={mode}
                onPress={() => onAxisModeChange(mode)}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                style={[styles.segment, selected && styles.segmentSelected]}
              >
                <Text style={selected && styles.segmentTextSelected}>
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>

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

        <Pressable
          onPress={() => onDarkModeChange(!darkMode)}
          accessibilityRole="switch"
          accessibilityState={{ checked: darkMode }}
          style={[
            styles.button,
            styles.groupLabel,
            darkMode && styles.segmentSelected,
          ]}
        >
          <Text style={darkMode && styles.segmentTextSelected}>Dark</Text>
        </Pressable>

        {onShowDevices !== null && (
          <Pressable onPress={onShowDevices} accessibilityRole="button" style={styles.button}>
            <Text>Devices</Text>
          </Pressable>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  toolbar: {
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
  groupLabel: {
    marginLeft: 16,
  },
  segments: {
    flexDirection: "row",
    borderWidth: 1,
    borderColor: "#a3a3a3",
    borderRadius: 6,
    overflow: "hidden",
  },
  segment: {
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  segmentSelected: {
    backgroundColor: "#262626",
  },
  segmentTextSelected: {
    color: "#ffffff",
  },
  button: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: "#a3a3a3",
    borderRadius: 6,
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
