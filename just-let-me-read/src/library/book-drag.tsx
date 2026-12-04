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
import { Animated, type StyleProp, StyleSheet, View, type ViewStyle } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";

import { BookCover } from "./BookCover";
import { libraryColors } from "./library-colors";
import type { LibraryEntry } from "./library-entry";

// A drag shorter than this counts as a long press, which opens the book's actions.
const DRAG_SLOP = 12;
const LONG_PRESS_MS = 400;
const GHOST_WIDTH = 56;

type Zone = { target: Schema_Shelf["id"] | null; ref: RefObject<ComponentRef<typeof View> | null> };
type Rect = { key: string; target: Schema_Shelf["id"] | null; top: number; bottom: number; left: number; right: number };

type BookDragActions = {
  register: (key: string, zone: Zone) => () => void;
  open: (hash: LibraryEntry["book"]["contentHash"]) => void;
  start: (hash: LibraryEntry["book"]["contentHash"], x: number, y: number) => void;
  move: (x: number, y: number) => void;
  end: (x: number, y: number, travelled: number) => void;
  cancel: () => void;
};
type BookDragState = { overKey: string | null; draggingHash: string | null };

// Two contexts: the actions never change, so a gesture built from them survives the renders a drag
// causes. A gesture rebuilt mid-drag would cancel the drag.
const BookDragActionsContext = createContext<BookDragActions | null>(null);
const BookDragStateContext = createContext<BookDragState>({ overKey: null, draggingHash: null });

/**
 * Lets a reader drag a book onto a shelf. A long press picks the book up, a cover follows the
 * finger, and letting go over a shelf moves the book there. Letting go without moving opens the
 * book's actions instead. Shelves on screen are measured once when the drag starts, so a drag
 * reaches only the shelves in view. "Move to shelf" reaches the others.
 * Docs: https://docs.swmansion.com/react-native-gesture-handler/docs/gestures/pan-gesture
 */
export function BookDragProvider(props: {
  children: ReactNode;
  entries: Map<LibraryEntry["book"]["contentHash"], LibraryEntry>;
  onOpen: (entry: LibraryEntry) => void;
  onActions: (entry: LibraryEntry) => void;
  onMove: (entry: LibraryEntry, shelfId: Schema_Shelf["id"] | null) => void;
}) {
  const zones = useRef(new Map<string, Zone>());
  const rects = useRef<Rect[]>([]);
  const root = useRef<ComponentRef<typeof View>>(null);
  const origin = useRef({ x: 0, y: 0 });
  const [ghost] = useState(() => new Animated.ValueXY());
  const dragged = useRef<LibraryEntry | null>(null);
  const over = useRef<Rect | null>(null);
  const handlers = useRef(props);
  const [dragging, setDragging] = useState<LibraryEntry | null>(null);
  const [overKey, setOverKey] = useState<string | null>(null);

  useEffect(() => {
    handlers.current = props;
  });

  const actions = useMemo<BookDragActions>(() => {
    const hit = (x: number, y: number) =>
      rects.current.find((rect) => x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom) ?? null;
    const place = (x: number, y: number) =>
      ghost.setValue({ x: x - origin.current.x - GHOST_WIDTH / 2, y: y - origin.current.y - GHOST_WIDTH * 1.5 });
    const reset = () => {
      dragged.current = null;
      over.current = null;
      setDragging(null);
      setOverKey(null);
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
      start: (hash, x, y) => {
        const entry = handlers.current.entries.get(hash);
        if (entry === undefined) return;
        dragged.current = entry;
        setDragging(entry);
        rects.current = [];
        root.current?.measureInWindow((left, top) => {
          origin.current = { x: left, y: top };
          place(x, y);
        });
        for (const [key, zone] of zones.current) {
          zone.ref.current?.measureInWindow((left, top, width, height) => {
            rects.current.push({ key, target: zone.target, left, top, right: left + width, bottom: top + height });
          });
        }
      },
      move: (x, y) => {
        place(x, y);
        const next = hit(x, y);
        if (next?.key === over.current?.key) return;
        over.current = next;
        setOverKey(next?.key ?? null);
      },
      end: (x, y, travelled) => {
        const entry = dragged.current;
        const target = hit(x, y);
        reset();
        if (entry === null) return;
        if (travelled < DRAG_SLOP) handlers.current.onActions(entry);
        // A drop on the book's own shelf still counts: it takes the book off "Recently read".
        else if (target !== null) handlers.current.onMove(entry, target.target);
      },
      cancel: () => {
        if (dragged.current !== null) reset();
      },
    };
  }, [ghost]);

  const state = useMemo(() => ({ overKey, draggingHash: dragging?.book.contentHash ?? null }), [overKey, dragging]);

  return (
    <BookDragActionsContext.Provider value={actions}>
      <BookDragStateContext.Provider value={state}>
        <View ref={root} style={styles.root} collapsable={false}>
          {props.children}
          {dragging !== null && (
            <Animated.View
              pointerEvents="none"
              style={[styles.ghost, { transform: [...ghost.getTranslateTransform(), { rotate: "-4deg" }] }]}
            >
              <BookCover book={dragging.book} width={GHOST_WIDTH} />
            </Animated.View>
          )}
        </View>
      </BookDragStateContext.Provider>
    </BookDragActionsContext.Provider>
  );
}

/**
 * Wraps one book: a tap opens it, a long press picks it up. Outside a drag provider, as in the look
 * screen's preview, the book is drawn with no touch handling.
 */
export function DraggableBook({ entry, children, style }: { entry: LibraryEntry; children: ReactNode; style?: ViewStyle }) {
  const actions = useContext(BookDragActionsContext);
  const { draggingHash } = useContext(BookDragStateContext);
  const hash = entry.book.contentHash;
  const gesture = useMemo(() => {
    if (actions === null) return null;
    const pan = Gesture.Pan()
      .runOnJS(true)
      .activateAfterLongPress(LONG_PRESS_MS)
      .onStart((event) => actions.start(hash, event.absoluteX, event.absoluteY))
      .onUpdate((event) => actions.move(event.absoluteX, event.absoluteY))
      .onEnd((event) => actions.end(event.absoluteX, event.absoluteY, Math.hypot(event.translationX, event.translationY)))
      .onFinalize(() => actions.cancel());
    const tap = Gesture.Tap()
      .runOnJS(true)
      .onEnd((_event, success) => {
        if (success) actions.open(hash);
      });
    return Gesture.Race(pan, tap);
  }, [actions, hash]);

  const body = <View style={[style, draggingHash === hash && styles.picked]}>{children}</View>;
  if (gesture === null) return body;
  return <GestureDetector gesture={gesture}>{body}</GestureDetector>;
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
  const actions = useContext(BookDragActionsContext);
  const { overKey } = useContext(BookDragStateContext);
  const ref = useRef<ComponentRef<typeof View>>(null);
  const target = libraryShelf_dropTarget(shelf);
  const register = actions?.register;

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
