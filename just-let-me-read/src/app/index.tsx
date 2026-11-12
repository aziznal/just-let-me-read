import { Asset } from "expo-asset";
import { useEffect, useState } from "react";
import { StyleSheet, Text, useWindowDimensions, View } from "react-native";

import PdfPages, { type PageSize } from "../../modules/pdf-pages";
import { PageList } from "../reader/PageList";

// Test book for the renderer spike. Git ignores PDFs, so a fresh clone must add this file by hand.
const TEST_BOOK = require("../../assets/books/test-book.pdf");

type Book =
  | { status: "loading" }
  | { status: "ready"; uri: string; pageSizes: PageSize[] }
  | { status: "error"; message: string };

export default function Index() {
  const { width: screenWidth } = useWindowDimensions();
  const [book, setBook] = useState<Book>({ status: "loading" });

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
    return (
      <PageList
        bookUri={book.uri}
        pageSizes={book.pageSizes}
        width={screenWidth}
      />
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
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 16,
  },
});
