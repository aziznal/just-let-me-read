import type { Schema_ReadingLocation } from "@jlmr/shared/modules/reader/schemas/reading-location";
import { type ErrValue, exhaustiveGuard } from "@jlmr/shared/result";
import { Stack, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { StyleSheet, Text, useWindowDimensions, View } from "react-native";

import { authClient } from "@/integrations/better-auth/client";
import { appDb } from "@/integrations/drizzle/drizzle-client";
import { orpcClient } from "@/integrations/orpc/client";
import { service_device_get } from "@/modules/device/services/get-device";
import { openingSpot_pick } from "@/modules/tracking/opening-spot";
import { service_bookSpots_list } from "@/modules/tracking/services/list-book-spots";
import { useJumpGuard } from "@/modules/tracking/use-jump-guard";
import { useReadingSessionTracking } from "@/modules/tracking/use-reading-session-tracking";
import { schema_user } from "@jlmr/shared/modules/auth/schemas/user";

import PdfPages, { type PageSize } from "../../../modules/pdf-pages";
import { PageList, type PageListHandle } from "../../reader/PageList";
import { bookFileUri } from "../../modules/library/library-files";
import type { Schema_LibraryBook } from "../../modules/library/schemas/library-book";
import { service_library_load } from "../../modules/library/services/load-library";
import { service_localTracking_get } from "../../modules/tracking/services/get-local-tracking";
import { service_localTracking_save } from "../../modules/tracking/services/save-local-tracking";
import { findMarginBand } from "../../reader/contentBounds";
import {
  loadReaderSettings,
  type ReaderSettings,
  saveReaderSettings,
} from "../../reader/readerSettings";
import { BookSpotsPanel } from "../../reader/BookSpotsPanel";
import { ReaderNote } from "../../reader/ReaderNote";
import { ReaderToolbar } from "../../reader/ReaderToolbar";

// How long the note about another device's spot stays up.
const CONTINUED_NOTE_MS = 6 * 1000;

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
  const { bookId } = useLocalSearchParams<{ bookId: string }>();
  const { width: screenWidth } = useWindowDimensions();
  const [book, setBook] = useState<Book>({ status: "loading" });
  const [settings, setSettings] = useState<ReaderSettings>({
    axisMode: "auto",
    darkMode: false,
  });
  const [currentPage, setCurrentPage] = useState(0);
  const [showDevices, setShowDevices] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [continuedFrom, setContinuedFrom] = useState<ContinuedFrom | null>(null);
  const pageList = useRef<PageListHandle>(null);
  const { data: session } = authClient.useSession();
  const userId = schema_user.shape.id.safeParse(session?.user.id).data ?? null;
  const onSettle = useReadingSessionTracking(book.status === "ready" ? book : null, userId);
  // A settle reaches local tracking and the session tracker only once the jump guard commits it.
  const jumpGuard = useJumpGuard(book.status === "ready" ? book : null, (location) => {
    if (book.status !== "ready") return;
    service_localTracking_save({ db: appDb() }, { bookId: book.id, location }).then(([saveError]) => {
      if (saveError) console.warn("Saving local tracking failed", saveError.reason);
    });
    onSettle(location);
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
        const uri = bookFileUri(found.id);
        const [loadedSettings, pageSizes, opening] = await Promise.all([
          loadReaderSettings(),
          PdfPages.getPageSizes(uri),
          pickOpeningSpot(found.contentHash, spot, userId !== null),
        ]);
        // Before the book is ready, so the pages never show with the default settings first.
        setSettings(loadedSettings);
        setContinuedFrom(opening.continuedFrom);
        setBook({
          status: "ready",
          id: found.id,
          contentHash: found.contentHash,
          title: found.title,
          uri,
          pageSizes,
          location: opening.location,
        });
      })
      .catch((error: unknown) => {
        setBook({ status: "error", message: String(error) });
      });
  }, [bookId, userId]);

  useEffect(() => {
    if (continuedFrom === null) return;
    const timer = setTimeout(() => setContinuedFrom(null), CONTINUED_NOTE_MS);
    return () => clearTimeout(timer);
  }, [continuedFrom]);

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

    async function fitMargins() {
      const band = await findMarginBand(uri, currentPage, pageSizes.length);
      pageList.current?.zoomToFit(band.left, band.right);
    }

    return (
      <View style={styles.reader}>
        <Stack.Screen options={{ title: book.title }} />
        <ReaderToolbar
          axisMode={settings.axisMode}
          onAxisModeChange={(axisMode) => changeSettings({ axisMode })}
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
          darkMode={settings.darkMode}
          onDarkModeChange={(darkMode) => changeSettings({ darkMode })}
          onShowDevices={userId === null ? null : () => setShowDevices((shown) => !shown)}
        />
        {/* The notes and the device list sit over the pages, below the toolbar. */}
        <View style={styles.pages}>
          <PageList
            ref={pageList}
            bookUri={book.uri}
            pageSizes={book.pageSizes}
            width={screenWidth}
            axisMode={settings.axisMode}
            darkMode={settings.darkMode}
            onPageChange={setCurrentPage}
            onZoomChange={setZoom}
            initialLocation={book.location}
            onLocationChange={jumpGuard.onSettle}
          />
          {jumpGuard.backTo !== null ? (
            <ReaderNote
              text={`Jumped from p. ${jumpGuard.backTo.page + 1}`}
              action={{ label: "Back", onPress: () => backToSpot(jumpGuard.backTo) }}
            />
          ) : (
            continuedFrom !== null &&
            book.location !== null && (
              <ReaderNote
                text={`Continued from ${continuedFrom.deviceName} · p. ${book.location.page + 1}`}
                action={
                  continuedFrom.localLocation === null
                    ? null
                    : {
                        label: `Back to p. ${continuedFrom.localLocation.page + 1}`,
                        onPress: () => backToSpot(continuedFrom.localLocation),
                      }
                }
              />
            )
          )}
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
  const localSpot = { location: local.location, continuedFrom: null };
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
