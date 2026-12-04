import { jlmrDate_isoInstantNow } from "@jlmr/shared/date-and-time/iso-instant";
import type { Schema_User } from "@jlmr/shared/modules/auth/schemas/user";
import { type Schema_Book, schema_book } from "@jlmr/shared/modules/library/schemas/book";
import type { Schema_ReadingLocation } from "@jlmr/shared/modules/reader/schemas/reading-location";
import { ReaderThemes, readerTheme_isDark } from "@jlmr/shared/modules/reader/types/reader-theme";
import { openingSpot_local, openingSpot_pick, type StoppedAt } from "@jlmr/shared/modules/tracking/opening-spot";
import { okOrThrow } from "@jlmr/shared/result";
import { libraryBook_title } from "@jlmr/shared/modules/library/library-book";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import type { PDFDocumentLoadingTask, PDFDocumentProxy } from "pdfjs-dist";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

import { orpcClient } from "#/integrations/orpc/client.ts";
import { loadPdfjs } from "#/integrations/pdfjs/pdfjs.ts";
import { service_browserDevice_get } from "#/modules/device/services/get-browser-device.ts";
import { clientFn_listBooks } from "#/modules/library/client-fn.ts";
import { BookmarkRibbon } from "#/modules/reader/components/BookmarkRibbon.tsx";
import type { ToolbarLabActions, ToolbarLabVariant } from "#/modules/reader/components/lab/toolbar-lab.ts";
import { toolbarLab_find } from "#/modules/reader/components/lab/toolbar-lab-variants.tsx";
import { ToolbarLabSwitcher } from "#/modules/reader/components/lab/ToolbarLabSwitcher.tsx";
import { BookSpotsPanel } from "#/modules/reader/components/BookSpotsPanel.tsx";
import { PageList, type PageListHandle } from "#/modules/reader/components/PageList.tsx";
import { ReaderFrame } from "#/modules/reader/components/ReaderFrame.tsx";
import { ReaderNote } from "#/modules/reader/components/ReaderNote.tsx";
import { ReaderSettingsDialog } from "#/modules/reader/components/ReaderSettingsDialog.tsx";
import { ReaderToolbar } from "#/modules/reader/components/ReaderToolbar.tsx";
import { constants_readerNote } from "#/modules/reader/constants.ts";
import { contentBounds_findMarginBand, type HorizontalBand } from "#/modules/reader/content-bounds.ts";
import type { PageSize } from "#/modules/reader/page-layout.ts";
import {
  type BookReaderSettings,
  bookReaderSettings_load,
  bookReaderSettings_save,
} from "#/modules/reader/book-reader-settings.ts";
import { type ReaderSettings, readerSettings_load, readerSettings_save } from "#/modules/reader/reader-settings.ts";
import { useJumpGuard } from "#/modules/tracking/hooks/use-jump-guard.ts";
import { useReadingSessionTracking } from "#/modules/tracking/hooks/use-reading-session-tracking.ts";
import { useSaveSpot } from "#/modules/tracking/hooks/use-save-spot.ts";
import { service_localTracking_get } from "#/modules/tracking/services/get-local-tracking.ts";
import { service_localTracking_save } from "#/modules/tracking/services/save-local-tracking.ts";
import { service_bookSpots_list } from "#/modules/tracking/services/list-book-spots.ts";

export const Route = createFileRoute("/_app/reader/$contentHash")({
  // `toolbar` picks a toolbar lab variant (card 07). The lab page at /lab/toolbar links here.
  validateSearch: (search: Record<string, unknown>): { toolbar?: string } =>
    typeof search.toolbar === "string" && toolbarLab_find(search.toolbar) !== null ? { toolbar: search.toolbar } : {},
  component: Reader,
});

type ContinuedFrom = NonNullable<ReturnType<typeof openingSpot_pick>["continuedFrom"]>;

type OpenBook =
  | { status: "loading" }
  | {
      status: "ready";
      book: Schema_Book;
      pdf: PDFDocumentProxy;
      pageSizes: PageSize[];
      location: Schema_ReadingLocation | null;
    }
  | { status: "error"; message: string };

function Reader() {
  const { userId } = Route.useRouteContext();
  const { contentHash: contentHashParam } = Route.useParams();
  const { toolbar } = Route.useSearch();
  const contentHash = schema_book.shape.contentHash.safeParse(contentHashParam).data ?? null;
  const books = useQuery(clientFn_listBooks());
  const listed = books.data?.books.find((candidate) => candidate.contentHash === contentHash);

  if (contentHash === null || (books.isSuccess && (listed === undefined || listed.uploadedAt === null))) {
    return <ReaderMessage text="This book is not in your library, or its file is not uploaded yet." />;
  }
  if (books.isError) return <ReaderMessage text={books.error.message} />;
  if (listed === undefined) return <ReaderMessage text="Opening book…" />;

  return (
    <OpenedReader
      key={contentHash}
      userId={userId}
      labVariant={toolbarLab_find(toolbar)}
      book={{ contentHash: listed.contentHash, title: libraryBook_title(listed), pageCount: listed.pageCount }}
    />
  );
}

function OpenedReader({
  userId,
  book: listedBook,
  labVariant,
}: {
  userId: Schema_User["id"];
  book: Schema_Book;
  labVariant: ToolbarLabVariant | null;
}) {
  // The first copy stays, so a library refetch never reopens the PDF.
  const [book] = useState(listedBook);
  const [open, setOpen] = useState<OpenBook>({ status: "loading" });
  const [settings, setSettings] = useState<ReaderSettings>(readerSettings_load);
  const [bookSettings, setBookSettings] = useState<BookReaderSettings>(() => bookReaderSettings_load(book.contentHash));
  const [currentPage, setCurrentPage] = useState(0);
  const [showDevices, setShowDevices] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [continuedFrom, setContinuedFrom] = useState<ContinuedFrom | null>(null);
  // Set right after the reader hides the ribbon, for the note that offers to show the ribbon again.
  const [bookmarkJustHidden, setBookmarkJustHidden] = useState(false);
  const [stoppedAt, setStoppedAt] = useState<StoppedAt | null>(null);
  // A lab note names the toolbar variant on open, or an action the reader does not have yet.
  const [labNote, setLabNote] = useState<string | null>(
    labVariant === null ? null : `${labVariant.name} · ${labVariant.from}. Click the middle of the page for the toolbar.`,
  );
  // The text band of the bookmark's page, so the ribbon can hang in an empty margin.
  const [bookmarkBand, setBookmarkBand] = useState<{ pageIndex: number; band: HorizontalBand } | null>(null);
  // The last spot the jump guard committed. "Save spot" moves the bookmark there.
  const committed = useRef<Schema_ReadingLocation | null>(null);
  const pageList = useRef<PageListHandle>(null);
  const darkMode = readerTheme_isDark(settings.theme, useSystemDark());
  const ready = open.status === "ready" ? open : null;
  const tracking = useReadingSessionTracking(ready, userId);
  // A settle reaches local tracking and the session tracker only once the jump guard commits it.
  const jumpGuard = useJumpGuard(ready === null ? null : { contentHash: book.contentHash, location: ready.location }, (location) => {
    const [saveError] = service_localTracking_save({ userId, contentHash: book.contentHash, location });
    if (saveError) console.warn("Saving local tracking failed", saveError.reason);
    committed.current = location;
    tracking.onSettle(location);
  });
  const saveSpot = useSaveSpot(jumpGuard.save, tracking.saveNow, () => {
    if (committed.current !== null) {
      setStoppedAt({ location: committed.current, at: jlmrDate_isoInstantNow(), deviceName: null });
    }
  });

  useEffect(() => {
    let loadingTask: PDFDocumentLoadingTask | null = null;
    let cancelled = false;

    (async () => {
      const download = okOrThrow(await orpcClient.library.getDownloadUrl({ contentHash: book.contentHash }));
      const pdfjs = await loadPdfjs();
      loadingTask = pdfjs.getDocument({ url: download.url });
      const pdf = await loadingTask.promise;
      const pageSizes = await Promise.all(
        Array.from({ length: pdf.numPages }, async (_, index) => {
          const viewport = (await pdf.getPage(index + 1)).getViewport({ scale: 1 });
          return { width: viewport.width, height: viewport.height };
        }),
      );
      const opening = await pickOpeningSpot(userId, book.contentHash);
      if (cancelled) return;
      setContinuedFrom(opening.continuedFrom);
      setStoppedAt(opening.stoppedAt);
      setOpen({ status: "ready", book, pdf, pageSizes, location: opening.location });
    })().catch((error: unknown) => {
      if (cancelled) return;
      console.warn("Opening the book failed", error);
      setOpen({ status: "error", message: error instanceof Error ? error.message : "The book cannot be opened." });
    });

    return () => {
      cancelled = true;
      void loadingTask?.destroy();
    };
  }, [userId, book]);

  useEffect(() => {
    if (continuedFrom === null) return;
    const timer = setTimeout(() => setContinuedFrom(null), constants_readerNote.VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [continuedFrom]);

  useEffect(() => {
    if (!bookmarkJustHidden) return;
    const timer = setTimeout(() => setBookmarkJustHidden(false), constants_readerNote.VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [bookmarkJustHidden]);

  const bookmarkPage = stoppedAt?.location.page ?? null;
  useEffect(() => {
    if (ready === null || bookmarkPage === null) return;
    let cancelled = false;
    contentBounds_findMarginBand(ready.pdf, bookmarkPage)
      .then((band) => {
        if (!cancelled) setBookmarkBand({ pageIndex: bookmarkPage, band });
      })
      .catch((error: unknown) => console.warn("Finding the bookmark page's margins failed", error));
    return () => {
      cancelled = true;
    };
  }, [ready, bookmarkPage]);

  function changeSettings(change: Partial<ReaderSettings>) {
    const changed = { ...settings, ...change };
    setSettings(changed);
    readerSettings_save(changed);
  }

  function changeBookSettings(change: Partial<BookReaderSettings>) {
    const changed = { ...bookSettings, ...change };
    setBookSettings(changed);
    bookReaderSettings_save(book.contentHash, changed);
  }

  useEffect(() => {
    if (labNote === null) return;
    const timer = setTimeout(() => setLabNote(null), constants_readerNote.VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [labNote]);

  if (ready === null) {
    return <ReaderMessage text={open.status === "error" ? open.message : "Opening book…"} />;
  }

  function backToSpot(location: Schema_ReadingLocation | null) {
    if (location !== null) {
      jumpGuard.expect(location);
      pageList.current?.goToLocation(location);
    }
    setContinuedFrom(null);
  }

  function fitMargins(pdf: PDFDocumentProxy) {
    contentBounds_findMarginBand(pdf, currentPage)
      .then((band) => pageList.current?.zoomToFit(band.left, band.right))
      .catch((error: unknown) => console.warn("Fit margins failed", error));
  }

  const labActions: ToolbarLabActions = {
    title: book.title,
    currentPage,
    pageCount: ready.pageSizes.length,
    goToPage: (pageIndex) => pageList.current?.goToPage(pageIndex),
    zoom,
    zoomBy: (factor) => pageList.current?.zoomBy(factor),
    fitWidth: () => pageList.current?.zoomToFit(0, 1),
    fitMargins: () => fitMargins(ready.pdf),
    center: () => pageList.current?.zoomToCenter(),
    scrollStep: bookSettings.scrollStepPx,
    setScrollStep: (scrollStepPx) => changeBookSettings({ scrollStepPx }),
    saveSpotStatus: saveSpot.status,
    saveSpot: saveSpot.saveSpot,
    showDevices: () => setShowDevices((shown) => !shown),
    showSettings: () => setShowSettings(true),
    theme: settings.theme,
    setTheme: (theme) => changeSettings({ theme }),
    dark: darkMode,
    toggleDark: () => changeSettings({ theme: darkMode ? ReaderThemes.Light : ReaderThemes.Dark }),
    notBuilt: (action) => setLabNote(`${action} is not built yet.`),
  };

  return (
    <ReaderFrame
      revealOnHover={settings.toolbarHoverReveal}
      toolbar={(visible) =>
        labVariant !== null ? (
          labVariant.render({ actions: labActions, visible })
        ) : (
          <ReaderToolbar
            visible={visible}
            title={book.title}
            currentPage={currentPage}
            pageCount={ready.pageSizes.length}
            onGoToPage={(pageIndex) => pageList.current?.goToPage(pageIndex)}
            zoom={zoom}
            onZoomBy={(factor) => pageList.current?.zoomBy(factor)}
            onFitWidth={() => pageList.current?.zoomToFit(0, 1)}
            onFitMargins={() => fitMargins(ready.pdf)}
            onCenter={() => pageList.current?.zoomToCenter()}
            theme={settings.theme}
            onThemeChange={(theme) => changeSettings({ theme })}
            onShowDevices={() => setShowDevices((shown) => !shown)}
            onShowSettings={() => setShowSettings(true)}
            saveSpotStatus={saveSpot.status}
            onSaveSpot={saveSpot.saveSpot}
          />
        )
      }
    >
      <title>{`${book.title} · Just Let Me Read`}</title>
      <PageList
        ref={pageList}
        pdf={ready.pdf}
        pageSizes={ready.pageSizes}
        axisMode={settings.axisMode}
        darkMode={darkMode}
        scrollStep={bookSettings.scrollStepPx}
        smoothScroll={settings.smoothScroll}
        forceWheelStep={settings.forceWheelStep}
        onPageChange={setCurrentPage}
        onZoomChange={setZoom}
        initialLocation={ready.location}
        onLocationChange={jumpGuard.onSettle}
        pageOverlay={
          stoppedAt === null || bookSettings.bookmarkHidden
            ? null
            : {
                pageIndex: stoppedAt.location.page,
                render: (page) => (
                  <BookmarkRibbon
                    stoppedAt={stoppedAt}
                    page={page}
                    textBand={bookmarkBand?.pageIndex === stoppedAt.location.page ? bookmarkBand.band : null}
                    onHide={() => {
                      changeBookSettings({ bookmarkHidden: true });
                      setBookmarkJustHidden(true);
                    }}
                  />
                ),
              }
        }
      />
      {labVariant !== null && <ToolbarLabSwitcher contentHash={book.contentHash} variantId={labVariant.id} />}
      {labNote !== null ? (
        <ReaderNote text={labNote} actions={[]} />
      ) : jumpGuard.backTo !== null ? (
        <ReaderNote
          text={`Jumped from p. ${jumpGuard.backTo.page + 1}`}
          actions={[
            { label: "Back", onPress: () => backToSpot(jumpGuard.backTo) },
            { label: "Save this spot", onPress: saveSpot.saveSpot },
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
        ready.location !== null && (
          <ReaderNote
            text={`Continued from ${continuedFrom.deviceName} · p. ${ready.location.page + 1}`}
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
      <ReaderSettingsDialog
        open={showSettings}
        settings={settings}
        onChange={changeSettings}
        scrollStep={bookSettings.scrollStepPx}
        onScrollStepChange={(scrollStepPx) => changeBookSettings({ scrollStepPx })}
        onClose={() => setShowSettings(false)}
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
    </ReaderFrame>
  );
}

const systemDarkQuery = "(prefers-color-scheme: dark)";

/** Whether the device is set to dark. The value updates when the reader changes the device setting. */
function useSystemDark(): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const query = window.matchMedia(systemDarkQuery);
      query.addEventListener("change", onChange);
      return () => query.removeEventListener("change", onChange);
    },
    () => window.matchMedia(systemDarkQuery).matches,
  );
}

function ReaderMessage({ text }: { text: string }) {
  return (
    <main className="flex h-screen flex-col items-center justify-center gap-4 p-4">
      <p>{text}</p>
      <Link to="/" className="underline">
        Back to the library
      </Link>
    </main>
  );
}

/**
 * The spot the book opens at: another device's newer spot when the server names one in time,
 * else this browser's spot. Without a device id or an answer, the book opens at
 * this browser's spot.
 */
async function pickOpeningSpot(userId: Schema_User["id"], contentHash: Schema_Book["contentHash"]) {
  const local = service_localTracking_get({ userId, contentHash });
  // Without the server's spots, the book opens at this browser's spot.
  const localSpot = openingSpot_local(local);

  const [deviceError, device] = service_browserDevice_get();
  if (deviceError) {
    console.warn("Reading this browser's device id failed", deviceError.reason);
    return localSpot;
  }

  const [spotsError, result] = await service_bookSpots_list({ orpc: orpcClient }, { contentHash });
  if (spotsError) {
    console.warn("Loading the book's spots failed", spotsError.reason);
    return localSpot;
  }

  return openingSpot_pick({ local, spots: result.spots, deviceId: device.id });
}
