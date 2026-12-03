import { schema_libraryLook } from "@jlmr/shared/modules/library/schemas/library-look";
import { constants_bookFile } from "@jlmr/shared/modules/library/constants";
import { exhaustiveGuard } from "@jlmr/shared/result";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { type DragEvent, type RefObject, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";

import { authClient } from "#/integrations/better-auth/client.ts";
import { type BookUploadSnapshot, bookUploadSender_add } from "#/modules/library/book-upload-sender.ts";
import {
  clientFn_getLibraryLook,
  clientFn_listBooks,
  clientFn_listShelves,
  clientFn_setBookShelf,
} from "#/modules/library/client-fn.ts";
import { CoversView } from "#/modules/library/components/CoversView.tsx";
import { DeleteBookDialog } from "#/modules/library/components/DeleteBookDialog.tsx";
import { EditBookDialog } from "#/modules/library/components/EditBookDialog.tsx";
import { LibraryBar } from "#/modules/library/components/LibraryBar.tsx";
import { LibraryNotice } from "#/modules/library/components/LibraryNotice.tsx";
import { NewShelfDialog } from "#/modules/library/components/NewShelfDialog.tsx";
import { PanesView } from "#/modules/library/components/PanesView.tsx";
import { ShelfView } from "#/modules/library/components/ShelfView.tsx";
import { ShelvesDialog } from "#/modules/library/components/ShelvesDialog.tsx";
import { constants_bookFlip } from "#/modules/library/constants.ts";
import { LibraryLookContext } from "#/modules/library/hooks/use-library-look.ts";
import { useBookUploads } from "#/modules/library/hooks/use-book-uploads.ts";
import { useSyncNow } from "#/modules/library/hooks/use-sync-now.ts";
import type { LibraryActions } from "#/modules/library/library-actions.ts";
import { type LibraryBook, libraryBook_from } from "@jlmr/shared/modules/library/library-book";
import { libraryShelves_group } from "@jlmr/shared/modules/library/library-shelves";
import { type BookOrder, BookOrders, isBookOrder } from "@jlmr/shared/modules/library/types/book-order";
import { LibraryShelfKinds } from "@jlmr/shared/modules/library/types/library-shelf-kind";
import { isLibraryView, type LibraryView, LibraryViews } from "@jlmr/shared/modules/library/types/library-view";

export const Route = createFileRoute("/_app/")({
  head: () => ({ meta: [{ title: "Library · Just Let Me Read" }] }),
  // The view and the order live in the address, so a reload or a shared link keeps them.
  // Both are optional, so a plain link to the library opens the shelf in title order.
  validateSearch: (search: Record<string, unknown>): { view?: LibraryView; order?: BookOrder } => ({
    view: typeof search.view === "string" && isLibraryView(search.view) ? search.view : undefined,
    order: typeof search.order === "string" && isBookOrder(search.order) ? search.order : undefined,
  }),
  component: Library,
});

const DEFAULT_LOOK = schema_libraryLook.parse({});

function Library() {
  const { userId } = Route.useRouteContext();
  const search = Route.useSearch();
  const view = search.view ?? LibraryViews.Shelf;
  const order = search.order ?? BookOrders.Title;
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const listed = useQuery(clientFn_listBooks());
  const listedShelves = useQuery(clientFn_listShelves());
  const savedLook = useQuery(clientFn_getLibraryLook());
  const uploads = useBookUploads();
  const [notice, setNotice] = useState<string | null>(null);
  const dismissNotice = useCallback(() => setNotice(null), []);
  const { syncing, syncNow } = useSyncNow(userId, (synced) =>
    setNotice(synced ? "Everything is synced." : "Sync did not finish. Check your connection and try again."),
  );
  const [dragging, setDragging] = useState(false);
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<LibraryBook | null>(null);
  const [deleting, setDeleting] = useState<LibraryBook | null>(null);
  const [newShelfFor, setNewShelfFor] = useState<LibraryBook | null>(null);
  const [editingShelves, setEditingShelves] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const viewsRef = useRef<HTMLDivElement>(null);
  const captureFlip = useBookFlip(viewsRef, view);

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

  const look = savedLook.data?.look ?? DEFAULT_LOOK;
  const shelves = useMemo(
    () =>
      libraryShelves_group({
        books: (listed.data?.books ?? []).map(libraryBook_from),
        shelves: listedShelves.data?.shelves ?? [],
        order,
        look,
      }),
    [listed.data, listedShelves.data, order, look],
  );
  const ownShelves = useMemo(() => listedShelves.data?.shelves ?? [], [listedShelves.data]);
  const bookCounts = useMemo(() => {
    const counts = new Map<(typeof ownShelves)[number]["id"], number>();
    for (const book of listed.data?.books ?? []) {
      if (book.shelfId !== null) counts.set(book.shelfId, (counts.get(book.shelfId) ?? 0) + 1);
    }
    return counts;
  }, [listed.data]);

  const { mutate: moveBook } = useMutation({
    ...clientFn_setBookShelf(),
    // The book moves at once. A failed save puts it back and says why.
    onMutate: async ({ contentHash, shelfId }) => {
      await queryClient.cancelQueries({ queryKey: clientFn_listBooks().queryKey });
      const before = queryClient.getQueryData(clientFn_listBooks().queryKey);
      queryClient.setQueryData(clientFn_listBooks().queryKey, (data) =>
        data === undefined
          ? data
          : { ...data, books: data.books.map((book) => (book.contentHash === contentHash ? { ...book, shelfId } : book)) },
      );
      return { before };
    },
    onError: (error, _input, context) => {
      if (context?.before !== undefined) queryClient.setQueryData(clientFn_listBooks().queryKey, context.before);
      setNotice(error.message);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: clientFn_listBooks().queryKey }),
  });

  const actions: LibraryActions = useMemo(
    () => ({
      shelves: ownShelves,
      onEdit: setEditing,
      onDelete: setDeleting,
      onMove: (contentHash, shelfId) => {
        const recent = shelves[0]?.kind === LibraryShelfKinds.Recent ? shelves[0].books : [];
        const book = recent.find((each) => each.contentHash === contentHash);
        // A recently read book stays on "Recently read" (card 11 LMD10), so the move would look like nothing happened.
        if (book !== undefined) {
          const name = ownShelves.find((shelf) => shelf.id === shelfId)?.name ?? "Unsorted";
          setNotice(`“${book.title}” goes to “${name}” once it leaves Recently read.`);
        }
        moveBook({ contentHash, shelfId });
      },
      onNewShelfFor: setNewShelfFor,
      onEditShelves: () => setEditingShelves(true),
    }),
    [ownShelves, shelves, moveBook],
  );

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
    // A book dragged between shelves carries no files, and its shelf handles the drop.
    if (!event.dataTransfer.types.includes("Files")) return;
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
    <LibraryLookContext.Provider value={look}>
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
        <LibraryBar
          query={query}
          onQuery={setQuery}
          view={view}
          onView={(next) => {
            captureFlip();
            void navigate({ to: "/", search: (previous) => ({ ...previous, view: next }) });
          }}
          order={order}
          onOrder={(next) => void navigate({ to: "/", search: (previous) => ({ ...previous, order: next }) })}
          syncing={syncing}
          onSync={() => void syncNow()}
          onAddBooks={() => fileInput.current?.click()}
          onEditShelves={() => setEditingShelves(true)}
          onSignOut={() => void signOut()}
        />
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

        <LibraryNotice message={notice} onDismiss={dismissNotice} />
        {uploads.current !== null && (
          <p className="border-b border-border bg-surface px-4 py-2 text-center text-small text-muted">
            Uploading “{uploads.current.fileName}” {uploads.current.percent}%
            {uploads.queued > 0 ? ` · ${uploads.queued} waiting` : ""}
          </p>
        )}

        <main ref={viewsRef} className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
          {listed.isPending && <p className="text-muted">Loading your books…</p>}
          {listed.isError && <p className="text-danger">{listed.error.message}</p>}
          {listedShelves.isError && <p className="text-danger">{listedShelves.error.message}</p>}
          {listed.data?.books.length === 0 && uploads.current === null && (
            <p className="text-muted">No books yet. Drop a PDF here, or use Add books.</p>
          )}
          {listed.data !== undefined && listed.data.books.length > 0 && (
            <>
              {view === LibraryViews.Shelf && <ShelfView shelves={shelves} query={query} actions={actions} />}
              {view === LibraryViews.Covers && <CoversView shelves={shelves} query={query} actions={actions} />}
              {view === LibraryViews.Panes && <PanesView shelves={shelves} query={query} actions={actions} />}
            </>
          )}
        </main>

        <EditBookDialog book={editing} onClose={() => setEditing(null)} />
        <DeleteBookDialog book={deleting} onClose={() => setDeleting(null)} />
        <NewShelfDialog book={newShelfFor} onClose={() => setNewShelfFor(null)} onMove={actions.onMove} />
        <ShelvesDialog
          open={editingShelves}
          onClose={() => setEditingShelves(false)}
          shelves={ownShelves}
          bookCounts={bookCounts}
        />

        {dragging && (
          <div className="pointer-events-none fixed inset-0 z-note flex items-center justify-center border-2 border-dashed border-foreground bg-background/90">
            <p className="text-heading3">Drop PDFs to add them to your library</p>
          </div>
        )}
      </div>
    </LibraryLookContext.Provider>
  );
}

/**
 * Moves each book from its place in the old view to its place in the new one (card 11 LMD13).
 * `capture` records where every book on screen sits before the view changes. After the change, each
 * book on screen starts at its old place and slides to its new one, animating `transform` and
 * `opacity` only. A switch mid-flight records the books where they are, so the move reverses from
 * there. Docs: https://developer.mozilla.org/en-US/docs/Web/API/Element/animate
 */
function useBookFlip(root: RefObject<HTMLElement | null>, view: LibraryView) {
  const before = useRef<Map<string, DOMRect> | null>(null);

  useLayoutEffect(() => {
    const rects = before.current;
    before.current = null;
    if (rects === null || root.current === null) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    for (const element of root.current.querySelectorAll<HTMLElement>("[data-book-flip]")) {
      const now = element.getBoundingClientRect();
      const was = rects.get(element.dataset.bookFlip ?? "");
      if (!bookFlip_onScreen(now) && (was === undefined || !bookFlip_onScreen(was))) continue;
      const from =
        was === undefined
          ? { transform: "scale(0.9)", opacity: 0 }
          : {
              // One scale for both axes, so a spine grows into a cover without stretching its text.
              transform: `translate(${was.left + was.width / 2 - (now.left + now.width / 2)}px, ${was.top + was.height / 2 - (now.top + now.height / 2)}px) scale(${was.height / now.height})`,
              opacity: 0.6,
            };
      element.animate([from, { transform: "none", opacity: 1 }], {
        duration: constants_bookFlip.DURATION_MS,
        easing: constants_bookFlip.EASING,
      });
    }
  }, [view, root]);

  return () => {
    const rects = new Map<string, DOMRect>();
    for (const element of root.current?.querySelectorAll<HTMLElement>("[data-book-flip]") ?? []) {
      // The rect includes a running animation's transform, so a reversal starts where the book is.
      const rect = element.getBoundingClientRect();
      if (bookFlip_onScreen(rect)) rects.set(element.dataset.bookFlip ?? "", rect);
    }
    before.current = rects;
  };
}

function bookFlip_onScreen(rect: DOMRect): boolean {
  return rect.bottom > 0 && rect.top < window.innerHeight && rect.width > 0;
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
