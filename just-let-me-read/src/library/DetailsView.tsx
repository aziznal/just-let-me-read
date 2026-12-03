import { libraryBook_progress, libraryBook_state } from "@jlmr/shared/modules/library/library-book";
import { BookProgressStates } from "@jlmr/shared/modules/library/types/book-progress-state";
import { Pressable, SectionList, StyleSheet, Text, View } from "react-native";

import { JlmrIconEllipsis } from "@/lib/design-tokens/icons/JlmrIconEllipsis";

import { BookCover } from "./BookCover";
import { BookProgressBar } from "./BookProgressBar";
import { libraryColors } from "./library-colors";
import type { LibraryViewProps } from "./library-view-props";
import { ShelfTitle } from "./ShelfTitle";

/**
 * The library as a list under each shelf. On a phone the web's three panes do not fit side by side,
 * so the shelf list becomes section headers and the book details become the actions sheet.
 */
export function DetailsView(props: LibraryViewProps) {
  return (
    <SectionList
      sections={props.shelves.map((shelf) => ({ shelf, key: shelf.key, data: shelf.books }))}
      keyExtractor={(book) => book.contentHash}
      refreshControl={props.refreshControl}
      stickySectionHeadersEnabled={false}
      contentContainerStyle={{ paddingBottom: props.bottomPadding }}
      renderSectionHeader={({ section }) => <ShelfTitle shelf={section.shelf} />}
      renderSectionFooter={({ section }) =>
        section.data.length === 0 ? <Text style={styles.empty}>This shelf is empty.</Text> : null
      }
      renderItem={({ item: book }) => {
        const entry = props.entries.get(book.contentHash);
        if (entry === undefined) return null;
        return (
          <Pressable
            accessibilityRole="button"
            onPress={() => props.onOpen(entry)}
            onLongPress={() => props.onActions(entry)}
            style={({ pressed }) => [styles.row, pressed && styles.pressed, entry.local === null && styles.dimmed]}
          >
            <BookCover book={book} width={44} />
            <View style={styles.text}>
              <Text style={styles.title} numberOfLines={2}>
                {book.title}
              </Text>
              <Text style={styles.status} numberOfLines={1}>
                {props.statusOf(entry)}
              </Text>
              {libraryBook_state(book) === BookProgressStates.Reading && (
                <View style={styles.progress}>
                  <BookProgressBar value={libraryBook_progress(book) ?? 0} />
                </View>
              )}
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`More actions for ${book.title}`}
              hitSlop={12}
              onPress={() => props.onActions(entry)}
              style={styles.more}
            >
              <JlmrIconEllipsis />
            </Pressable>
          </Pressable>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  pressed: {
    backgroundColor: libraryColors.surface,
  },
  dimmed: {
    opacity: 0.6,
  },
  text: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },
  title: {
    fontSize: 15,
    fontWeight: "600",
    color: libraryColors.foreground,
  },
  status: {
    fontSize: 13,
    color: libraryColors.muted,
  },
  progress: {
    marginTop: 4,
    width: 140,
  },
  more: {
    padding: 4,
  },
  empty: {
    paddingHorizontal: 16,
    color: libraryColors.muted,
    fontSize: 13,
  },
});
