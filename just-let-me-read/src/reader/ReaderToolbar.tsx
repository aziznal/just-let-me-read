import { designTokens } from "@jlmr/shared/design-tokens/tokens";
import { type ReactNode, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";

import { constants_hitArea } from "@/lib/design-tokens/hit-area";
import { JlmrIconChevronLeft } from "@/lib/design-tokens/icons/JlmrIconChevronLeft";
import { JlmrIconChevronRight } from "@/lib/design-tokens/icons/JlmrIconChevronRight";
import { JlmrIconDevices } from "@/lib/design-tokens/icons/JlmrIconDevices";
import { JlmrIconFitMargins } from "@/lib/design-tokens/icons/JlmrIconFitMargins";
import { JlmrIconFitWidth } from "@/lib/design-tokens/icons/JlmrIconFitWidth";
import { JlmrIconSaveSpot } from "@/lib/design-tokens/icons/JlmrIconSaveSpot";
import { JlmrIconSettings } from "@/lib/design-tokens/icons/JlmrIconSettings";
import { type SaveSpotStatus, saveSpotStatus_label } from "@/modules/tracking/use-save-spot";

// How long the bars take to slide in or out, in ms.
const SLIDE_MS = 200;

// The ink bar inverts the app's colors, so the bars stand apart from the pages. The app chrome has no
// dark mode yet (card 07), so the bar uses the light values.
const INK = designTokens.color.foreground.light;
const ON_INK = designTokens.color.background.light;
// A button's fill on the ink bar, as on the web toolbar.
const BUTTON_FILL = "rgba(255,255,255,0.14)";
const BUTTON_FILL_PRESSED = "rgba(255,255,255,0.24)";

type ReaderToolbarProps = {
  /** Whether the bars are in view. Hidden bars slide out of view. */
  shown: boolean;
  /** The height of the system navigation bar, kept clear below the bottom bar. */
  bottomInset: number;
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
 * The reader's toolbar, in the web toolbar's style (card 07): two ink bars over the pages. The top
 * bar holds the way back to the library and the zoom tools. The bottom bar holds the book's title,
 * the page, the spot, other devices and settings. The bars slide out of view when hidden, so the
 * pages never move when the toolbar shows or hides (card 17).
 */
export function ReaderToolbar(props: ReaderToolbarProps) {
  const topHeight = useSharedValue(0);
  const bottomHeight = useSharedValue(0);
  const slideUp = useAnimatedStyle(() => ({
    transform: [{ translateY: withTiming(props.shown ? 0 : -topHeight.get(), { duration: SLIDE_MS }) }],
  }));
  const slideDown = useAnimatedStyle(() => ({
    transform: [{ translateY: withTiming(props.shown ? 0 : bottomHeight.get(), { duration: SLIDE_MS }) }],
  }));
  // A hidden bar lets taps through to the pages.
  const pointerEvents = props.shown ? "auto" : "none";

  return (
    <>
      <Animated.View
        style={[styles.bar, styles.top, slideUp]}
        pointerEvents={pointerEvents}
        onLayout={(event) => topHeight.set(event.nativeEvent.layout.height)}
      >
        <BarRow style={styles.topRow}>
          <Pressable onPress={props.onBack} accessibilityRole="button" hitSlop={constants_hitArea.TOOL} style={styles.back}>
            <JlmrIconChevronLeft size="small" color="background" />
            <Text style={styles.backText}>Library</Text>
          </Pressable>
          <View style={styles.spacer} />
          <Text style={styles.zoom}>{Math.round(props.zoom * 100)}%</Text>
          <ToolGroup
            tools={[
              { label: "Fit width", onPress: props.onFitWidth, icon: <JlmrIconFitWidth color="background" /> },
              { label: "Fit margins", onPress: props.onFitMargins, icon: <JlmrIconFitMargins color="background" /> },
            ]}
          />
        </BarRow>
      </Animated.View>
      <Animated.View
        style={[styles.bar, styles.bottom, { paddingBottom: props.bottomInset }, slideDown]}
        pointerEvents={pointerEvents}
        onLayout={(event) => bottomHeight.set(event.nativeEvent.layout.height)}
      >
        <StatusBar {...props} />
      </Animated.View>
    </>
  );
}

/** A row that scrolls sideways when the controls are wider than the screen, as on a phone. */
function BarRow({ children, style }: { children: ReactNode; style: object }) {
  return (
    // "handled" lets a button take the tap while the page field still has the keyboard open.
    <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.row, style]}>
      {children}
    </ScrollView>
  );
}

type GroupPosition = "alone" | "first" | "middle" | "last";

type Tool = { label: string; icon: ReactNode; onPress: () => void };

/** A connected button group: icon-only buttons 2 dp apart, with round ends on the row and 8 dp inner corners. */
function ToolGroup({ tools }: { tools: Tool[] }) {
  return (
    <View style={styles.group}>
      {tools.map((tool, index) => (
        <ToolButton key={tool.label} tool={tool} position={groupPosition(index, tools.length)} />
      ))}
    </View>
  );
}

function groupPosition(index: number, count: number): GroupPosition {
  if (count === 1) return "alone";
  if (index === 0) return "first";
  if (index === count - 1) return "last";
  return "middle";
}

/** A 40 dp toolbar button. A press squares the inner corners a little, as on the web. */
function ToolButton({ tool, position }: { tool: Tool; position: GroupPosition }) {
  return (
    <Pressable
      onPress={tool.onPress}
      accessibilityRole="button"
      accessibilityLabel={tool.label}
      hitSlop={constants_hitArea.TOOL}
      style={({ pressed }) => [styles.tool, toolShape(position, pressed), pressed && styles.toolPressed]}
    >
      {tool.icon}
    </Pressable>
  );
}

// The row's ends are 20 dp, half the 40 dp height. Inner corners are 8 dp, and 4 dp while pressed.
// A round end leaves more space on the outer side, so the icon moves 3 dp inward.
function toolShape(position: GroupPosition, pressed: boolean) {
  const inner = pressed ? 4 : 8;
  const end = 20;
  switch (position) {
    case "alone":
      return { borderRadius: end };
    case "first":
      return { borderTopLeftRadius: end, borderBottomLeftRadius: end, borderTopRightRadius: inner, borderBottomRightRadius: inner, paddingLeft: 19, paddingRight: 13 };
    case "last":
      return { borderTopLeftRadius: inner, borderBottomLeftRadius: inner, borderTopRightRadius: end, borderBottomRightRadius: end, paddingLeft: 13, paddingRight: 19 };
    case "middle":
      return { borderRadius: inner };
  }
}

/** The bottom bar: the book on the left, then the spot, other devices and settings on the right. */
function StatusBar({ title, currentPage, pageCount, onGoToPage, saveSpotStatus, onSaveSpot, onShowDevices, onShowSettings }: ReaderToolbarProps) {
  const percent = Math.round(((currentPage + 1) / Math.max(pageCount, 1)) * 100);
  return (
    <BarRow style={styles.statusRow}>
      <Text style={[styles.statusText, styles.title]} numberOfLines={1}>
        {title}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Previous page"
        hitSlop={constants_hitArea.ICON}
        onPress={() => onGoToPage(Math.max(currentPage - 1, 0))}
      >
        <JlmrIconChevronLeft size="small" color="background" />
      </Pressable>
      <PageField currentPage={currentPage} pageCount={pageCount} onGoToPage={onGoToPage} />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Next page"
        hitSlop={constants_hitArea.ICON}
        onPress={() => onGoToPage(Math.min(currentPage + 1, pageCount - 1))}
      >
        <JlmrIconChevronRight size="small" color="background" />
      </Pressable>
      <Text style={[styles.statusText, styles.dim]}>{percent}%</Text>
      <View style={styles.spacer} />
      {onSaveSpot !== null && (
        <StatusButton onPress={onSaveSpot} icon={<JlmrIconSaveSpot size="small" color="background" />} label={saveSpotStatus_label(saveSpotStatus)} />
      )}
      {onShowDevices !== null && (
        <StatusButton onPress={onShowDevices} icon={<JlmrIconDevices size="small" color="background" />} label="Devices" />
      )}
      <StatusButton onPress={onShowSettings} icon={<JlmrIconSettings size="small" color="background" />} label="Settings" />
    </BarRow>
  );
}

function StatusButton({ onPress, icon, label }: { onPress: () => void; icon: ReactNode; label: string }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" hitSlop={constants_hitArea.TEXT} style={styles.statusButton}>
      {icon}
      <Text style={styles.statusText}>{label}</Text>
    </Pressable>
  );
}

/** A page field: type a page number and press Go. The field shows the current page until then. */
function PageField({ currentPage, pageCount, onGoToPage }: Pick<ReaderToolbarProps, "currentPage" | "pageCount" | "onGoToPage">) {
  const [text, setText] = useState("");

  function submit() {
    const pageNumber = Number.parseInt(text, 10);
    setText("");
    if (Number.isNaN(pageNumber)) return;
    // The reader types 1-based page numbers. The list uses 0-based indexes.
    onGoToPage(Math.min(Math.max(pageNumber, 1), pageCount) - 1);
  }

  return (
    <View style={styles.pageField}>
      <TextInput
        style={styles.pageInput}
        value={text}
        onChangeText={setText}
        onSubmitEditing={submit}
        placeholder={String(currentPage + 1)}
        placeholderTextColor="rgba(255,255,255,0.75)"
        accessibilityLabel="Go to page"
        keyboardType="number-pad"
        returnKeyType="go"
        selectTextOnFocus
      />
      <Text style={styles.statusText}>/ {pageCount}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: "absolute",
    left: 0,
    right: 0,
    backgroundColor: INK,
    elevation: 6,
  },
  top: { top: 0 },
  bottom: { bottom: 0 },
  row: {
    flexGrow: 1,
    flexDirection: "row",
    alignItems: "center",
  },
  topRow: {
    gap: 8,
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  statusRow: {
    gap: 8,
    height: 36,
    paddingHorizontal: 12,
  },
  spacer: { flexGrow: 1, minWidth: 8 },
  back: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    height: 40,
    paddingLeft: 4,
    paddingRight: 8,
    opacity: 0.8,
  },
  backText: { color: ON_INK, fontSize: 14 },
  zoom: {
    color: ON_INK,
    fontSize: 13,
    minWidth: 44,
    textAlign: "right",
    fontVariant: ["tabular-nums"],
  },
  group: { flexDirection: "row", gap: 2 },
  tool: {
    height: 40,
    paddingHorizontal: 16,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: BUTTON_FILL,
  },
  toolPressed: { backgroundColor: BUTTON_FILL_PRESSED },
  statusText: { color: ON_INK, fontSize: 12 },
  title: { maxWidth: 200, fontWeight: "600" },
  dim: { opacity: 0.6, fontVariant: ["tabular-nums"] },
  statusButton: { flexDirection: "row", alignItems: "center", gap: 4 },
  pageField: { flexDirection: "row", alignItems: "center", gap: 6 },
  pageInput: {
    minWidth: 48,
    height: 24,
    paddingVertical: 0,
    paddingHorizontal: 8,
    borderRadius: 12,
    backgroundColor: BUTTON_FILL,
    color: ON_INK,
    fontSize: 12,
    textAlign: "center",
  },
});
