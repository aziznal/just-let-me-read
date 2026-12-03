import * as DocumentPicker from "expo-document-picker";
import { Stack, useFocusEffect, useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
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
} from "@/modules/library/book-downloader";
import { bookUploadSender_request } from "@/modules/library/book-upload-sender";
import { service_serverLibrary_deleteBook } from "@/modules/library/services/delete-server-book";
import { service_bookSync_listStates } from "@/modules/library/services/list-book-sync-states";
import { service_serverLibrary_load } from "@/modules/library/services/load-server-library";
import { service_serverLibrary_moveBook } from "@/modules/library/services/move-server-book";
import { service_library_removeFromDevice } from "@/modules/library/services/remove-library-book";
import { type BookSyncState, BookSyncStates } from "@/modules/library/types/book-sync-state";
import { type SyncNowOutcome, SyncNowOutcomes } from "@/modules/library/types/sync-now-outcome";
import { useBookDownloader } from "@/modules/library/use-book-download-sync";
import { useBookUploads } from "@/modules/library/use-book-upload-sync";
import { service_lastRead_get } from "@/modules/tracking/services/get-last-read";
import { service_localTracking_getLastRead } from "@/modules/tracking/services/get-local-tracking-last-read";
import { serverTrackingSender_requestAndWait } from "@/modules/tracking/server-tracking-sender";
import { JlmrIconEllipsis } from "@/lib/design-tokens/icons/JlmrIconEllipsis";

import { type Schema_User, schema_user } from "@jlmr/shared/modules/auth/schemas/user";
import {
  type LibraryBook,
  libraryBook_pagesLeft,
  libraryBook_percent,
  libraryBook_state,
} from "@jlmr/shared/modules/library/library-book";
import { libraryShelves_group } from "@jlmr/shared/modules/library/library-shelves";
import { schema_libraryLook } from "@jlmr/shared/modules/library/schemas/library-look";
import type { Schema_Shelf } from "@jlmr/shared/modules/library/schemas/shelf";
import { type BookOrder, BookOrders } from "@jlmr/shared/modules/library/types/book-order";
import { BookProgressStates } from "@jlmr/shared/modules/library/types/book-progress-state";
import { LibraryShelfKinds } from "@jlmr/shared/modules/library/types/library-shelf-kind";
import { type LibraryView, LibraryViews } from "@jlmr/shared/modules/library/types/library-view";
import { lastRead_pick } from "@jlmr/shared/modules/tracking/last-read";
import { type ErrValue, exhaustiveGuard, type OkValue } from "@jlmr/shared/result";

import { BookActionsSheet } from "../library/BookActionsSheet";
import { ContinueReadingRow } from "../library/ContinueReadingRow";
import { CoversView } from "../library/CoversView";
import { DetailsView } from "../library/DetailsView";
import { DownloadBanner } from "../library/DownloadBanner";
import { EditBookSheet } from "../library/EditBookSheet";
import { libraryColors } from "../library/library-colors";
import { type LibraryEntry, libraryEntries_merge } from "../library/library-entry";
import { LibraryLookContext } from "../library/library-look-context";
import type { LibraryViewProps } from "../library/library-view-props";
import { LibraryMenuSheet } from "../library/LibraryMenuSheet";
import { LibraryNotice } from "../library/LibraryNotice";
import { LibraryViewBar } from "../library/LibraryViewBar";
import { ShelfView } from "../library/ShelfView";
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
  const [view, setView] = useState<LibraryView>(LibraryViews.Shelf);
  const [order, setOrder] = useState<BookOrder>(BookOrders.Recent);
  const [menuOpen, setMenuOpen] = useState(false);
  const [actionsFor, setActionsFor] = useState<LibraryEntry | null>(null);
  const [editing, setEditing] = useState<LibraryEntry | null>(null);
  // Kept with the user they belong to, so a second account never sees the first one's labels.
  const [syncStates, setSyncStates] = useState<{
    userId: Schema_User["id"];
    states: Map<Schema_LibraryBook["id"], BookSyncState>;
  } | null>(null);
  // The server's books, shelves and look, kept with their user for the same reason.
  const [server, setServer] = useState<
    (OkValue<Awaited<ReturnType<typeof service_serverLibrary_load>>> & { userId: Schema_User["id"] }) | null
  >(null);

  const reloadLocal = useCallback(async () => {
    const [loadError, loaded] = await service_library_load({ db: appDb() });
    if (loadError) {
      setError(libraryErrorMessage(loadError.reason));
      return null;
    }
    setBooks(loaded);
    return loaded;
  }, []);

  const reloadServer = useCallback(async () => {
    if (userId === null) return;
    const [loadError, loaded] = await service_serverLibrary_load({ orpc: orpcClient });
    // Offline, the library still shows this device's books with their file titles.
    if (loadError) {
      console.warn("Loading the library from the server failed", loadError.reason);
      return;
    }
    setServer({ ...loaded, userId });
  }, [userId]);

  // Runs on every visit, so the "Continue reading" row and the progress are fresh after closing a book.
  useFocusEffect(
    useCallback(() => {
      let visible = true;
      (async () => {
        const loaded = await reloadLocal();
        if (!visible || loaded === null) return;
        if (userId !== null) bookDownloader_request(userId);
        void reloadServer();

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
        const [serverError, serverLastRead] = await service_lastRead_get({ orpc: orpcClient });
        if (serverError) {
          console.warn("Loading the last read failed", serverError.reason);
          return;
        }
        if (!visible) return;
        setContinueReading(
          lastRead_pick({ local: localLastRead, server: serverLastRead.lastRead, books: loaded, deviceId: device.id }),
        );
      })();
      return () => {
        visible = false;
      };
    }, [userId, reloadLocal, reloadServer]),
  );

  // A downloaded book joins the library as soon as it lands. A book deleted on another device leaves.
  useEffect(() => {
    if (downloader.added === 0 && downloader.removed === 0) return;
    void service_library_load({ db: appDb() }).then(([loadError, loaded]) => {
      if (loadError) {
        setError(libraryErrorMessage(loadError.reason));
        return;
      }
      setBooks(loaded);
    });
    if (userId === null) return;
    void service_serverLibrary_load({ orpc: orpcClient }).then(([loadError, loaded]) => {
      if (loadError) {
        console.warn("Loading the library from the server failed", loadError.reason);
        return;
      }
      setServer({ ...loaded, userId });
    });
  }, [downloader.added, downloader.removed, userId]);

  // Each book's sync label. Reloads when the books change or an upload is confirmed.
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

  const serverHere = userId !== null && server?.userId === userId ? server : null;
  const look = serverHere?.look ?? DEFAULT_LOOK;
  const entries = useMemo(
    () =>
      libraryEntries_merge({
        local: books ?? [],
        server: serverHere?.books ?? null,
        serverOnly: userId === null ? [] : downloader.serverOnly,
      }),
    [books, serverHere, userId, downloader.serverOnly],
  );
  const entryByHash = useMemo(() => new Map(entries.map((entry) => [entry.book.contentHash, entry])), [entries]);
  const ownShelves = useMemo(() => serverHere?.shelves ?? [], [serverHere]);
  const shelves = useMemo(
    () => libraryShelves_group({ books: entries.map((entry) => entry.book), shelves: ownShelves, order, look }),
    [entries, ownShelves, order, look],
  );

  function statusOf(entry: LibraryEntry): string {
    const { book, local, serverFile } = entry;
    if (local === null) {
      if (downloader.current?.contentHash === book.contentHash) return `Downloading ${downloader.current.percent}%`;
      if (serverFile === null) return "Not uploaded yet";
      const where = serverFile.removedHere ? "Removed from this device" : "On your other devices";
      return `${where} · ${formatMegabytes(serverFile.fileSize)}`;
    }
    if (uploads.current?.bookId === local.id) return `Uploading ${uploads.current.percent}%`;
    const syncLabel = syncLabelOf(local.id);
    const progress = progressLabel(book);
    return syncLabel === null ? progress : `${progress} · ${syncLabel}`;
  }

  function syncLabelOf(bookId: Schema_LibraryBook["id"]): string | null {
    if (userId === null) return null;
    switch (syncStates?.userId === userId ? syncStates.states.get(bookId) : undefined) {
      case BookSyncStates.DeviceOnly:
        return "This device only";
      case BookSyncStates.TooLarge:
        return "Too large to sync";
      case BookSyncStates.Synced:
      case undefined:
        return null;
    }
  }

  function openEntry(entry: LibraryEntry) {
    if (entry.local !== null) {
      router.push({ pathname: "/reader/[bookId]", params: { bookId: entry.local.id } });
      return;
    }
    if (userId === null || entry.serverFile === null) {
      setNotice(`“${entry.book.title}” is still uploading from another device.`);
      return;
    }
    void bookDownloader_downloadOne(userId, entry.book.contentHash);
  }

  async function moveEntry(entry: LibraryEntry, shelfId: Schema_Shelf["id"] | null) {
    if (serverHere === null) return;
    const from = shelves.find((shelf) => shelf.books.some((book) => book.contentHash === entry.book.contentHash));
    // The move shows at once. A failed request puts the server's answer back.
    setServer({
      ...serverHere,
      books: serverHere.books.map((book) => (book.contentHash === entry.book.contentHash ? { ...book, shelfId } : book)),
    });
    if (from?.kind === LibraryShelfKinds.Recent) {
      const name = ownShelves.find((shelf) => shelf.id === shelfId)?.name ?? "Unsorted";
      setNotice(`“${entry.book.title}” goes to “${name}” once it leaves Recently read.`);
    }
    const [moveError] = await service_serverLibrary_moveBook({ orpc: orpcClient }, { contentHash: entry.book.contentHash, shelfId });
    if (moveError) setNotice(`“${entry.book.title}” was not moved. Check your connection and try again.`);
    void reloadServer();
  }

  async function removeEntry(entry: LibraryEntry, args: { deleteEverywhere: boolean }) {
    if (args.deleteEverywhere) {
      const [deleteError] = await service_serverLibrary_deleteBook({ orpc: orpcClient }, { contentHash: entry.book.contentHash });
      if (deleteError) {
        setNotice(`“${entry.book.title}” was not deleted. Check your connection and try again.`);
        return;
      }
    }
    const local = entry.local;
    if (local !== null) {
      const remove = () =>
        service_library_removeFromDevice(
          { db: appDb() },
          {
            book: local,
            markRemovedFor: args.deleteEverywhere || !entry.onServer ? null : userId,
            dropUnsentSessions: args.deleteEverywhere,
          },
        );
      let [removeError] = await remove();
      // Reading time not yet sent goes out first, so removing a book never loses reading history.
      if (removeError?.reason === "library/remove/unsent-sessions" && userId !== null) {
        await serverTrackingSender_requestAndWait(userId);
        [removeError] = await remove();
      }
      if (removeError) {
        setNotice(removeErrorMessage(removeError.reason, entry.book.title));
        return;
      }
    }
    await reloadLocal();
    await reloadServer();
    if (userId !== null) bookDownloader_request(userId);
  }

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

  const viewProps: LibraryViewProps = {
    shelves,
    entries: entryByHash,
    statusOf,
    onOpen: openEntry,
    onActions: setActionsFor,
    refreshControl:
      userId === null ? undefined : <RefreshControl refreshing={syncing} onRefresh={() => void syncNow()} />,
    bottomPadding: insets.bottom + FAB_MARGIN + FAB_SIZE + FAB_MARGIN,
  };

  return (
    <LibraryLookContext.Provider value={look}>
      <View style={styles.screen}>
        <Stack.Screen
          options={{
            title: "Library",
            headerRight: () => (
              <Pressable accessibilityRole="button" accessibilityLabel="More" hitSlop={12} onPress={() => setMenuOpen(true)}>
                <JlmrIconEllipsis />
              </Pressable>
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
        {continueReading !== null && (
          <ContinueReadingRow
            book={continueReading.book}
            page={continueReading.page}
            deviceName={continueReading.deviceName}
          />
        )}
        <LibraryViewBar view={view} onView={setView} />
        {books !== null && entries.length === 0 ? (
          <Text style={styles.message}>No books yet. Tap + to add a PDF.</Text>
        ) : (
          <View style={styles.view}>
            {view === LibraryViews.Shelf && <ShelfView {...viewProps} />}
            {view === LibraryViews.Covers && <CoversView {...viewProps} />}
            {view === LibraryViews.Panes && <DetailsView {...viewProps} />}
          </View>
        )}
        <Pressable
          accessibilityLabel="Add books"
          style={[styles.fab, { bottom: insets.bottom + FAB_MARGIN }]}
          onPress={() => {
            pickBooks().catch((pickError: unknown) => setError(String(pickError)));
          }}
        >
          <Text style={styles.fabText}>+</Text>
        </Pressable>
        <LibraryMenuSheet
          visible={menuOpen}
          onClose={() => setMenuOpen(false)}
          order={order}
          onOrder={setOrder}
          onSync={userId === null ? null : () => void syncNow()}
          syncing={syncing}
          onSignOut={() => void authClient.signOut()}
        />
        <BookActionsSheet
          entry={actionsFor}
          shelves={ownShelves}
          onClose={() => setActionsFor(null)}
          onOpen={openEntry}
          onEdit={setEditing}
          onMove={(entry, shelfId) => void moveEntry(entry, shelfId)}
          onRemove={(entry) => void removeEntry(entry, { deleteEverywhere: false })}
          onDelete={(entry) => void removeEntry(entry, { deleteEverywhere: true })}
        />
        <EditBookSheet book={editing?.book ?? null} onClose={() => setEditing(null)} onSaved={() => void reloadServer()} />
      </View>
    </LibraryLookContext.Provider>
  );
}

function progressLabel(book: LibraryBook): string {
  const state = libraryBook_state(book);
  switch (state) {
    case BookProgressStates.Unread:
      return `New · ${book.pageCount} pages`;
    case BookProgressStates.Reading:
      return `${libraryBook_percent(book)} · ${libraryBook_pagesLeft(book)} pages left`;
    case BookProgressStates.Finished:
      return "Finished";
    default:
      return exhaustiveGuard(state);
  }
}

function removeErrorMessage(
  reason: ErrValue<Awaited<ReturnType<typeof service_library_removeFromDevice>>>["reason"],
  title: string,
): string {
  switch (reason) {
    case "library/remove/unsent-sessions":
      return `“${title}” has reading time not yet sent to the server. Connect to the internet, sync, then try again.`;
    case "library/remove/load-failed":
    case "library/remove/mark-failed":
    case "library/remove/sessions-delete-failed":
    case "library/remove/delete-failed":
      return `“${title}” could not be removed from this device.`;
    default:
      return exhaustiveGuard(reason);
  }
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

const DEFAULT_LOOK = schema_libraryLook.parse({});

// The list ends with room for the add button, so the last row can scroll clear of it.
const FAB_SIZE = 56;
const FAB_MARGIN = 24;

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: libraryColors.background,
  },
  message: {
    padding: 16,
    color: libraryColors.foreground,
  },
  view: {
    flex: 1,
  },
  fab: {
    position: "absolute",
    right: FAB_MARGIN,
    width: FAB_SIZE,
    height: FAB_SIZE,
    borderRadius: FAB_SIZE / 2,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: libraryColors.accent,
    elevation: 4,
  },
  fabText: {
    color: libraryColors.accentFg,
    fontSize: 28,
    lineHeight: 30,
  },
});
