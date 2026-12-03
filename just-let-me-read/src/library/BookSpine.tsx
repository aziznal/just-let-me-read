import {
  type LibraryBook,
  libraryBook_colors,
  libraryBook_spineSize,
  libraryBook_state,
} from "@jlmr/shared/modules/library/library-book";
import { BookProgressStates } from "@jlmr/shared/modules/library/types/book-progress-state";
import { CoverStyles } from "@jlmr/shared/modules/library/types/cover-style";
import { SpineTitleDirections } from "@jlmr/shared/modules/library/types/spine-title-direction";
import { StyleSheet, Text, View } from "react-native";

import { bookFont_family } from "./book-font";
import { libraryColors } from "./library-colors";
import { useLibraryLook } from "./library-look-context";

/**
 * One book standing on the shelf, spine out. React Native has no vertical writing, so the title is
 * a box as long as the spine is tall, turned a quarter turn around its center. The title wraps onto
 * up to 3 lines when the spine is thick enough, and ends in "…".
 */
export function BookSpine({ book }: { book: LibraryBook }) {
  const look = useLibraryLook();
  const colors = libraryBook_colors(book, look);
  const { width, height } = libraryBook_spineSize(book, look);
  const fontSize = Math.min(Math.max(width * 0.34, 8), 14);
  const lines = Math.min(Math.max(Math.floor((width - 6) / (fontSize * 1.2)), 1), 3);
  const titleLength = height * 0.72;
  const label = look.coverStyle === CoverStyles.Band;
  const state = libraryBook_state(book);

  return (
    <View style={[styles.spine, { width, height, backgroundColor: colors.cloth, borderColor: colors.clothDark }]}>
      {(look.coverStyle === CoverStyles.Cloth || look.coverStyle === CoverStyles.Frame) && (
        <>
          <View style={[styles.band, { top: height * 0.07, borderColor: colors.trim }]} />
          <View style={[styles.band, { bottom: height * 0.07, borderColor: colors.trim }]} />
        </>
      )}
      <View
        style={[
          styles.titleBox,
          {
            width: titleLength,
            height: width - 4,
            left: (width - titleLength) / 2,
            top: (height - (width - 4)) / 2,
            transform: [{ rotate: look.spineTitleDirection === SpineTitleDirections.Down ? "90deg" : "-90deg" }],
          },
        ]}
      >
        <Text
          numberOfLines={lines}
          ellipsizeMode="tail"
          style={[
            styles.title,
            {
              color: label ? colors.cloth : colors.ink,
              backgroundColor: label ? colors.ink : undefined,
              fontFamily: bookFont_family(look.font),
              fontSize,
              lineHeight: fontSize * 1.15,
            },
          ]}
        >
          {book.title}
        </Text>
      </View>
      {look.showRibbon && state === BookProgressStates.Reading && (
        <View style={[styles.ribbon, { width: Math.max(width * 0.22, 4), height: height * 0.12 }]} />
      )}
      {state === BookProgressStates.Finished && <Text style={[styles.finished, { color: colors.trim }]}>✓</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  spine: {
    borderRadius: 2,
    borderLeftWidth: 2,
    borderRightWidth: 2,
    overflow: "hidden",
  },
  band: {
    position: "absolute",
    left: 0,
    right: 0,
    height: 3,
    borderTopWidth: 1,
    borderBottomWidth: 1,
  },
  titleBox: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    textAlign: "center",
    paddingHorizontal: 4,
    borderRadius: 2,
    fontWeight: "600",
  },
  ribbon: {
    position: "absolute",
    top: 0,
    right: 3,
    backgroundColor: libraryColors.ribbon,
  },
  finished: {
    position: "absolute",
    bottom: 4,
    alignSelf: "center",
    fontSize: 10,
  },
});
