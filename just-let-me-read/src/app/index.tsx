import * as DocumentPicker from "expo-document-picker";
import { Stack, useFocusEffect, useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { authClient } from "@/integrations/better-auth/client";
import { appDb } from "@/integrations/drizzle/drizzle-client";
import { orpcClient } from "@/integrations/orpc/client";
import { service_device_get } from "@/modules/device/services/get-device";
import {
  bookDownloader_allowMobileData,
  bookDownloader_declineMobileData,
  bookDownloader_downloadOne,
  bookDownloader_request,
  type MissingBook,
} from "@/modules/library/book-downloader";
import { bookUploadSender_request } from "@/modules/library/book-upload-sender";
import { service_bookSync_listStates } from "@/modules/library/services/list-book-sync-states";
import { type BookSyncState, BookSyncStates } from "@/modules/library/types/book-sync-state";
import { type SyncNowOutcome, SyncNowOutcomes } from "@/modules/library/types/sync-now-outcome";
import { useBookDownloader } from "@/modules/library/use-book-download-sync";
import { useBookUploads } from "@/modules/library/use-book-upload-sync";
import { service_lastRead_get } from "@/modules/tracking/services/get-last-read";
import { service_localTracking_getLastRead } from "@/modules/tracking/services/get-local-tracking-last-read";

import { type Schema_User, schema_user } from "@jlmr/shared/modules/auth/schemas/user";
import { lastRead_pick } from "@jlmr/shared/modules/tracking/last-read";
import { type ErrValue, exhaustiveGuard } from "@jlmr/shared/result";

import { BookRow } from "../library/BookRow";
import { ContinueReadingRow } from "../library/ContinueReadingRow";
import { DownloadBanner } from "../library/DownloadBanner";
import { LibraryNotice } from "../library/LibraryNotice";
import { formatMegabytes } from "../library/format-megabytes";
import { useSyncNow } from "../library/use-sync-now";
import type { Schema_LibraryBook } from "../modules/library/schemas/library-book";
import { service_library_addBooks } from "../modules/library/services/add-books";
import { service_library_load } from "../modules/library/services/load-library";

export default function Library() {
  const insets = useSafeAreaInsets();
  const [books, setBooks] = useState<Schema_LibraryBook[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const dismissNotice = useCallback(() => setNotice(null), []);
  const showSyncOutcome = useCallback((outcome: SyncNowOutcome) => setNotice(syncOutcomeMessage(outcome)), []);
  const [continueReading, setContinueReading] = useState<ReturnType<typeof lastRead_pick<Schema_LibraryBook>>>(null);
  const { data: session } = authClient.useSession();
  const userId = schema_user.shape.id.safeParse(session?.user.id).data ?? null;
  const downloader = useBookDownloader();
  const uploads = useBookUploads();
  const router = useRouter();
  const { syncing, syncNow } = useSyncNow(userId, showSyncOutcome);
  // Kept with the user they belong to, so a second account never sees the first one's labels.
  const [syncStates, setSyncStates] = useState<{
    userId: Schema_User["id"];
    states: Map<Schema_LibraryBook["id"], BookSyncState>;
  } | null>(null);

  // Runs on every visit, so the "Continue reading" row is fresh after closing a book.
  useFocusEffect(
    useCallback(() => {
      let visible = true;
      (async () => {
        const [loadError, loaded] = await service_library_load({ db: appDb() });
        if (!visible) return;
        if (loadError) {
          setError(libraryErrorMessage(loadError.reason));
          return;
        }
        setBooks(loaded);
        if (userId !== null) bookDownloader_request(userId);

        // This device's last read shows at once. The server's answer replaces it when newer.
        const [localError, local] = await service_localTracking_getLastRead({ db: appDb() });
        if (localError) console.warn("Loading this device's last read failed", localError.reason);
        const localBook = loaded.find((book) => book.id === local?.lastRead?.bookId);
        const localLastRead =
          local?.lastRead && localBook
            ? { book: localBook, location: local.lastRead.location, updatedAt: local.lastRead.updatedAt }
            : null;
        if (!visible) return;
        setContinueReading(lastRead_pick({ local: localLastRead, server: null, books: loaded, deviceId: null }));
        if (userId === null) return;

        const [deviceError, device] = await service_device_get();
        if (deviceError) {
          console.warn("Reading this device's id failed", deviceError.reason);
          return;
        }
        const [serverError, server] = await service_lastRead_get({ orpc: orpcClient });
        if (serverError) {
          console.warn("Loading the last read failed", serverError.reason);
          return;
        }
        if (!visible) return;
        setContinueReading(
          lastRead_pick({ local: localLastRead, server: server.lastRead, books: loaded, deviceId: device.id }),
        );
      })();
      return () => {
        visible = false;
      };
    }, [userId]),
  );

  // A downloaded book joins the list as soon as it lands.
  useEffect(() => {
    if (downloader.added === 0) return;
    void service_library_load({ db: appDb() }).then(([loadError, loaded]) => {
      if (loadError) {
        setError(libraryErrorMessage(loadError.reason));
        return;
      }
      setBooks(loaded);
    });
  }, [downloader.added]);

  // Each row's sync label. Reloads when the books change or an upload is confirmed.
  useEffect(() => {
    if (userId === null || books === null) return;
    let current = true;
    void service_bookSync_listStates({ db: appDb() }, { userId, books }).then(([statesError, states]) => {
      if (statesError) {
        console.warn("Loading the sync states failed", statesError.reason);
        return;
      }
      if (current) setSyncStates({ userId, states });
    });
    return () => {
      current = false;
    };
  }, [userId, books, uploads.confirmed]);

  function localLabel(bookId: Schema_LibraryBook["id"]): string | null {
    if (userId === null) return null;
    if (uploads.current?.bookId === bookId) return `Uploading ${uploads.current.percent}%`;
    switch (syncStates?.userId === userId ? syncStates.states.get(bookId) : undefined) {
      case BookSyncStates.Synced:
        return "Synced";
      case BookSyncStates.DeviceOnly:
        return "This device only";
      case BookSyncStates.TooLarge:
        return "Too large to sync";
      case undefined:
        return null;
    }
  }

  // The server-only books follow the device's books. A book that just landed can sit in both lists
  // for a moment, so the device's copy wins.
  const onDevice = new Set((books ?? []).map((book) => book.contentHash));
  const rows: LibraryRow[] = [
    ...(books ?? []).map((book): LibraryRow => ({ kind: "device", book })),
    ...(userId === null ? [] : downloader.serverOnly)
      .filter((book) => !onDevice.has(book.contentHash))
      .map((book): LibraryRow => ({ kind: "server", book })),
  ];

  async function pickBooks() {
    // copyToCacheDirectory gives a file:// copy that expo-file-system can read. The picker's
    // own URIs on Android are content:// URIs.
    // Docs: https://docs.expo.dev/versions/v58.0.0/sdk/document-picker/
    const result = await DocumentPicker.getDocumentAsync({
      type: "application/pdf",
      multiple: true,
      copyToCacheDirectory: true,
    });
    if (result.canceled) return;
    const [addError, added] = await service_library_addBooks({ db: appDb() }, { assets: result.assets });
    if (addError) {
      setError(libraryErrorMessage(addError.reason));
      return;
    }
    setBooks(added.books);
    setNotice(alreadyInLibraryMessage(added.skipped));
    if (userId !== null) bookUploadSender_request(userId);
  }

  return (
    <View style={styles.screen}>
      <Stack.Screen
        options={{
          title: "Library",
          headerRight: () => (
            <View style={styles.headerActions}>
              {userId !== null && (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ busy: syncing }}
                  disabled={syncing}
                  hitSlop={12}
                  onPress={() => void syncNow()}
                >
                  <Text style={syncing && styles.headerActionBusy}>{syncing ? "Syncing…" : "Sync"}</Text>
                </Pressable>
              )}
              <Pressable accessibilityRole="button" hitSlop={12} onPress={() => authClient.signOut()}>
                <Text>Sign out</Text>
              </Pressable>
            </View>
          ),
        }}
      />
      {userId !== null && (
        <DownloadBanner
          state={downloader.state}
          onDownload={() => bookDownloader_allowMobileData(userId)}
          onNotNow={bookDownloader_declineMobileData}
        />
      )}
      <LibraryNotice message={notice} onDismiss={dismissNotice} />
      {error !== null && <Text style={styles.message}>{error}</Text>}
      {books !== null && books.length === 0 && (
        <Text style={styles.message}>No books yet. Tap + to add a PDF.</Text>
      )}
      {continueReading !== null && (
        <ContinueReadingRow
          book={continueReading.book}
          page={continueReading.page}
          deviceName={continueReading.deviceName}
        />
      )}
      <FlatList
        data={rows}
        contentContainerStyle={{ paddingBottom: insets.bottom + FAB_MARGIN + FAB_SIZE + FAB_MARGIN }}
        refreshControl={
          userId === null ? undefined : <RefreshControl refreshing={syncing} onRefresh={() => void syncNow()} />
        }
        keyExtractor={(row) => (row.kind === "device" ? row.book.id : `server-${row.book.contentHash}`)}
        renderItem={({ item }) =>
          item.kind === "device" ? (
            <BookRow
              title={item.book.title}
              pageCount={item.book.pageCount}
              label={localLabel(item.book.id)}
              dimmed={false}
              onPress={() => router.push({ pathname: "/reader/[bookId]", params: { bookId: item.book.id } })}
            />
          ) : (
            <BookRow
              title={item.book.title}
              pageCount={item.book.pageCount}
              label={
                downloader.current?.contentHash === item.book.contentHash
                  ? `Downloading ${downloader.current.percent}%`
                  : `On server · ${formatMegabytes(item.book.fileSize)}`
              }
              dimmed
              onPress={() => {
                if (userId !== null) bookDownloader_downloadOne(userId, item.book.contentHash);
              }}
            />
          )
        }
      />
      <Pressable
        accessibilityLabel="Add books"
        style={[styles.fab, { bottom: insets.bottom + FAB_MARGIN }]}
        onPress={() => {
          pickBooks().catch((pickError: unknown) => setError(String(pickError)));
        }}
      >
        <Text style={styles.fabText}>+</Text>
      </Pressable>
    </View>
  );
}

/** Null when the banner already speaks: the mobile-data question is showing. */
function syncOutcomeMessage(outcome: SyncNowOutcome): string | null {
  switch (outcome) {
    case SyncNowOutcomes.Synced:
      return "Everything is synced.";
    case SyncNowOutcomes.Failed:
      return "Sync did not finish. Check your connection and try again.";
    case SyncNowOutcomes.Waiting:
      return null;
    default:
      return exhaustiveGuard(outcome);
  }
}

/** Null when nothing was skipped. */
function alreadyInLibraryMessage(skipped: string[]): string | null {
  if (skipped.length === 0) return null;
  if (skipped.length === 1) return `“${skipped[0]}” is already in your library.`;
  return `${skipped.length} of the picked PDFs are already in your library.`;
}

type LibraryRow = { kind: "device"; book: Schema_LibraryBook } | { kind: "server"; book: MissingBook };

function libraryErrorMessage(
  reason: ErrValue<Awaited<ReturnType<typeof service_library_addBooks>>>["reason"],
): string {
  switch (reason) {
    case "library/load/load-failed":
      return "The library on this device cannot be read.";
    case "library/add-books/folder-create-failed":
      return "The library folder on this device cannot be created.";
    case "library/add-books/find-failed":
      return "The library on this device cannot be checked for the picked PDFs.";
    case "library/add-books/insert-failed":
      return "A picked PDF cannot be saved to the library.";
    case "library/add-books/move-failed":
      return "A picked PDF cannot be moved into the library.";
    case "library/add-books/page-count-failed":
    case "library/add-books/hash-failed":
      return "A picked PDF cannot be read.";
    case "library/add-books/invalid-book":
      return "A picked PDF cannot be added to the library.";
    default:
      return exhaustiveGuard(reason);
  }
}

// The list ends with room for the add button, so the last row can scroll clear of it.
const FAB_SIZE = 56;
const FAB_MARGIN = 24;

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  message: {
    padding: 16,
  },
  headerActions: {
    flexDirection: "row",
    gap: 24,
  },
  headerActionBusy: {
    color: "#a3a3a3",
  },
  fab: {
    position: "absolute",
    right: FAB_MARGIN,
    width: FAB_SIZE,
    height: FAB_SIZE,
    borderRadius: FAB_SIZE / 2,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#171717",
    elevation: 4,
  },
  fabText: {
    color: "#ffffff",
    fontSize: 28,
    lineHeight: 30,
  },
});
