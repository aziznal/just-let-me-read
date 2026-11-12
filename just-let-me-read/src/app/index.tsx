import { Asset } from "expo-asset";
import { useEffect, useRef, useState } from "react";
import { StyleSheet, Text, useWindowDimensions, View } from "react-native";

import PdfPages, { type PageSize } from "../../modules/pdf-pages";
import {
  type AxisMode,
  PageList,
  type PageListHandle,
} from "../reader/PageList";
import { findMarginBand } from "../reader/contentBounds";
import type { ReadingLocation } from "../reader/readingLocation";
import { ReaderToolbar } from "../reader/ReaderToolbar";

// Test book for the renderer spike. Git ignores PDFs, so a fresh clone must add this file by hand.
const TEST_BOOK = require("../../assets/books/test-book.pdf");

type Book =
  | { status: "loading" }
  | { status: "ready"; uri: string; pageSizes: PageSize[] }
  | { status: "error"; message: string };

export default function Index() {
  const { width: screenWidth } = useWindowDimensions();
  const [book, setBook] = useState<Book>({ status: "loading" });
  const [axisMode, setAxisMode] = useState<AxisMode>("auto");
  const [currentPage, setCurrentPage] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [darkMode, setDarkMode] = useState(false);
  const pageList = useRef<PageListHandle>(null);
  // The latest reading location, kept in memory only for now. A ref, because nothing on
  // screen shows the location, so a change must not re-render the screen.
  const readingLocation = useRef<ReadingLocation | null>(null);

  useEffect(() => {
    // PdfRenderer needs a real file on disk. downloadAsync() copies the bundled
    // asset into the cache folder and fills localUri with that file's path.
    Asset.fromModule(TEST_BOOK)
      .downloadAsync()
      .then(async (asset) => {
        if (!asset.localUri) {
          throw new Error("downloadAsync() finished without a localUri");
        }
        setBook({
          status: "ready",
          uri: asset.localUri,
          pageSizes: await PdfPages.getPageSizes(asset.localUri),
        });
      })
      .catch((error: unknown) => {
        setBook({ status: "error", message: String(error) });
      });
  }, []);

  if (book.status === "ready") {
    const { uri, pageSizes } = book;

    async function fitMargins() {
      const band = await findMarginBand(uri, currentPage, pageSizes.length);
      pageList.current?.zoomToFit(band.left, band.right);
    }

    return (
      <View style={styles.reader}>
        <ReaderToolbar
          axisMode={axisMode}
          onAxisModeChange={setAxisMode}
          currentPage={currentPage}
          pageCount={book.pageSizes.length}
          onGoToPage={(pageIndex) => pageList.current?.goToPage(pageIndex)}
          zoom={zoom}
          onFitWidth={() => pageList.current?.zoomToFit(0, 1)}
          onFitMargins={() => {
            fitMargins().catch((error: unknown) => {
              console.warn("Fit margins failed", error);
            });
          }}
          darkMode={darkMode}
          onDarkModeChange={setDarkMode}
        />
        <PageList
          ref={pageList}
          bookUri={book.uri}
          pageSizes={book.pageSizes}
          width={screenWidth}
          axisMode={axisMode}
          darkMode={darkMode}
          onPageChange={setCurrentPage}
          onZoomChange={setZoom}
          onLocationChange={(location) => {
            readingLocation.current = location;
          }}
        />
      </View>
    );
  }

  return (
    <View style={styles.centered}>
      <Text>
        {book.status === "loading" ? "Opening test book…" : book.message}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  reader: {
    flex: 1,
  },
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 16,
  },
});
