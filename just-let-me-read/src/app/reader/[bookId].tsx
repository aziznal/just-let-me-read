import { schema_readerSettings } from "@jlmr/shared/modules/reader/schemas/reader-settings";
import type { Schema_ReadingLocation } from "@jlmr/shared/modules/reader/schemas/reading-location";
import { readerTheme_isDark } from "@jlmr/shared/modules/reader/types/reader-theme";
import { openingSpot_local, openingSpot_pick, type StoppedAt } from "@jlmr/shared/modules/tracking/opening-spot";
import { jlmrDate_isoInstantNow } from "@jlmr/shared/date-and-time/iso-instant";
import { type ErrValue, exhaustiveGuard } from "@jlmr/shared/result";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { type ComponentRef, useEffect, useRef, useState } from "react";
import { StyleSheet, Text, useColorScheme, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { authClient } from "@/integrations/better-auth/client";
import { appDb } from "@/integrations/drizzle/drizzle-client";
import { orpcClient } from "@/integrations/orpc/client";
import { service_device_get } from "@/modules/device/services/get-device";
import { service_bookSpots_list } from "@/modules/tracking/services/list-book-spots";
import { useJumpGuard } from "@/modules/tracking/use-jump-guard";
import { useReadingSessionTracking } from "@/modules/tracking/use-reading-session-tracking";
import { useSaveSpot } from "@/modules/tracking/use-save-spot";
import { schema_user } from "@jlmr/shared/modules/auth/schemas/user";

import PdfPages, { type PageSize } from "../../../modules/pdf-pages";
import { PageList, type PageListHandle } from "../../reader/PageList";
import { libraryFiles_bookUri } from "../../modules/library/library-files";
import type { Schema_LibraryBook } from "../../modules/library/schemas/library-book";
import { service_library_load } from "../../modules/library/services/load-library";
import { service_localTracking_get } from "../../modules/tracking/services/get-local-tracking";
import { service_localTracking_save } from "../../modules/tracking/services/save-local-tracking";
import { findMarginBand, type HorizontalBand } from "../../reader/contentBounds";
import { BookmarkRibbon, type ScreenArea } from "../../reader/BookmarkRibbon";
import {
  type BookReaderSettings,
  bookReaderSettings_load,
  bookReaderSettings_save,
} from "@/modules/reader/book-reader-settings";
import {
  loadReaderSettings,
  type ReaderSettings,
  saveReaderSettings,
} from "../../reader/readerSettings";
import { BlockedAreasEditor } from "../../reader/BlockedAreasEditor";
import { BlockedAreasLayer } from "../../reader/BlockedAreasLayer";
import { BookSpotsPanel } from "../../reader/BookSpotsPanel";
import { ReaderNote } from "../../reader/ReaderNote";
import { ReaderSettingsModal } from "../../reader/ReaderSettingsModal";
import { ReaderToolbar } from "../../reader/ReaderToolbar";

const constants_continuedNote = {
  // How long the note about another device's spot stays up.
  VISIBLE_MS: 6 * 1000,
};

type ContinuedFrom = NonNullable<ReturnType<typeof openingSpot_pick>["continuedFrom"]>;

type Book =
  | { status: "loading" }
  | {
      status: "ready";
      id: Schema_LibraryBook["id"];
      contentHash: Schema_LibraryBook["contentHash"];
      title: string;
      uri: string;
      pageSizes: PageSize[];
      location: Schema_ReadingLocation | null;
    }
  | { status: "error"; message: string };

export default function Reader() {
  // `title` is the name the reader gave the book, passed by the library. Without it the file's title shows.
  const { bookId, title } = useLocalSearchParams<{ bookId: string; title?: string }>();
  const { width: screenWidth } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  // The book opens with the toolbar shown. A tap in the middle of the pages shows or hides it.
  const [toolbarShown, setToolbarShown] = useState(true);
  const systemDark = useColorScheme() === "dark";
  const [book, setBook] = useState<Book>({ status: "loading" });
  const [settings, setSettings] = useState<ReaderSettings>(() => schema_readerSettings.parse({}));
  const [currentPage, setCurrentPage] = useState(0);
  const [showDevices, setShowDevices] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [editingBlockedAreas, setEditingBlockedAreas] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [continuedFrom, setContinuedFrom] = useState<ContinuedFrom | null>(null);
  const [stoppedAt, setStoppedAt] = useState<StoppedAt | null>(null);
  const [bookSettings, setBookSettings] = useState<BookReaderSettings>({ bookmarkHidden: false });
  // The text band of the bookmark's page, so the ribbon can hang in an empty margin.
  const [bookmarkBand, setBookmarkBand] = useState<{ pageIndex: number; band: HorizontalBand } | null>(null);
  // Set right after the reader hides the ribbon, for the note that offers to show the ribbon again.
  const [bookmarkJustHidden, setBookmarkJustHidden] = useState(false);
  // The last spot the jump guard committed. "Save spot" moves the bookmark there.
  const committed = useRef<Schema_ReadingLocation | null>(null);
  // Where the pages sit on screen, below the toolbar. The bookmark card stays inside this area.
  const pagesView = useRef<ComponentRef<typeof View>>(null);
  const [pagesArea, setPagesArea] = useState<ScreenArea>({ top: 0, bottom: 0 });
  const pageList = useRef<PageListHandle>(null);
  const { data: session } = authClient.useSession();
  const userId = schema_user.shape.id.safeParse(session?.user.id).data ?? null;
  const tracking = useReadingSessionTracking(book.status === "ready" ? book : null, userId);
  // A settle reaches local tracking and the session tracker only once the jump guard commits it.
  const jumpGuard = useJumpGuard(book.status === "ready" ? book : null, (location) => {
    if (book.status !== "ready") return;
    service_localTracking_save({ db: appDb() }, { bookId: book.id, location }).then(([saveError]) => {
      if (saveError) console.warn("Saving local tracking failed", saveError.reason);
    });
    committed.current = location;
    tracking.onSettle(location);
  });
  const saveSpot = useSaveSpot(jumpGuard.save, tracking.saveNow, () => {
    if (committed.current !== null) {
      setStoppedAt({ location: committed.current, at: jlmrDate_isoInstantNow(), deviceName: null });
    }
  });

  useEffect(() => {
    service_library_load({ db: appDb() })
      .then(async ([loadError, books]) => {
        if (loadError) {
          setBook({ status: "error", message: bookOpenErrorMessage(loadError.reason) });
          return;
        }
        const found = books.find((candidate) => candidate.id === bookId);
        if (!found) throw new Error(`No book with id ${bookId} in the library`);
        const [spotError, spot] = await service_localTracking_get({ db: appDb() }, { bookId: found.id });
        if (spotError) {
          setBook({ status: "error", message: bookOpenErrorMessage(spotError.reason) });
          return;
        }
        const uri = libraryFiles_bookUri(found.id);
        const [loadedSettings, loadedBookSettings, pageSizes, opening] = await Promise.all([
          loadReaderSettings(),
          bookReaderSettings_load(found.contentHash),
          PdfPages.getPageSizes(uri),
          pickOpeningSpot(found.contentHash, spot, userId !== null),
        ]);
        // Before the book is ready, so the pages never show with the default settings first.
        setSettings(loadedSettings);
        setBookSettings(loadedBookSettings);
        setContinuedFrom(opening.continuedFrom);
        setStoppedAt(opening.stoppedAt);
        setBook({
          status: "ready",
          id: found.id,
          contentHash: found.contentHash,
          title: title ?? found.title,
          uri,
          pageSizes,
          location: opening.location,
        });
      })
      .catch((error: unknown) => {
        setBook({ status: "error", message: String(error) });
      });
  }, [bookId, title, userId]);

  useEffect(() => {
    if (continuedFrom === null) return;
    const timer = setTimeout(() => setContinuedFrom(null), constants_continuedNote.VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [continuedFrom]);

  useEffect(() => {
    if (!bookmarkJustHidden) return;
    const timer = setTimeout(() => setBookmarkJustHidden(false), constants_continuedNote.VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [bookmarkJustHidden]);

  const bookUri = book.status === "ready" ? book.uri : null;
  const bookPageCount = book.status === "ready" ? book.pageSizes.length : 0;
  const bookmarkPage = stoppedAt?.location.page ?? null;
  useEffect(() => {
    if (bookUri === null || bookmarkPage === null) return;
    let cancelled = false;
    findMarginBand(bookUri, bookmarkPage, bookPageCount)
      .then((band) => {
        if (!cancelled) setBookmarkBand({ pageIndex: bookmarkPage, band });
      })
      .catch((error: unknown) => console.warn("Finding the bookmark page's margins failed", error));
    return () => {
      cancelled = true;
    };
  }, [bookUri, bookmarkPage, bookPageCount]);

  function changeSettings(change: Partial<ReaderSettings>) {
    const changed = { ...settings, ...change };
    setSettings(changed);
    saveReaderSettings(changed).catch((error: unknown) => {
      console.warn("Saving the reader settings failed", error);
    });
  }

  if (book.status === "ready") {
    const { uri, pageSizes } = book;

    function backToSpot(location: Schema_ReadingLocation | null) {
      if (location !== null) {
        jumpGuard.expect(location);
        pageList.current?.goToLocation(location);
      }
      setContinuedFrom(null);
    }

    function changeBookSettings(change: Partial<BookReaderSettings>) {
      if (book.status !== "ready") return;
      const changed = { ...bookSettings, ...change };
      setBookSettings(changed);
      bookReaderSettings_save(book.contentHash, changed).catch((error: unknown) => {
        console.warn("Saving the book's reader settings failed", error);
      });
    }

    async function fitMargins() {
      const band = await findMarginBand(uri, currentPage, pageSizes.length);
      pageList.current?.zoomToFit(band.left, band.right);
    }

    return (
      <View style={[styles.reader, { paddingTop: insets.top }]}>
        {/* The toolbar holds the title and the way back, so the stack header stays hidden. */}
        <Stack.Screen options={{ title: book.title, headerShown: false }} />
        <View
          ref={pagesView}
          style={styles.pages}
          onLayout={() =>
            pagesView.current?.measureInWindow((_x, y, _width, height) => setPagesArea({ top: y, bottom: y + height }))
          }
        >
          <PageList
            ref={pageList}
            bookUri={book.uri}
            pageSizes={book.pageSizes}
            width={screenWidth}
            axisMode={settings.axisMode}
            darkMode={readerTheme_isDark(settings.theme, systemDark)}
            onPageChange={setCurrentPage}
            onZoomChange={setZoom}
            initialLocation={book.location}
            onLocationChange={jumpGuard.onSettle}
            onCenterTap={() => setToolbarShown((shown) => !shown)}
            pageOverlay={
              stoppedAt === null || bookSettings.bookmarkHidden || editingBlockedAreas
                ? null
                : {
                    pageIndex: stoppedAt.location.page,
                    render: (page) => (
                      <BookmarkRibbon
                        stoppedAt={stoppedAt}
                        page={page}
                        textBand={bookmarkBand?.pageIndex === stoppedAt.location.page ? bookmarkBand.band : null}
                        cardArea={pagesArea}
                        onHide={() => {
                          changeBookSettings({ bookmarkHidden: true });
                          setBookmarkJustHidden(true);
                        }}
                      />
                    ),
                  }
            }
          />
          {editingBlockedAreas ? (
            <BlockedAreasEditor
              initialAreas={settings.blockedAreas.areas}
              onDone={(areas) => {
                // Areas the reader just drew should block at once.
                changeSettings({ blockedAreas: { ...settings.blockedAreas, enabled: true, areas } });
                setEditingBlockedAreas(false);
                setShowSettings(true);
              }}
            />
          ) : (
            <BlockedAreasLayer blockedAreas={settings.blockedAreas} />
          )}
          {jumpGuard.backTo !== null ? (
            <ReaderNote
              text={`Jumped from p. ${jumpGuard.backTo.page + 1}`}
              actions={[
                { label: "Back", onPress: () => backToSpot(jumpGuard.backTo) },
                { label: "Save this spot", onPress: jumpGuard.save },
              ]}
            />
          ) : bookmarkJustHidden ? (
            <ReaderNote
              text="Bookmark hidden for this book"
              actions={[
                {
                  label: "Show again",
                  onPress: () => {
                    changeBookSettings({ bookmarkHidden: false });
                    setBookmarkJustHidden(false);
                  },
                },
              ]}
            />
          ) : (
            continuedFrom !== null &&
            book.location !== null && (
              <ReaderNote
                text={`Continued from ${continuedFrom.deviceName} · p. ${book.location.page + 1}`}
                actions={
                  continuedFrom.localLocation === null
                    ? []
                    : [
                        {
                          label: `Back to p. ${continuedFrom.localLocation.page + 1}`,
                          onPress: () => backToSpot(continuedFrom.localLocation),
                        },
                      ]
                }
              />
            )
          )}
          <ReaderToolbar
            shown={toolbarShown}
            bottomInset={insets.bottom}
            title={book.title}
            onBack={() => router.back()}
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
            onShowSettings={() => setShowSettings(true)}
            onShowDevices={userId === null ? null : () => setShowDevices((shown) => !shown)}
            saveSpotStatus={saveSpot.status}
            onSaveSpot={userId === null ? null : saveSpot.saveSpot}
          />
          <ReaderSettingsModal
            visible={showSettings}
            settings={settings}
            onChange={changeSettings}
            onClose={() => setShowSettings(false)}
            onEditBlockedAreas={() => {
              setShowSettings(false);
              setEditingBlockedAreas(true);
            }}
          />
          {showDevices && (
            <BookSpotsPanel
              contentHash={book.contentHash}
              currentPage={currentPage}
              onGoToSpot={(location) => {
                backToSpot(location);
                setShowDevices(false);
              }}
              onClose={() => setShowDevices(false)}
            />
          )}
        </View>
      </View>
    );
  }

  return (
    <View style={styles.centered}>
      <Text>
        {book.status === "loading" ? "Opening book…" : book.message}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  reader: {
    flex: 1,
  },
  pages: {
    flex: 1,
    // Clips the hidden toolbar, which sits just above the pages.
    overflow: "hidden",
  },
  centered: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 16,
  },
});

/**
 * The spot the book opens at: another device's newer spot when the server names one in time,
 * else this device's spot. Signed out, or without a device id or an answer, the book opens at
 * this device's spot.
 */
async function pickOpeningSpot(
  contentHash: Schema_LibraryBook["contentHash"],
  local: Parameters<typeof openingSpot_pick>[0]["local"],
  signedIn: boolean,
) {
  const localSpot = openingSpot_local(local);
  if (!signedIn) return localSpot;

  const [deviceError, device] = await service_device_get();
  if (deviceError) {
    console.warn("Reading this device's id failed", deviceError.reason);
    return localSpot;
  }

  const [spotsError, result] = await service_bookSpots_list({ orpc: orpcClient }, { contentHash });
  if (spotsError) {
    console.warn("Loading the book's spots failed", spotsError.reason);
    return localSpot;
  }

  return openingSpot_pick({ local, spots: result.spots, deviceId: device.id });
}

function bookOpenErrorMessage(
  reason:
    | ErrValue<Awaited<ReturnType<typeof service_library_load>>>["reason"]
    | ErrValue<Awaited<ReturnType<typeof service_localTracking_get>>>["reason"],
): string {
  switch (reason) {
    case "library/load/load-failed":
      return "The library on this device cannot be read.";
    case "local-tracking/get/load-failed":
      return "Your spot in this book cannot be read.";
    default:
      return exhaustiveGuard(reason);
  }
}
