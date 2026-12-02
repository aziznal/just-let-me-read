import { constants_bookFile } from "@jlmr/shared/modules/library/constants";
import { lastRead_pick } from "@jlmr/shared/modules/tracking/last-read";
import { exhaustiveGuard } from "@jlmr/shared/result";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { type DragEvent, useCallback, useEffect, useRef, useState } from "react";

import { authClient } from "#/integrations/better-auth/client.ts";
import { JlmrButton } from "#/lib/ui/JlmrButton.tsx";
import { type BookUploadSnapshot, bookUploadSender_add } from "#/modules/library/book-upload-sender.ts";
import { clientFn_getLastRead, clientFn_listBooks } from "#/modules/library/client-fn.ts";
import { BookRow } from "#/modules/library/components/BookRow.tsx";
import { ContinueReadingRow } from "#/modules/library/components/ContinueReadingRow.tsx";
import { LibraryNotice } from "#/modules/library/components/LibraryNotice.tsx";
import { useBookUploads } from "#/modules/library/hooks/use-book-uploads.ts";
import { useSyncNow } from "#/modules/library/hooks/use-sync-now.ts";
import { service_browserDevice_get } from "#/modules/device/services/get-browser-device.ts";
import { service_localTracking_getLastRead } from "#/modules/tracking/services/get-local-tracking-last-read.ts";

export const Route = createFileRoute("/_app/")({
  head: () => ({ meta: [{ title: "Library · Just Let Me Read" }] }),
  component: Library,
});

function Library() {
  const { userId } = Route.useRouteContext();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const books = useQuery(clientFn_listBooks());
  const serverLastRead = useQuery(clientFn_getLastRead());
  const uploads = useBookUploads();
  const [notice, setNotice] = useState<string | null>(null);
  const dismissNotice = useCallback(() => setNotice(null), []);
  const { syncing, syncNow } = useSyncNow(userId, (synced) =>
    setNotice(synced ? "Everything is synced." : "Sync did not finish. Check your connection and try again."),
  );
  const [dragging, setDragging] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  // Read once per visit, so the "Continue reading" row is fresh after closing a book.
  const [localLastRead] = useState(() => service_localTracking_getLastRead({ userId }));
  const [device] = useState(() => {
    const [deviceError, browserDevice] = service_browserDevice_get();
    if (deviceError) console.warn("Reading this browser's device id failed", deviceError.reason);
    return browserDevice;
  });

  // A confirmed upload joins the list.
  useEffect(() => {
    if (uploads.confirmed === 0) return;
    void queryClient.invalidateQueries({ queryKey: clientFn_listBooks().queryKey });
  }, [uploads.confirmed, queryClient]);

  // Each finished batch says what it skipped or failed on.
  useEffect(() => {
    if (uploads.lastBatch === null) return;
    setNotice(uploadBatchMessage(uploads.lastBatch));
  }, [uploads.lastBatch]);

  const uploadedBooks = (books.data?.books ?? []).filter((book) => book.uploadedAt !== null);
  const localBook = uploadedBooks.find((book) => book.contentHash === localLastRead?.contentHash);
  const continueReading = lastRead_pick({
    local: localLastRead !== null && localBook !== undefined ? { ...localLastRead, book: localBook } : null,
    server: serverLastRead.data?.lastRead ?? null,
    books: uploadedBooks,
    deviceId: device?.id ?? null,
  });

  function addFiles(files: FileList | null) {
    const pdfs = Array.from(files ?? []).filter(
      (file) => file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf"),
    );
    if (pdfs.length === 0) {
      setNotice("Only PDF files can be added.");
      return;
    }
    bookUploadSender_add(pdfs);
  }

  function onDrop(event: DragEvent) {
    event.preventDefault();
    setDragging(false);
    addFiles(event.dataTransfer.files);
  }

  async function signOut() {
    await authClient.signOut();
    queryClient.clear();
    await navigate({ to: "/sign-in" });
  }

  return (
    <div
      className="relative flex min-h-screen flex-col"
      onDragOver={(event) => {
        // Only a drag that carries files counts, so dragging a link around the page does nothing.
        if (!event.dataTransfer.types.includes("Files")) return;
        event.preventDefault();
        setDragging(true);
      }}
      onDragLeave={(event) => {
        // Leaving a child element fires dragleave too. Only leaving the page ends the drag.
        if (event.relatedTarget === null) setDragging(false);
      }}
      onDrop={onDrop}
    >
      <header className="flex items-center gap-2 border-b border-border px-4 py-3">
        <h1 className="flex-1 text-heading2">Library</h1>
        <JlmrButton variant="text" disabled={syncing} onClick={() => void syncNow()}>
          {syncing ? "Syncing…" : "Sync"}
        </JlmrButton>
        <JlmrButton variant="text" onClick={() => void signOut()}>
          Sign out
        </JlmrButton>
        <JlmrButton variant="primary" onClick={() => fileInput.current?.click()}>
          Add books
        </JlmrButton>
        <input
          ref={fileInput}
          type="file"
          accept="application/pdf,.pdf"
          multiple
          hidden
          onChange={(event) => {
            addFiles(event.target.files);
            // Clearing the input lets the reader pick the same file again.
            event.target.value = "";
          }}
        />
      </header>

      <LibraryNotice message={notice} onDismiss={dismissNotice} />
      {continueReading !== null && (
        <ContinueReadingRow
          book={continueReading.book}
          page={continueReading.page}
          deviceName={continueReading.deviceName}
        />
      )}

      <main className="flex-1">
        {uploads.current !== null && (
          <BookRow
            title={uploads.current.fileName}
            pageCount={null}
            label={`Uploading ${uploads.current.percent}%${uploads.queued > 0 ? ` · ${uploads.queued} waiting` : ""}`}
            contentHash={null}
          />
        )}
        {books.isPending && <p className="p-4 text-muted">Loading your books…</p>}
        {books.isError && <p className="p-4 text-danger">{books.error.message}</p>}
        {books.data?.books.length === 0 && uploads.current === null && (
          <p className="p-4 text-muted">No books yet. Drop a PDF here, or use Add books.</p>
        )}
        {books.data?.books.map((book) => (
          <BookRow
            key={book.contentHash}
            title={book.title}
            pageCount={book.pageCount}
            // A book read on a device whose PDF that device has not uploaded yet.
            label={book.uploadedAt === null ? "Not uploaded yet" : null}
            contentHash={book.uploadedAt === null ? null : book.contentHash}
          />
        ))}
      </main>

      {dragging && (
        <div className="pointer-events-none absolute inset-0 z-note flex items-center justify-center border-2 border-dashed border-foreground bg-background/90">
          <p className="text-heading3">Drop PDFs to add them to your library</p>
        </div>
      )}
    </div>
  );
}

/** Null when the batch uploaded everything. */
function uploadBatchMessage(batch: NonNullable<BookUploadSnapshot["lastBatch"]>): string | null {
  const firstFailure = batch.failed[0];
  if (firstFailure !== undefined) {
    const others = batch.failed.length - 1;
    return `“${firstFailure.fileName}”: ${uploadFailureMessage(firstFailure.reason)}${others > 0 ? ` ${others} more could not be added.` : ""}`;
  }
  if (batch.alreadyUploaded.length === 1) return `“${batch.alreadyUploaded[0]}” is already in your library.`;
  if (batch.alreadyUploaded.length > 1) return `${batch.alreadyUploaded.length} of the PDFs are already in your library.`;
  return null;
}

function uploadFailureMessage(
  reason: NonNullable<BookUploadSnapshot["lastBatch"]>["failed"][number]["reason"],
): string {
  switch (reason) {
    case "browser-book/upload/too-large":
      return `The PDF is larger than ${constants_bookFile.MAX_BYTES / 1024 / 1024} MB.`;
    case "browser-book/upload/read-failed":
    case "browser-book/upload/hash-failed":
    case "browser-book/upload/page-count-failed":
      return "The PDF cannot be read.";
    case "browser-book/upload/invalid-book":
      return "The PDF cannot be added to the library.";
    case "browser-book/upload/start-request-failed":
    case "browser-book/upload/put-failed":
    case "browser-book/upload/finish-request-failed":
      return "The server cannot be reached. Check your connection and try again.";
    case "browser-book/upload/start-rejected":
    case "browser-book/upload/put-rejected":
    case "browser-book/upload/finish-rejected":
      return "The server refused the upload.";
    default:
      return exhaustiveGuard(reason);
  }
}
