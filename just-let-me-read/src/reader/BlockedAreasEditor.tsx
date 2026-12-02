import type { Schema_BlockedArea } from "@jlmr/shared/modules/reader/schemas/blocked-areas";
import { useRef, useState } from "react";
import { type LayoutChangeEvent, Pressable, StyleSheet, Switch, Text, View } from "react-native";
import { GestureDetector, useCompetingGestures, usePanGesture, useTapGesture } from "react-native-gesture-handler";

import { JlmrIconEllipsis } from "../lib/design-tokens/icons/JlmrIconEllipsis";

// The smallest an area can get, as a fraction of the page area's width or height.
const MIN_SIZE = 0.03;
// A new area's size and place, as fractions of the page area.
const NEW_AREA: Schema_BlockedArea = { left: 0.35, top: 0.4, width: 0.3, height: 0.15 };
// Two areas closer than this, as a fraction, count as mirror images of each other.
const MIRROR_TOLERANCE = 0.005;
// A resize handle's visible size and its touch target, in dp.
const HANDLE_SIZE = 24;
const HANDLE_HIT_SLOP = 12;
// The menu button's size and its starting gap from the bottom right corner, in dp.
const FAB_SIZE = 48;
const FAB_INSET = 24;
const MENU_GAP = 8;

type Size = { width: number; height: number };
type EdgeX = "left" | "right" | null;
type EdgeY = "top" | "bottom" | null;
/** The edges a drag moves. Both null means the drag moves the whole area. */
type Edges = { x: EdgeX; y: EdgeY };
type Mirror = { leftRight: boolean; upDown: boolean };

// Four corners plus the middle of each side.
const HANDLES: Edges[] = [
  { x: "left", y: "top" },
  { x: null, y: "top" },
  { x: "right", y: "top" },
  { x: "left", y: null },
  { x: "right", y: null },
  { x: "left", y: "bottom" },
  { x: null, y: "bottom" },
  { x: "right", y: "bottom" },
];

type BlockedAreasEditorProps = {
  initialAreas: Schema_BlockedArea[];
  onDone: (areas: Schema_BlockedArea[]) => void;
};

// Covers the page area while the reader edits the blocked areas. The pages cannot move during an edit.
// An area moves by dragging its body and resizes by dragging a handle. The gesture callbacks run on
// the JS thread (runOnJS), because each drag only updates a few numbers in React state.
// Docs: https://docs.swmansion.com/react-native-gesture-handler/docs/gestures/use-pan-gesture
export function BlockedAreasEditor({ initialAreas, onDone }: BlockedAreasEditorProps) {
  const [areas, setAreas] = useState(initialAreas);
  const [selected, setSelected] = useState<number | null>(() => rightmostArea(initialAreas));
  const [size, setSize] = useState<Size | null>(null);
  const [mirror, setMirror] = useState<Mirror>({ leftRight: true, upDown: true });
  const [menuOpen, setMenuOpen] = useState(false);
  // The menu button's gap from the bottom right corner. The reader can drag the button aside.
  const [fab, setFab] = useState({ right: FAB_INSET, bottom: FAB_INSET });

  function changeArea(index: number, next: Schema_BlockedArea, edges: Edges) {
    setAreas((current) => mirrorChange(current, index, next, edges, mirror));
  }

  function addArea() {
    setAreas((current) => [...current, NEW_AREA]);
    setSelected(areas.length);
  }

  function deleteArea() {
    if (selected === null) return;
    setAreas((current) => current.filter((_, at) => at !== selected));
    setSelected(null);
  }

  // A tap on empty page clears the selection. The tap sits on a view behind the areas. A touch only
  // reaches gestures on the touched view and its parents, so a tap on an area never reaches this one.
  const backgroundTap = useTapGesture({
    runOnJS: true,
    onActivate: () => {
      setSelected(null);
      setMenuOpen(false);
    },
  });

  const selectedArea = selected === null ? undefined : areas[selected];

  return (
    <View style={styles.editor} onLayout={(event: LayoutChangeEvent) => setSize(event.nativeEvent.layout)}>
      <GestureDetector gesture={backgroundTap}>
        <View style={StyleSheet.absoluteFill} />
      </GestureDetector>
      {size !== null &&
        areas.map((area, index) => (
          <AreaBody
            key={index}
            area={area}
            size={size}
            selected={index === selected}
            onSelect={() => setSelected(index)}
            onChange={(next) => changeArea(index, next, { x: null, y: null })}
          />
        ))}
      {size !== null &&
        selected !== null &&
        selectedArea !== undefined &&
        HANDLES.map((edges) => (
          <ResizeHandle
            key={`${edges.x}-${edges.y}`}
            edges={edges}
            area={selectedArea}
            size={size}
            onChange={(next) => changeArea(selected, next, edges)}
          />
        ))}

      {size !== null && (
        <MenuButton
          position={fab}
          size={size}
          onMove={setFab}
          onPress={() => setMenuOpen((open) => !open)}
        />
      )}
      {size !== null && menuOpen && (
        <View style={[styles.menu, menuPosition(fab, size)]}>
          <Text style={styles.menuHint}>Drag an area to move it. Drag a handle to resize it.</Text>
          <MenuItem label="Add area" onPress={addArea} />
          <MenuItem label="Delete area" onPress={deleteArea} disabled={selected === null} />
          <MenuSwitch
            label="Mirror left and right"
            value={mirror.leftRight}
            onChange={(leftRight) => setMirror((current) => ({ ...current, leftRight }))}
          />
          <MenuSwitch
            label="Mirror top and bottom"
            value={mirror.upDown}
            onChange={(upDown) => setMirror((current) => ({ ...current, upDown }))}
          />
          <MenuItem
            label="Revert"
            onPress={() => {
              setAreas(initialAreas);
              setSelected(rightmostArea(initialAreas));
            }}
          />
          <MenuItem label="Done" onPress={() => onDone(areas)} primary />
        </View>
      )}
    </View>
  );
}

function AreaBody({
  area,
  size,
  selected,
  onSelect,
  onChange,
}: {
  area: Schema_BlockedArea;
  size: Size;
  selected: boolean;
  onSelect: () => void;
  onChange: (area: Schema_BlockedArea) => void;
}) {
  // The area when the drag started. A drag moves the area by the finger's travel since then.
  const start = useRef(area);
  const pan = usePanGesture({
    runOnJS: true,
    maxPointers: 1,
    // Runs on touch down, so a tap selects the area without having to move.
    onBegin: () => onSelect(),
    onActivate: () => {
      start.current = area;
    },
    onUpdate: (event) => {
      const from = start.current;
      onChange({
        ...from,
        left: clamp(from.left + event.translationX / size.width, 0, 1 - from.width),
        top: clamp(from.top + event.translationY / size.height, 0, 1 - from.height),
      });
    },
  });

  return (
    <GestureDetector gesture={pan}>
      <View
        style={[
          styles.area,
          selected && styles.areaSelected,
          {
            left: area.left * size.width,
            top: area.top * size.height,
            width: area.width * size.width,
            height: area.height * size.height,
          },
        ]}
      />
    </GestureDetector>
  );
}

function ResizeHandle({
  edges,
  area,
  size,
  onChange,
}: {
  edges: Edges;
  area: Schema_BlockedArea;
  size: Size;
  onChange: (area: Schema_BlockedArea) => void;
}) {
  const start = useRef(area);
  const pan = usePanGesture({
    runOnJS: true,
    maxPointers: 1,
    onActivate: () => {
      start.current = area;
    },
    onUpdate: (event) => {
      const from = start.current;
      const dx = event.translationX / size.width;
      const dy = event.translationY / size.height;
      const right = from.left + from.width;
      const bottom = from.top + from.height;
      // The dragged edges move. The opposite edges stay put, and the area keeps a minimum size.
      const left = edges.x === "left" ? clamp(from.left + dx, 0, right - MIN_SIZE) : from.left;
      const top = edges.y === "top" ? clamp(from.top + dy, 0, bottom - MIN_SIZE) : from.top;
      const newRight = edges.x === "right" ? clamp(right + dx, from.left + MIN_SIZE, 1) : right;
      const newBottom = edges.y === "bottom" ? clamp(bottom + dy, from.top + MIN_SIZE, 1) : bottom;
      onChange({ left, top, width: newRight - left, height: newBottom - top });
    },
  });

  const fractionX = edges.x === "left" ? area.left : edges.x === "right" ? area.left + area.width : area.left + area.width / 2;
  const fractionY = edges.y === "top" ? area.top : edges.y === "bottom" ? area.top + area.height : area.top + area.height / 2;
  // A handle on the screen edge would hang half off the screen, so the handle stays inside.
  const x = clamp(fractionX * size.width, HANDLE_SIZE / 2, size.width - HANDLE_SIZE / 2);
  const y = clamp(fractionY * size.height, HANDLE_SIZE / 2, size.height - HANDLE_SIZE / 2);
  return (
    <GestureDetector gesture={pan}>
      <View
        hitSlop={HANDLE_HIT_SLOP}
        style={[styles.handle, { left: x - HANDLE_SIZE / 2, top: y - HANDLE_SIZE / 2 }]}
      />
    </GestureDetector>
  );
}

type FabPosition = { right: number; bottom: number };

/** A small round button that opens the menu on a tap and moves out of the way on a drag. */
function MenuButton({
  position,
  size,
  onMove,
  onPress,
}: {
  position: FabPosition;
  size: Size;
  onMove: (position: FabPosition) => void;
  onPress: () => void;
}) {
  const start = useRef(position);
  const pan = usePanGesture({
    runOnJS: true,
    maxPointers: 1,
    onActivate: () => {
      start.current = position;
    },
    onUpdate: (event) => {
      // The button is placed from the bottom right, so a drag right or down shrinks the gaps.
      onMove({
        right: clamp(start.current.right - event.translationX, 0, size.width - FAB_SIZE),
        bottom: clamp(start.current.bottom - event.translationY, 0, size.height - FAB_SIZE),
      });
    },
  });
  const tap = useTapGesture({ runOnJS: true, onActivate: () => onPress() });
  // Whichever gesture starts first wins: a short touch is a tap, and a moving touch is a drag.
  // Docs: https://docs.swmansion.com/react-native-gesture-handler/docs/fundamentals/gesture-composition
  const gesture = useCompetingGestures(pan, tap);

  return (
    <GestureDetector gesture={gesture}>
      <View
        accessibilityRole="button"
        accessibilityLabel="Editor menu"
        style={[styles.fab, { right: position.right, bottom: position.bottom }]}
      >
        <JlmrIconEllipsis />
      </View>
    </GestureDetector>
  );
}

/** Opens the menu toward the middle of the screen, so the menu never runs off an edge. */
function menuPosition(fab: FabPosition, size: Size) {
  const horizontal =
    fab.right < size.width / 2 ? { right: fab.right } : { left: size.width - fab.right - FAB_SIZE };
  const vertical =
    fab.bottom < size.height / 2
      ? { bottom: fab.bottom + FAB_SIZE + MENU_GAP }
      : { top: size.height - fab.bottom + MENU_GAP };
  return { ...horizontal, ...vertical };
}

function MenuItem({
  label,
  onPress,
  disabled = false,
  primary = false,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  primary?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      style={[styles.menuItem, primary && styles.menuItemPrimary, disabled && styles.menuItemDisabled]}
    >
      <Text style={primary && styles.menuItemPrimaryText}>{label}</Text>
    </Pressable>
  );
}

function MenuSwitch({ label, value, onChange }: { label: string; value: boolean; onChange: (value: boolean) => void }) {
  return (
    <View style={styles.menuSwitch}>
      <Text>{label}</Text>
      <Switch value={value} onValueChange={onChange} />
    </View>
  );
}

/**
 * Applies a drag to one area. With mirroring on, the area's mirror image across the middle of the
 * page follows the drag. An area that is its own mirror image, such as a full-width top strip, stays
 * centred: dragging one end moves the other end too, and the area cannot move off centre.
 */
function mirrorChange(
  areas: Schema_BlockedArea[],
  index: number,
  next: Schema_BlockedArea,
  edges: Edges,
  mirror: Mirror,
): Schema_BlockedArea[] {
  const old = areas[index];
  if (old === undefined) return areas;
  let changed = next;
  let partnerX = -1;
  let partnerY = -1;
  if (mirror.leftRight) {
    if (sameArea(old, mirrorX(old))) changed = centreX(old, changed, edges.x);
    else partnerX = areas.findIndex((area, at) => at !== index && sameArea(area, mirrorX(old)));
  }
  if (mirror.upDown) {
    if (sameArea(old, mirrorY(old))) changed = centreY(old, changed, edges.y);
    else partnerY = areas.findIndex((area, at) => at !== index && sameArea(area, mirrorY(old)));
  }
  return areas.map((area, at) => {
    if (at === index) return changed;
    if (at === partnerX) return mirrorX(changed);
    if (at === partnerY) return mirrorY(changed);
    return area;
  });
}

function centreX(old: Schema_BlockedArea, next: Schema_BlockedArea, edge: EdgeX): Schema_BlockedArea {
  if (edge === null) return { ...next, left: old.left, width: old.width };
  const left =
    edge === "left" ? Math.min(next.left, (1 - MIN_SIZE) / 2) : 1 - Math.max(next.left + next.width, (1 + MIN_SIZE) / 2);
  return { ...next, left, width: 1 - 2 * left };
}

function centreY(old: Schema_BlockedArea, next: Schema_BlockedArea, edge: EdgeY): Schema_BlockedArea {
  if (edge === null) return { ...next, top: old.top, height: old.height };
  const top =
    edge === "top" ? Math.min(next.top, (1 - MIN_SIZE) / 2) : 1 - Math.max(next.top + next.height, (1 + MIN_SIZE) / 2);
  return { ...next, top, height: 1 - 2 * top };
}

function mirrorX(area: Schema_BlockedArea): Schema_BlockedArea {
  return { ...area, left: 1 - area.left - area.width };
}

function mirrorY(area: Schema_BlockedArea): Schema_BlockedArea {
  return { ...area, top: 1 - area.top - area.height };
}

function sameArea(a: Schema_BlockedArea, b: Schema_BlockedArea) {
  return (
    Math.abs(a.left - b.left) < MIRROR_TOLERANCE &&
    Math.abs(a.top - b.top) < MIRROR_TOLERANCE &&
    Math.abs(a.width - b.width) < MIRROR_TOLERANCE &&
    Math.abs(a.height - b.height) < MIRROR_TOLERANCE
  );
}

/** The area whose middle sits furthest right, selected when the editor opens. */
function rightmostArea(areas: Schema_BlockedArea[]): number | null {
  let best: number | null = null;
  areas.forEach((area, index) => {
    const bestArea = best === null ? undefined : areas[best];
    if (bestArea === undefined || area.left + area.width / 2 > bestArea.left + bestArea.width / 2) best = index;
  });
  return best;
}

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

const styles = StyleSheet.create({
  editor: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(0, 0, 0, 0.25)",
  },
  area: {
    position: "absolute",
    borderWidth: 2,
    borderColor: "rgba(220, 38, 38, 0.9)",
    backgroundColor: "rgba(220, 38, 38, 0.3)",
  },
  areaSelected: {
    borderWidth: 3,
    backgroundColor: "rgba(220, 38, 38, 0.45)",
  },
  handle: {
    position: "absolute",
    width: HANDLE_SIZE,
    height: HANDLE_SIZE,
    borderRadius: HANDLE_SIZE / 2,
    borderWidth: 3,
    borderColor: "#dc2626",
    backgroundColor: "#ffffff",
  },
  fab: {
    position: "absolute",
    width: FAB_SIZE,
    height: FAB_SIZE,
    borderRadius: FAB_SIZE / 2,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255, 255, 255, 0.9)",
    borderWidth: 1,
    borderColor: "#a3a3a3",
  },
  menu: {
    position: "absolute",
    width: 240,
    gap: 6,
    padding: 10,
    borderRadius: 8,
    backgroundColor: "#ffffff",
  },
  menuHint: {
    color: "#737373",
  },
  menuItem: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: "#a3a3a3",
    borderRadius: 6,
  },
  menuItemPrimary: {
    backgroundColor: "#262626",
    borderColor: "#262626",
  },
  menuItemPrimaryText: {
    color: "#ffffff",
  },
  menuItemDisabled: {
    opacity: 0.4,
  },
  menuSwitch: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
});
