import { type LibraryBook, libraryBook_progress } from "@jlmr/shared/modules/library/library-book";
import { LibraryShelfKinds } from "@jlmr/shared/modules/library/types/library-shelf-kind";
import { useMemo, useState } from "react";
import { FlatList, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

import { BookCover } from "./BookCover";
import { BookProgressBar } from "./BookProgressBar";
import { libraryColors } from "./library-colors";
import type { LibraryEntry } from "./library-entry";
import type { LibraryViewProps } from "./library-view-props";
import { ShelfTitle } from "./ShelfTitle";

const SIDE = 16;
const GAP = 14;
const MIN_COVER = 96;
const RECENT_COVER = 132;

type CoverRow =
  | { kind: "title"; key: string; shelf: LibraryViewProps["shelves"][number] }
  | { kind: "recent"; key: string; books: LibraryBook[] }
  | { kind: "grid"; key: string; books: LibraryBook[] }
  | { kind: "empty"; key: string };

/** The library as covers: "Recently read" as a sideways row, every other shelf as a grid. */
export function CoversView(props: LibraryViewProps) {
  const [width, setWidth] = useState(0);
  const columns = Math.max(Math.floor((width - 2 * SIDE + GAP) / (MIN_COVER + GAP)), 2);
  const coverWidth = (width - 2 * SIDE - (columns - 1) * GAP) / columns;
  const rows = useMemo(() => {
    const result: CoverRow[] = [];
    for (const shelf of props.shelves) {
      result.push({ kind: "title", key: `title-${shelf.key}`, shelf });
      if (shelf.books.length === 0) result.push({ kind: "empty", key: `empty-${shelf.key}` });
      else if (shelf.kind === LibraryShelfKinds.Recent) result.push({ kind: "recent", key: "recent", books: shelf.books });
      else {
        for (let start = 0; start < shelf.books.length; start += columns) {
          result.push({ kind: "grid", key: `grid-${shelf.key}-${start}`, books: shelf.books.slice(start, start + columns) });
        }
      }
    }
    return result;
  }, [props.shelves, columns]);

  const press = (entry: LibraryEntry) => ({
    onPress: () => props.onOpen(entry),
    onLongPress: () => props.onActions(entry),
  });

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
            return <ShelfTitle shelf={item.shelf} />;
          case "empty":
            return <Text style={styles.empty}>This shelf is empty.</Text>;
          case "recent":
            return (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.recent}>
                {item.books.map((book) => {
                  const entry = props.entries.get(book.contentHash);
                  if (entry === undefined) return null;
                  return (
                    <Pressable key={book.contentHash} accessibilityRole="button" style={{ width: RECENT_COVER }} {...press(entry)}>
                      <BookCover book={book} width={RECENT_COVER} />
                      <View style={styles.recentProgress}>
                        <BookProgressBar value={libraryBook_progress(book) ?? 0} />
                      </View>
                      <Text style={styles.title} numberOfLines={1}>
                        {book.title}
                      </Text>
                      <Text style={styles.status} numberOfLines={1}>
                        {props.statusOf(entry)}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            );
          case "grid":
            return (
              <View style={styles.grid}>
                {item.books.map((book) => {
                  const entry = props.entries.get(book.contentHash);
                  if (entry === undefined) return null;
                  return (
                    <Pressable
                      key={book.contentHash}
                      accessibilityRole="button"
                      accessibilityLabel={`${book.title}. ${props.statusOf(entry)}`}
                      style={{ width: coverWidth, opacity: entry.local === null ? 0.6 : 1 }}
                      {...press(entry)}
                    >
                      <BookCover book={book} width={coverWidth} />
                      <Text style={styles.title} numberOfLines={2}>
                        {book.title}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            );
        }
      }}
    />
  );
}

const styles = StyleSheet.create({
  recent: {
    gap: 18,
    paddingHorizontal: SIDE,
    paddingBottom: 8,
  },
  recentProgress: {
    marginTop: 8,
  },
  grid: {
    flexDirection: "row",
    gap: GAP,
    paddingHorizontal: SIDE,
    paddingBottom: 18,
  },
  title: {
    marginTop: 6,
    fontSize: 13,
    lineHeight: 17,
    color: libraryColors.foreground,
  },
  status: {
    fontSize: 12,
    color: libraryColors.muted,
  },
  empty: {
    paddingHorizontal: SIDE,
    color: libraryColors.muted,
    fontSize: 13,
  },
});
