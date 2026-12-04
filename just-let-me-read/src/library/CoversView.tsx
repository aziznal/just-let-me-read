import { type LibraryBook, libraryBook_progress, libraryBook_state } from "@jlmr/shared/modules/library/library-book";
import { BookProgressStates } from "@jlmr/shared/modules/library/types/book-progress-state";
import { LibraryShelfKinds } from "@jlmr/shared/modules/library/types/library-shelf-kind";
import { useMemo, useState } from "react";
import { FlatList, ScrollView, StyleSheet, Text, View } from "react-native";

import { JlmrIconCheck } from "@/lib/design-tokens/icons/JlmrIconCheck";

import { DraggableBook, ShelfDropZone } from "./book-drag";
import { BookCover } from "./BookCover";
import { BookProgressBar } from "./BookProgressBar";
import { libraryColors } from "./library-colors";
import type { LibraryViewProps } from "./library-view-props";
import { ShelfTitle } from "./ShelfTitle";
import { jlmrText } from "@/lib/design-tokens/text";

const constants_coversView = {
  // In px: the screen margin, the gap between covers, the narrowest grid cover, and a cover on the recent row.
  SIDE: 16,
  GAP: 14,
  MIN_COVER: 96,
  RECENT_COVER: 132,
};

type CoverRow =
  | { kind: "title"; key: string; shelf: LibraryViewProps["shelves"][number] }
  | { kind: "recent"; key: string; books: LibraryBook[] }
  | { kind: "grid"; key: string; shelf: LibraryViewProps["shelves"][number]; books: LibraryBook[] }
  | { kind: "empty"; key: string; shelf: LibraryViewProps["shelves"][number] };

/** The library as covers: "Recently read" as a sideways row, every other shelf as a grid. */
export function CoversView(props: LibraryViewProps) {
  const [width, setWidth] = useState(0);
  const columns = Math.max(Math.floor((width - 2 * constants_coversView.SIDE + constants_coversView.GAP) / (constants_coversView.MIN_COVER + constants_coversView.GAP)), 2);
  const coverWidth = (width - 2 * constants_coversView.SIDE - (columns - 1) * constants_coversView.GAP) / columns;
  const rows = useMemo(() => {
    const result: CoverRow[] = [];
    for (const shelf of props.shelves) {
      result.push({ kind: "title", key: `title-${shelf.key}`, shelf });
      if (shelf.books.length === 0) result.push({ kind: "empty", key: `empty-${shelf.key}`, shelf });
      else if (shelf.kind === LibraryShelfKinds.Recent) result.push({ kind: "recent", key: "recent", books: shelf.books });
      else {
        for (let start = 0; start < shelf.books.length; start += columns) {
          result.push({ kind: "grid", key: `grid-${shelf.key}-${start}`, shelf, books: shelf.books.slice(start, start + columns) });
        }
      }
    }
    return result;
  }, [props.shelves, columns]);

  return (
    <FlatList
      data={width === 0 ? [] : rows}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      keyExtractor={(row) => row.key}
      refreshControl={props.refreshControl}
      contentContainerStyle={{ paddingBottom: props.bottomPadding }}
      renderItem={({ item }) => {
        switch (item.kind) {
          case "title":
            return (
              <ShelfDropZone zoneKey={item.key} shelf={item.shelf}>
                <ShelfTitle shelf={item.shelf} onEditShelves={props.onEditShelves} />
              </ShelfDropZone>
            );
          case "empty":
            return (
              <ShelfDropZone zoneKey={item.key} shelf={item.shelf}>
                <Text style={styles.empty}>This shelf is empty. Drag a book here, or use “Move to shelf”.</Text>
              </ShelfDropZone>
            );
          case "recent":
            return (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.recent}>
                {item.books.map((book) => {
                  const entry = props.entries.get(book.contentHash);
                  if (entry === undefined) return null;
                  return (
                    <DraggableBook key={book.contentHash} entry={entry} style={{ width: constants_coversView.RECENT_COVER }}>
                      <BookCover book={book} width={constants_coversView.RECENT_COVER} />
                      <View style={styles.recentProgress}>
                        <BookProgressBar value={libraryBook_progress(book) ?? 0} />
                      </View>
                      <Text style={styles.title} numberOfLines={1}>
                        {book.title}
                      </Text>
                      <Text style={styles.status} numberOfLines={1}>
                        {props.statusOf(entry)}
                      </Text>
                    </DraggableBook>
                  );
                })}
              </ScrollView>
            );
          case "grid":
            return (
              <ShelfDropZone zoneKey={item.key} shelf={item.shelf} style={styles.grid}>
                {item.books.map((book) => {
                  const entry = props.entries.get(book.contentHash);
                  if (entry === undefined) return null;
                  return (
                    <DraggableBook key={book.contentHash} entry={entry} style={{ width: coverWidth, opacity: entry.local === null ? 0.6 : 1 }}>
                      <View>
                        <BookCover book={book} width={coverWidth} />
                        {libraryBook_state(book) === BookProgressStates.Finished && (
                          <View style={styles.finished}>
                            <JlmrIconCheck size="small" color="accentFg" />
                          </View>
                        )}
                      </View>
                      <Text style={styles.title} numberOfLines={2}>
                        {book.title}
                      </Text>
                    </DraggableBook>
                  );
                })}
              </ShelfDropZone>
            );
        }
      }}
    />
  );
}

const styles = StyleSheet.create({
  recent: {
    gap: 18,
    paddingHorizontal: constants_coversView.SIDE,
    paddingBottom: 8,
  },
  recentProgress: {
    marginTop: 8,
  },
  grid: {
    flexDirection: "row",
    gap: constants_coversView.GAP,
    paddingHorizontal: constants_coversView.SIDE,
    paddingBottom: 18,
  },
  title: {
    marginTop: 6,
    ...jlmrText.small,
    color: libraryColors.foreground,
  },
  status: {
    ...jlmrText.small,
    color: libraryColors.muted,
  },
  finished: {
    position: "absolute",
    right: 6,
    bottom: 6,
    width: 22,
    height: 22,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 11,
    backgroundColor: libraryColors.accent,
  },
  empty: {
    paddingHorizontal: constants_coversView.SIDE,
    color: libraryColors.muted,
    ...jlmrText.small,
  },
});
