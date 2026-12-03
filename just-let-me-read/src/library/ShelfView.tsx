import { type LibraryBook, libraryBook_spineSize } from "@jlmr/shared/modules/library/library-book";
import type { Schema_LibraryLook } from "@jlmr/shared/modules/library/schemas/library-look";
import { useMemo, useState } from "react";
import { FlatList, StyleSheet, Text, View } from "react-native";

import { DraggableBook, ShelfDropZone } from "./book-drag";
import { BookSpine } from "./BookSpine";
import { libraryColors } from "./library-colors";
import { useLibraryLook } from "./library-look-context";
import type { LibraryViewProps } from "./library-view-props";
import { ShelfTitle } from "./ShelfTitle";

const FRAME = 10;
const BOARD_PADDING = 10;
const GAP = 2;
const SIDE = 12;

type ShelfRow =
  | { kind: "title"; key: string; shelf: LibraryViewProps["shelves"][number] }
  | { kind: "board"; key: string; shelf: LibraryViewProps["shelves"][number]; books: LibraryBook[]; first: boolean };

/** Packs spines into boards as wide as the bookcase, the way books fill a real shelf. */
function shelfView_rows(shelves: LibraryViewProps["shelves"], width: number, look: Schema_LibraryLook): ShelfRow[] {
  const room = width - 2 * SIDE - 2 * FRAME - 2 * BOARD_PADDING;
  const rows: ShelfRow[] = [];
  for (const shelf of shelves) {
    rows.push({ kind: "title", key: `title-${shelf.key}`, shelf });
    let board: LibraryBook[] = [];
    let used = 0;
    let first = true;
    const push = () => {
      rows.push({ kind: "board", key: `board-${shelf.key}-${rows.length}`, shelf, books: board, first });
      first = false;
      board = [];
      used = 0;
    };
    for (const book of shelf.books) {
      const spine = libraryBook_spineSize(book, look).width + GAP;
      if (board.length > 0 && used + spine > room) push();
      board.push(book);
      used += spine;
    }
    // An empty shelf still shows one board, so a new shelf is visible before it holds a book.
    if (board.length > 0 || first) push();
  }
  return rows;
}

/**
 * The library as a bookcase. Each board is one row of a FlatList, so a large library only draws
 * the boards on screen. Boards are packed again only when the width, the books or the look change.
 */
export function ShelfView(props: LibraryViewProps) {
  const look = useLibraryLook();
  const [width, setWidth] = useState(0);
  const rows = useMemo(() => (width === 0 ? [] : shelfView_rows(props.shelves, width, look)), [props.shelves, width, look]);
  const boardHeight = 230 * look.bookScale;

  return (
    <FlatList
      data={rows}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      keyExtractor={(row) => row.key}
      refreshControl={props.refreshControl}
      contentContainerStyle={{ paddingBottom: props.bottomPadding }}
      renderItem={({ item }) =>
        item.kind === "title" ? (
          <ShelfDropZone zoneKey={item.key} shelf={item.shelf}>
            <ShelfTitle shelf={item.shelf} onEditShelves={props.onEditShelves} />
          </ShelfDropZone>
        ) : (
          <ShelfDropZone zoneKey={item.key} shelf={item.shelf} style={[styles.case, item.first && styles.caseTop]}>
            <View style={[styles.books, { minHeight: boardHeight }]}>
              {item.books.length === 0 && <Text style={styles.empty}>This shelf is empty.</Text>}
              {item.books.map((book) => {
                const entry = props.entries.get(book.contentHash);
                if (entry === undefined) return null;
                return (
                  <DraggableBook key={book.contentHash} entry={entry} style={{ opacity: entry.local === null ? 0.55 : 1 }}>
                    <View accessible accessibilityRole="button" accessibilityLabel={`${book.title}. ${props.statusOf(entry)}`}>
                      <BookSpine book={book} />
                    </View>
                  </DraggableBook>
                );
              })}
            </View>
            <View style={styles.board}>
              <View style={styles.boardEdge} />
            </View>
          </ShelfDropZone>
        )
      }
    />
  );
}

const styles = StyleSheet.create({
  case: {
    marginHorizontal: SIDE,
    borderLeftWidth: FRAME,
    borderRightWidth: FRAME,
    borderColor: libraryColors.woodDark,
    backgroundColor: libraryColors.shelfBack,
  },
  caseTop: {
    borderTopWidth: FRAME,
    borderTopLeftRadius: 6,
    borderTopRightRadius: 6,
  },
  books: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: GAP,
    paddingHorizontal: BOARD_PADDING,
    paddingTop: 18,
  },
  empty: {
    alignSelf: "center",
    color: libraryColors.muted,
    fontSize: 13,
  },
  board: {
    height: 12,
    backgroundColor: libraryColors.wood,
    elevation: 3,
  },
  boardEdge: {
    height: 1,
    backgroundColor: libraryColors.woodLight,
  },
});
