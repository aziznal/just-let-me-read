import { Image } from "expo-image";
import { useEffect, useState } from "react";
import { FlatList, PixelRatio, StyleSheet, View } from "react-native";

import PdfPages, { type PageSize } from "../../modules/pdf-pages";

// Space below each page, in dp. Part of each row's height, so getItemLayout stays exact.
const PAGE_GAP = 8;

type PageListProps = {
  bookUri: string;
  pageSizes: PageSize[];
  width: number;
};

// Every page of a book in one vertical list, each page fitted to `width`.
// FlatList only mounts rows near the screen, and only mounted rows render their page.
export function PageList({ bookUri, pageSizes, width }: PageListProps) {
  // Row heights and offsets are known up front from the page sizes, so FlatList can
  // jump to any page without measuring the rows before it.
  const rowHeights = pageSizes.map(
    (size) => (width * size.height) / size.width + PAGE_GAP,
  );
  const rowOffsets: number[] = [];
  let offset = 0;
  for (const height of rowHeights) {
    rowOffsets.push(offset);
    offset += height;
  }

  return (
    <FlatList
      style={styles.list}
      data={pageSizes}
      keyExtractor={(_, index) => String(index)}
      getItemLayout={(_, index) => ({
        length: rowHeights[index],
        offset: rowOffsets[index],
        index,
      })}
      renderItem={({ index }) => (
        <PageRow
          bookUri={bookUri}
          pageIndex={index}
          width={width}
          height={rowHeights[index] - PAGE_GAP}
        />
      )}
      // A rendered page is a large bitmap. Keep few pages mounted: the screen plus
      // about one screen above and below (windowSize counts screens).
      windowSize={3}
      initialNumToRender={2}
      maxToRenderPerBatch={2}
    />
  );
}

type PageRowProps = {
  bookUri: string;
  pageIndex: number;
  width: number;
  height: number;
};

function PageRow({ bookUri, pageIndex, width, height }: PageRowProps) {
  const [imageUri, setImageUri] = useState<string | null>(null);

  useEffect(() => {
    // A row that scrolls away before its render finishes ignores the result.
    let cancelled = false;
    // Render at physical pixels, so the page stays sharp on high-density screens.
    const widthPx = Math.round(width * PixelRatio.get());
    PdfPages.renderPage(bookUri, pageIndex, widthPx)
      .then((uri) => {
        if (!cancelled) setImageUri(uri);
      })
      .catch((error: unknown) => {
        console.warn(`renderPage failed for page ${pageIndex}`, error);
      });
    return () => {
      cancelled = true;
    };
  }, [bookUri, pageIndex, width]);

  return (
    <View style={{ height: height + PAGE_GAP }}>
      {imageUri === null ? (
        <View style={[styles.placeholder, { width, height }]} />
      ) : (
        <Image source={{ uri: imageUri }} style={{ width, height }} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    backgroundColor: "#d4d4d4",
  },
  placeholder: {
    backgroundColor: "#ffffff",
  },
});
