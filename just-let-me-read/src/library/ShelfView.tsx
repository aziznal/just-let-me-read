import { constants_libraryShelf } from "@jlmr/shared/modules/library/constants";
import type { LibraryBook } from "@jlmr/shared/modules/library/library-book";
import { libraryShelf_packBoards } from "@jlmr/shared/modules/library/library-shelves";
import type { Schema_LibraryLook } from "@jlmr/shared/modules/library/schemas/library-look";
import { useMemo, useState } from "react";
import { FlatList, StyleSheet, Text, View } from "react-native";

import { DraggableBook, ShelfDropZone } from "./book-drag";
import { BookSpine } from "./BookSpine";
import { libraryColors } from "./library-colors";
import { useLibraryLook } from "./library-look-context";
import type { LibraryViewProps } from "./library-view-props";
import { ShelfTitle } from "./ShelfTitle";
import { jlmrText } from "@/lib/design-tokens/text";

const constants_shelfView = {
  // In px: the screen margin, the bookcase frame, and the inner padding of a board.
  SIDE: 12,
  FRAME: 10,
  BOARD_PADDING: 10,
};

type ShelfRow =
  | { kind: "title"; key: string; shelf: LibraryViewProps["shelves"][number] }
  | { kind: "board"; key: string; shelf: LibraryViewProps["shelves"][number]; books: LibraryBook[]; first: boolean };

/** One title row per shelf, then the shelf's boards. An empty shelf still gets one board, so a new shelf shows. */
function shelfView_rows(shelves: LibraryViewProps["shelves"], width: number, look: Schema_LibraryLook): ShelfRow[] {
  const room = width - 2 * (constants_shelfView.SIDE + constants_shelfView.FRAME + constants_shelfView.BOARD_PADDING);
  return shelves.flatMap((shelf): ShelfRow[] => {
    const boards = libraryShelf_packBoards(shelf.books, room, look);
    return [
      { kind: "title", key: `title-${shelf.key}`, shelf },
      ...(boards.length === 0 ? [[]] : boards).map((books, index) => ({
        kind: "board" as const,
        key: `board-${shelf.key}-${index}`,
        shelf,
        books,
        first: index === 0,
      })),
    ];
  });
}

/**
 * The library as a bookcase. Each board is one row of a FlatList, so a large library only draws
 * the boards on screen. Boards are packed again only when the width, the books or the look change.
 */
export function ShelfView(props: LibraryViewProps) {
  const look = useLibraryLook();
  const [width, setWidth] = useState(0);
  const rows = useMemo(() => (width === 0 ? [] : shelfView_rows(props.shelves, width, look)), [props.shelves, width, look]);
  const boardHeight = constants_libraryShelf.BOARD_HEIGHT * look.bookScale;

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
    marginHorizontal: constants_shelfView.SIDE,
    borderLeftWidth: constants_shelfView.FRAME,
    borderRightWidth: constants_shelfView.FRAME,
    borderColor: libraryColors.woodDark,
    backgroundColor: libraryColors.shelfBack,
  },
  caseTop: {
    borderTopWidth: constants_shelfView.FRAME,
    borderTopLeftRadius: 6,
    borderTopRightRadius: 6,
  },
  books: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: constants_libraryShelf.SPINE_GAP,
    paddingHorizontal: constants_shelfView.BOARD_PADDING,
    paddingTop: 18,
  },
  empty: {
    alignSelf: "center",
    color: libraryColors.muted,
    ...jlmrText.small,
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
