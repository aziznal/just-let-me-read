import { type LibraryBook, libraryBook_colors, libraryBook_state } from "@jlmr/shared/modules/library/library-book";
import { BookProgressStates } from "@jlmr/shared/modules/library/types/book-progress-state";
import { CoverStyles } from "@jlmr/shared/modules/library/types/cover-style";
import { CoverTitlePositions } from "@jlmr/shared/modules/library/types/cover-title-position";
import { StyleSheet, Text, View } from "react-native";

import { bookFont_family } from "./book-font";
import { libraryColors } from "./library-colors";
import { useLibraryLook } from "./library-look-context";

/** A cover drawn from the book's title and hue, at a 2:3 ratio. Text scales with `width`. */
export function BookCover({ book, width }: { book: LibraryBook; width: number }) {
  const look = useLibraryLook();
  const colors = libraryBook_colors(book, look);
  const fontSize = Math.max(width * (look.coverStyle === CoverStyles.Minimal ? 0.09 : 0.11), 8);
  const justifyContent =
    look.titlePosition === CoverTitlePositions.Top
      ? "flex-start"
      : look.titlePosition === CoverTitlePositions.Center
        ? "center"
        : "flex-end";
  const title = (
    <Text
      numberOfLines={look.coverStyle === CoverStyles.Minimal ? 3 : 4}
      style={{
        color: look.coverStyle === CoverStyles.Band ? colors.cloth : colors.ink,
        fontFamily: bookFont_family(look.font),
        fontSize,
        lineHeight: fontSize * 1.15,
        fontWeight: look.coverStyle === CoverStyles.Minimal ? "400" : "600",
      }}
    >
      {book.title}
    </Text>
  );

  return (
    <View
      style={[
        styles.cover,
        { width, borderRadius: look.cornerRadius, backgroundColor: colors.cloth, justifyContent, padding: width * 0.09 },
      ]}
    >
      {look.coverStyle === CoverStyles.Cloth && (
        <View style={[styles.clothEdge, { width: width * 0.06, backgroundColor: colors.clothDark }]} />
      )}
      {look.coverStyle === CoverStyles.Frame && (
        <View style={[styles.frame, { borderColor: colors.trim, margin: width * 0.04 }]} pointerEvents="none" />
      )}
      {look.coverStyle === CoverStyles.Band ? (
        <View style={{ backgroundColor: colors.ink, padding: width * 0.06, marginHorizontal: -width * 0.09 }}>{title}</View>
      ) : (
        title
      )}
      {look.showRibbon && libraryBook_state(book) === BookProgressStates.Reading && (
        <View style={[styles.ribbon, { right: width * 0.12, width: width * 0.07, height: width * 0.22 }]} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  cover: {
    aspectRatio: 2 / 3,
    overflow: "hidden",
    elevation: 2,
  },
  clothEdge: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
  },
  frame: {
    ...StyleSheet.absoluteFill,
    borderWidth: 1,
  },
  ribbon: {
    position: "absolute",
    top: 0,
    backgroundColor: libraryColors.ribbon,
  },
});
