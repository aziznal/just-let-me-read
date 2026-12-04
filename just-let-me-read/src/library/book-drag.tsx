import type { LibraryShelf } from "@jlmr/shared/modules/library/library-shelves";
import { libraryShelf_dropTarget } from "@jlmr/shared/modules/library/library-shelves";
import type { Schema_Shelf } from "@jlmr/shared/modules/library/schemas/shelf";
import {
  type ComponentRef,
  createContext,
  type ReactNode,
  type RefObject,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { type StyleProp, StyleSheet, View, type ViewStyle } from "react-native";
import { GestureDetector, useCompetingGestures, usePanGesture, useTapGesture } from "react-native-gesture-handler";
import Animated, { type SharedValue, useAnimatedStyle, useSharedValue } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

import { BookCover } from "./BookCover";
import { libraryColors } from "./library-colors";
import type { LibraryEntry } from "./library-entry";

const constants_bookDrag = {
  // In px. A drag shorter than this counts as a long press, which opens the book's actions.
  SLOP: 12,
  LONG_PRESS_MS: 400,
  // In px: the width of the cover that follows the finger.
  GHOST_WIDTH: 56,
};

type Zone = { target: Schema_Shelf["id"] | null; ref: RefObject<ComponentRef<typeof View> | null> };
type Rect = { key: string; target: Schema_Shelf["id"] | null; top: number; bottom: number; left: number; right: number };
type BookHash = LibraryEntry["book"]["contentHash"];

// Everything a book's gesture needs. The object never changes, so a gesture built from it survives
// the renders a drag causes. A gesture rebuilt mid-drag would cancel the drag.
type BookDrag = {
  register: (key: string, zone: Zone) => () => void;
  open: (hash: BookHash) => void;
  start: (hash: BookHash) => void;
  end: (overKey: string | null, travelled: number) => void;
  cancel: () => void;
  setOverKey: (key: string | null) => void;
  ghost: { x: SharedValue<number>; y: SharedValue<number> };
  origin: SharedValue<{ x: number; y: number }>;
  rects: SharedValue<Rect[]>;
  overKey: SharedValue<string | null>;
};
type BookDragState = { overKey: string | null; draggingHash: string | null };

const BookDragContext = createContext<BookDrag | null>(null);
const BookDragStateContext = createContext<BookDragState>({ overKey: null, draggingHash: null });

/**
 * Lets a reader drag a book onto a shelf. A long press picks the book up, a cover follows the
 * finger, and letting go over a shelf moves the book there. Letting go without moving opens the
 * book's actions instead. Shelves on screen are measured once when the drag starts, so a drag
 * reaches only the shelves in view. "Move to shelf" reaches the others.
 *
 * The finger's moves run on the UI thread: the cover follows the finger and the shelf under it is
 * found there, so a busy JS thread never makes the cover lag. The JS thread hears only when the drag
 * starts, when the shelf under the finger changes, and when the drag ends.
 * Docs: https://docs.swmansion.com/react-native-gesture-handler/docs/gestures/use-pan-gesture
 */
export function BookDragProvider(props: {
  children: ReactNode;
  entries: Map<BookHash, LibraryEntry>;
  onOpen: (entry: LibraryEntry) => void;
  onActions: (entry: LibraryEntry) => void;
  onMove: (entry: LibraryEntry, shelfId: Schema_Shelf["id"] | null) => void;
}) {
  const zones = useRef(new Map<string, Zone>());
  const root = useRef<ComponentRef<typeof View>>(null);
  const dragged = useRef<LibraryEntry | null>(null);
  const handlers = useRef(props);
  const [dragging, setDragging] = useState<LibraryEntry | null>(null);
  const [overKey, setOverKey] = useState<string | null>(null);
  const ghostX = useSharedValue(0);
  const ghostY = useSharedValue(0);
  const origin = useSharedValue({ x: 0, y: 0 });
  const rects = useSharedValue<Rect[]>([]);
  const overKeyShared = useSharedValue<string | null>(null);

  useEffect(() => {
    handlers.current = props;
  });

  const drag = useMemo<BookDrag>(() => {
    const reset = () => {
      dragged.current = null;
      setDragging(null);
      setOverKey(null);
      overKeyShared.set(null);
      rects.set([]);
    };
    return {
      register: (key, zone) => {
        zones.current.set(key, zone);
        return () => {
          zones.current.delete(key);
        };
      },
      open: (hash) => {
        const entry = handlers.current.entries.get(hash);
        if (entry !== undefined) handlers.current.onOpen(entry);
      },
      start: (hash) => {
        const entry = handlers.current.entries.get(hash);
        if (entry === undefined) return;
        dragged.current = entry;
        setDragging(entry);
        const measured: Rect[] = [];
        for (const [key, zone] of zones.current) {
          zone.ref.current?.measureInWindow((left, top, width, height) => {
            measured.push({ key, target: zone.target, left, top, right: left + width, bottom: top + height });
            rects.set([...measured]);
          });
        }
      },
      end: (key, travelled) => {
        const entry = dragged.current;
        const target = rects.get().find((rect) => rect.key === key) ?? null;
        reset();
        if (entry === null) return;
        if (travelled < constants_bookDrag.SLOP) handlers.current.onActions(entry);
        // A drop on the book's own shelf still counts: it takes the book off "Recently read".
        else if (target !== null) handlers.current.onMove(entry, target.target);
      },
      cancel: () => {
        if (dragged.current !== null) reset();
      },
      setOverKey,
      ghost: { x: ghostX, y: ghostY },
      origin,
      rects,
      overKey: overKeyShared,
    };
  }, [ghostX, ghostY, origin, rects, overKeyShared]);

  const state = useMemo(() => ({ overKey, draggingHash: dragging?.book.contentHash ?? null }), [overKey, dragging]);
  const ghostStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: ghostX.get() }, { translateY: ghostY.get() }, { rotate: "-4deg" }],
  }));

  return (
    <BookDragContext.Provider value={drag}>
      <BookDragStateContext.Provider value={state}>
        <View
          ref={root}
          style={styles.root}
          collapsable={false}
          onLayout={() => root.current?.measureInWindow((x, y) => origin.set({ x, y }))}
        >
          {props.children}
          {dragging !== null && (
            <Animated.View pointerEvents="none" style={[styles.ghost, ghostStyle]}>
              <BookCover book={dragging.book} width={constants_bookDrag.GHOST_WIDTH} />
            </Animated.View>
          )}
        </View>
      </BookDragStateContext.Provider>
    </BookDragContext.Provider>
  );
}

/**
 * Wraps one book: a tap opens it, a long press picks it up. Outside a drag provider, as in the look
 * screen's preview, the book is drawn with no touch handling.
 */
export function DraggableBook({ entry, children, style }: { entry: LibraryEntry; children: ReactNode; style?: ViewStyle }) {
  const drag = useContext(BookDragContext);
  const { draggingHash } = useContext(BookDragStateContext);
  const hash = entry.book.contentHash;
  const body = <View style={[style, draggingHash === hash && styles.picked]}>{children}</View>;
  if (drag === null) return body;
  return (
    <BookGestures drag={drag} hash={hash}>
      {body}
    </BookGestures>
  );
}

function BookGestures({ drag, hash, children }: { drag: BookDrag; hash: BookHash; children: ReactNode }) {
  // A worklet copies what it captures to the UI thread, so each JS function is captured on its own
  // and called back through scheduleOnRN.
  const { open, start, end, cancel, setOverKey, ghost, origin, rects, overKey } = drag;

  const place = (x: number, y: number) => {
    "worklet";
    const at = origin.get();
    ghost.x.set(x - at.x - constants_bookDrag.GHOST_WIDTH / 2);
    ghost.y.set(y - at.y - constants_bookDrag.GHOST_WIDTH * 1.5);
  };

  const pan = usePanGesture({
    activateAfterLongPress: constants_bookDrag.LONG_PRESS_MS,
    onActivate: (event) => {
      "worklet";
      place(event.absoluteX, event.absoluteY);
      scheduleOnRN(start, hash);
    },
    onUpdate: (event) => {
      "worklet";
      place(event.absoluteX, event.absoluteY);
      const x = event.absoluteX;
      const y = event.absoluteY;
      const hit = rects.get().find((rect) => x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom);
      const key = hit === undefined ? null : hit.key;
      if (key === overKey.get()) return;
      overKey.set(key);
      scheduleOnRN(setOverKey, key);
    },
    onDeactivate: (event) => {
      "worklet";
      if (event.canceled) return;
      scheduleOnRN(end, overKey.get(), Math.hypot(event.translationX, event.translationY));
    },
    onFinalize: () => {
      "worklet";
      scheduleOnRN(cancel);
    },
  });
  const tap = useTapGesture({
    onActivate: () => {
      "worklet";
      scheduleOnRN(open, hash);
    },
  });
  const gestures = useCompetingGestures(pan, tap);

  return <GestureDetector gesture={gestures}>{children}</GestureDetector>;
}

/**
 * Marks the area of one shelf as a drop target, and outlines the area while a book hovers over it.
 * "Recently read" and "New books" take no drops, because the app fills them.
 */
export function ShelfDropZone({
  zoneKey,
  shelf,
  children,
  style,
}: {
  zoneKey: string;
  shelf: LibraryShelf;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const drag = useContext(BookDragContext);
  const { overKey } = useContext(BookDragStateContext);
  const ref = useRef<ComponentRef<typeof View>>(null);
  const target = libraryShelf_dropTarget(shelf);
  const register = drag?.register;

  useEffect(() => {
    if (register === undefined || target === undefined) return;
    return register(zoneKey, { target, ref });
  }, [register, zoneKey, target]);

  return (
    <View ref={ref} collapsable={false} style={[style, overKey === zoneKey && styles.over]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  ghost: {
    position: "absolute",
    left: 0,
    top: 0,
    elevation: 12,
  },
  picked: {
    opacity: 0.3,
  },
  over: {
    borderRadius: 6,
    backgroundColor: libraryColors.accentSoft,
  },
});
