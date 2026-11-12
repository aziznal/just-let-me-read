import { Asset } from "expo-asset";
import { File } from "expo-file-system";
import { useEffect, useState } from "react";
import { Text, View, StyleSheet } from "react-native";

import PdfPages from "../../modules/pdf-pages";

// Test book for the renderer spike. Git ignores PDFs, so a fresh clone must add this file by hand.
const TEST_BOOK = require("../../assets/books/test-book.pdf");

type BookFile =
  | { status: "loading" }
  | { status: "ready"; uri: string; sizeBytes: number | null; pageCount: number }
  | { status: "error"; message: string };

export default function Index() {
  const [bookFile, setBookFile] = useState<BookFile>({ status: "loading" });

  useEffect(() => {
    // PdfRenderer needs a real file on disk. downloadAsync() copies the bundled
    // asset into the cache folder and fills localUri with that file's path.
    Asset.fromModule(TEST_BOOK)
      .downloadAsync()
      .then(async (asset) => {
        if (!asset.localUri) {
          throw new Error("downloadAsync() finished without a localUri");
        }
        setBookFile({
          status: "ready",
          uri: asset.localUri,
          sizeBytes: new File(asset.localUri).size,
          pageCount: await PdfPages.getPageCount(asset.localUri),
        });
      })
      .catch((error: unknown) => {
        setBookFile({ status: "error", message: String(error) });
      });
  }, []);

  return (
    <View style={styles.container}>
      {bookFile.status === "loading" && <Text>Copying test book…</Text>}
      {bookFile.status === "ready" && (
        <>
          <Text>{bookFile.uri}</Text>
          <Text>
            {bookFile.sizeBytes === null
              ? "Size unknown"
              : `${(bookFile.sizeBytes / 1024 / 1024).toFixed(1)} MB`}
          </Text>
          <Text>{bookFile.pageCount} pages</Text>
        </>
      )}
      {bookFile.status === "error" && <Text>{bookFile.message}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    padding: 16,
  },
});
