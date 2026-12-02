import {
  schema_deleteBook,
  schema_editBook,
  schema_finishUpload,
  schema_getDownloadUrl,
  schema_listBookSpots,
  schema_setBookShelf,
  schema_startUpload,
} from "@jlmr/shared/modules/library/schemas/book";
import { schema_saveLibraryLook } from "@jlmr/shared/modules/library/schemas/library-look";
import {
  schema_createShelf,
  schema_deleteShelf,
  schema_renameShelf,
  schema_reorderShelves,
} from "@jlmr/shared/modules/library/schemas/shelf";
import { err, exhaustiveGuard, ok } from "@jlmr/shared/result";

import { procedure_protected } from "#/integrations/orpc/procedure.ts";
import { service_storage_deleteObject } from "#/lib/modules/storage/services/delete-storage-object.ts";
import { tryCatchDbTransaction } from "#/lib/try-catch-db.ts";
import { bookFile_key } from "#/modules/library/book-file.ts";
import { service_library_clearShelf } from "#/modules/library/services/clear-library-shelf.ts";
import { service_shelf_create } from "#/modules/library/services/create-library-shelf.ts";
import { service_library_deleteBook } from "#/modules/library/services/delete-library-book.ts";
import { service_shelf_delete } from "#/modules/library/services/delete-library-shelf.ts";
import { service_library_editBook } from "#/modules/library/services/edit-library-book.ts";
import { service_library_finishUpload } from "#/modules/library/services/finish-library-upload.ts";
import { service_library_getDownloadUrl } from "#/modules/library/services/get-library-download-url.ts";
import { service_libraryLook_get } from "#/modules/library/services/get-library-look.ts";
import { service_library_listBooks } from "#/modules/library/services/list-library-books.ts";
import { service_shelf_list } from "#/modules/library/services/list-library-shelves.ts";
import { service_shelf_rename } from "#/modules/library/services/rename-library-shelf.ts";
import { service_shelf_reorder } from "#/modules/library/services/reorder-library-shelves.ts";
import { service_libraryLook_save } from "#/modules/library/services/save-library-look.ts";
import { service_library_setBookShelf } from "#/modules/library/services/set-library-book-shelf.ts";
import { service_library_startUpload } from "#/modules/library/services/start-library-upload.ts";
import { service_readingSession_deleteBookSessions } from "#/modules/reading-session/services/delete-reading-session-book-sessions.ts";
import { service_readingSession_getLastRead } from "#/modules/reading-session/services/get-reading-session-last-read.ts";
import { service_readingSession_listBookSpots } from "#/modules/reading-session/services/list-reading-session-book-spots.ts";

export const orpc_listBookSpots = procedure_protected
  .route({ method: "GET" })
  .input(schema_listBookSpots)
  .handler(async ({ context: { auth, db }, input }) => {
    const [listErr, result] = await service_readingSession_listBookSpots(
      { db },
      { userId: auth.userId, contentHash: input.contentHash },
    );

    if (listErr) {
      const reason = listErr.reason;

      switch (reason) {
        case "reading-session/list-book-spots/load-failed":
          return err({ reason, message: "The reading spots for this book cannot be loaded." });
        default:
          return exhaustiveGuard(reason);
      }
    }

    return ok(result);
  });

export const orpc_getLastRead = procedure_protected
  .route({ method: "GET" })
  .handler(async ({ context: { auth, db } }) => {
    const [loadErr, result] = await service_readingSession_getLastRead({ db }, { userId: auth.userId });

    if (loadErr) {
      const reason = loadErr.reason;

      switch (reason) {
        case "reading-session/get-last-read/load-failed":
          return err({ reason, message: "The last book you read cannot be loaded." });
        default:
          return exhaustiveGuard(reason);
      }
    }

    return ok(result);
  });

export const orpc_startUpload = procedure_protected
  .input(schema_startUpload)
  .handler(async ({ context: { auth, db }, input }) => {
    const [startErr, result] = await service_library_startUpload({ db }, { userId: auth.userId, book: input });

    if (startErr) {
      const reason = startErr.reason;

      switch (reason) {
        case "library/start-upload/save-failed":
        case "library/start-upload/update-failed":
          return err({ reason, message: "The book cannot be saved on the server." });
        case "library/start-upload/presign-failed":
          return err({ reason, message: "The upload cannot be started." });
        default:
          return exhaustiveGuard(reason);
      }
    }

    return ok(result);
  });

export const orpc_finishUpload = procedure_protected
  .input(schema_finishUpload)
  .handler(async ({ context: { auth, db }, input }) => {
    const [finishErr, result] = await service_library_finishUpload(
      { db },
      { userId: auth.userId, contentHash: input.contentHash },
    );

    if (finishErr) {
      const reason = finishErr.reason;

      switch (reason) {
        case "library/finish-upload/not-found":
          return err({ reason, message: "The server has no such book. Start the upload first." });
        case "library/finish-upload/file-missing":
          return err({ reason, message: "The uploaded file has not arrived." });
        case "library/finish-upload/file-mismatch":
          return err({ reason, message: "The uploaded file does not match the book." });
        case "library/finish-upload/load-failed":
        case "library/finish-upload/file-check-failed":
        case "library/finish-upload/update-failed":
          return err({ reason, message: "The upload cannot be confirmed." });
        default:
          return exhaustiveGuard(reason);
      }
    }

    return ok(result);
  });

export const orpc_listBooks = procedure_protected
  .route({ method: "GET" })
  .handler(async ({ context: { auth, db } }) => {
    const [listErr, result] = await service_library_listBooks({ db }, { userId: auth.userId });

    if (listErr) {
      const reason = listErr.reason;

      switch (reason) {
        case "library/list-books/load-failed":
          return err({ reason, message: "Your books cannot be loaded." });
        default:
          return exhaustiveGuard(reason);
      }
    }

    return ok(result);
  });

export const orpc_getDownloadUrl = procedure_protected
  .route({ method: "GET" })
  .input(schema_getDownloadUrl)
  .handler(async ({ context: { auth, db }, input }) => {
    const [getErr, result] = await service_library_getDownloadUrl(
      { db },
      { userId: auth.userId, contentHash: input.contentHash },
    );

    if (getErr) {
      const reason = getErr.reason;

      switch (reason) {
        case "library/get-download-url/not-found":
          return err({ reason, message: "The server has no such book." });
        case "library/get-download-url/not-uploaded":
          return err({ reason, message: "This book's file is not on the server yet." });
        case "library/get-download-url/load-failed":
        case "library/get-download-url/presign-failed":
          return err({ reason, message: "The download cannot be started." });
        default:
          return exhaustiveGuard(reason);
      }
    }

    return ok(result);
  });

// Deletes the book on every device: its reading sessions, its row and its PDF. Other devices find
// the book missing from listBooks on their next sync and remove their own copies.
export const orpc_deleteBook = procedure_protected
  .input(schema_deleteBook)
  .handler(async ({ context: { auth, db }, input }) => {
    const args = { userId: auth.userId, contentHash: input.contentHash };
    const [deleteErr] = await tryCatchDbTransaction(db, async (tx) => {
      const [sessionsErr] = await service_readingSession_deleteBookSessions({ db: tx }, args);
      if (sessionsErr) return err(sessionsErr);

      return service_library_deleteBook({ db: tx }, args);
    });

    if (deleteErr) {
      const reason = deleteErr.reason;

      switch (reason) {
        case "library/delete-book/not-found":
          return err({ reason, message: "The server has no such book." });
        case "reading-session/delete-book-sessions/delete-failed":
        case "library/delete-book/delete-failed":
        case "YOU-SHOULD-NOT-SEE-THIS-ERROR-CODE (try-catch-db-transaction)":
          return err({ reason, message: "The book cannot be deleted." });
        default:
          return exhaustiveGuard(reason);
      }
    }

    // The book is gone, so a failed file delete only leaves an unreachable file. A later upload of
    // the same PDF writes to the same key.
    const [storageErr] = await service_storage_deleteObject({ key: bookFile_key(auth.userId, input.contentHash) });
    if (storageErr) console.error("orpc_deleteBook left the PDF in storage", storageErr.reason);

    return ok(undefined);
  });

export const orpc_listShelves = procedure_protected
  .route({ method: "GET" })
  .handler(async ({ context: { auth, db } }) => {
    const [listErr, result] = await service_shelf_list({ db }, { userId: auth.userId });

    if (listErr) {
      const reason = listErr.reason;

      switch (reason) {
        case "shelf/list/load-failed":
          return err({ reason, message: "Your shelves cannot be loaded." });
        default:
          return exhaustiveGuard(reason);
      }
    }

    return ok(result);
  });

export const orpc_createShelf = procedure_protected
  .input(schema_createShelf)
  .handler(async ({ context: { auth, db }, input }) => {
    const [createErr, result] = await service_shelf_create({ db }, { userId: auth.userId, name: input.name });

    if (createErr) {
      const reason = createErr.reason;

      switch (reason) {
        case "shelf/create/insert-failed":
          return err({ reason, message: "The shelf cannot be created." });
        default:
          return exhaustiveGuard(reason);
      }
    }

    return ok(result);
  });

export const orpc_renameShelf = procedure_protected
  .input(schema_renameShelf)
  .handler(async ({ context: { auth, db }, input }) => {
    const [renameErr] = await service_shelf_rename({ db }, { userId: auth.userId, id: input.id, name: input.name });

    if (renameErr) {
      const reason = renameErr.reason;

      switch (reason) {
        case "shelf/rename/not-found":
          return err({ reason, message: "The shelf no longer exists." });
        case "shelf/rename/update-failed":
          return err({ reason, message: "The shelf cannot be renamed." });
        default:
          return exhaustiveGuard(reason);
      }
    }

    return ok(undefined);
  });

export const orpc_reorderShelves = procedure_protected
  .input(schema_reorderShelves)
  .handler(async ({ context: { auth, db }, input }) => {
    const [reorderErr] = await tryCatchDbTransaction(db, (tx) =>
      service_shelf_reorder({ db: tx }, { userId: auth.userId, ids: input.ids }),
    );

    if (reorderErr) {
      const reason = reorderErr.reason;

      switch (reason) {
        case "shelf/reorder/stale-list":
          return err({ reason, message: "Your shelves changed on another device. Reload and try again." });
        case "shelf/reorder/load-failed":
        case "shelf/reorder/update-failed":
        case "YOU-SHOULD-NOT-SEE-THIS-ERROR-CODE (try-catch-db-transaction)":
          return err({ reason, message: "The shelves cannot be reordered." });
        default:
          return exhaustiveGuard(reason);
      }
    }

    return ok(undefined);
  });

// Moves the shelf's books to "Unsorted", then deletes the shelf.
export const orpc_deleteShelf = procedure_protected
  .input(schema_deleteShelf)
  .handler(async ({ context: { auth, db }, input }) => {
    const [deleteErr] = await tryCatchDbTransaction(db, async (tx) => {
      const [clearErr] = await service_library_clearShelf({ db: tx }, { userId: auth.userId, shelfId: input.id });
      if (clearErr) return err(clearErr);

      return service_shelf_delete({ db: tx }, { userId: auth.userId, id: input.id });
    });

    if (deleteErr) {
      const reason = deleteErr.reason;

      switch (reason) {
        case "shelf/delete/not-found":
          return err({ reason, message: "The shelf no longer exists." });
        case "library/clear-shelf/update-failed":
        case "shelf/delete/delete-failed":
        case "YOU-SHOULD-NOT-SEE-THIS-ERROR-CODE (try-catch-db-transaction)":
          return err({ reason, message: "The shelf cannot be deleted." });
        default:
          return exhaustiveGuard(reason);
      }
    }

    return ok(undefined);
  });

export const orpc_setBookShelf = procedure_protected
  .input(schema_setBookShelf)
  .handler(async ({ context: { auth, db }, input }) => {
    const [setErr] = await service_library_setBookShelf(
      { db },
      { userId: auth.userId, contentHash: input.contentHash, shelfId: input.shelfId },
    );

    if (setErr) {
      const reason = setErr.reason;

      switch (reason) {
        case "library/set-book-shelf/shelf-not-found":
          return err({ reason, message: "The shelf no longer exists." });
        case "library/set-book-shelf/book-not-found":
          return err({ reason, message: "The server has no such book." });
        case "library/set-book-shelf/load-failed":
        case "library/set-book-shelf/update-failed":
          return err({ reason, message: "The book cannot be moved." });
        default:
          return exhaustiveGuard(reason);
      }
    }

    return ok(undefined);
  });

export const orpc_editBook = procedure_protected
  .input(schema_editBook)
  .handler(async ({ context: { auth, db }, input }) => {
    const [editErr] = await service_library_editBook({ db }, { userId: auth.userId, ...input });

    if (editErr) {
      const reason = editErr.reason;

      switch (reason) {
        case "library/edit-book/not-found":
          return err({ reason, message: "The server has no such book." });
        case "library/edit-book/update-failed":
          return err({ reason, message: "The book cannot be saved." });
        default:
          return exhaustiveGuard(reason);
      }
    }

    return ok(undefined);
  });

export const orpc_getLibraryLook = procedure_protected
  .route({ method: "GET" })
  .handler(async ({ context: { auth, db } }) => {
    const [getErr, result] = await service_libraryLook_get({ db }, { userId: auth.userId });

    if (getErr) {
      const reason = getErr.reason;

      switch (reason) {
        case "library-look/get/load-failed":
          return err({ reason, message: "Your library look cannot be loaded." });
        default:
          return exhaustiveGuard(reason);
      }
    }

    return ok(result);
  });

export const orpc_saveLibraryLook = procedure_protected
  .input(schema_saveLibraryLook)
  .handler(async ({ context: { auth, db }, input }) => {
    const [saveErr] = await service_libraryLook_save({ db }, { userId: auth.userId, look: input });

    if (saveErr) {
      const reason = saveErr.reason;

      switch (reason) {
        case "library-look/save/upsert-failed":
          return err({ reason, message: "Your library look cannot be saved." });
        default:
          return exhaustiveGuard(reason);
      }
    }

    return ok(undefined);
  });

export const router_library = {
  createShelf: orpc_createShelf,
  deleteBook: orpc_deleteBook,
  deleteShelf: orpc_deleteShelf,
  editBook: orpc_editBook,
  finishUpload: orpc_finishUpload,
  getDownloadUrl: orpc_getDownloadUrl,
  getLastRead: orpc_getLastRead,
  getLibraryLook: orpc_getLibraryLook,
  listBookSpots: orpc_listBookSpots,
  listBooks: orpc_listBooks,
  listShelves: orpc_listShelves,
  renameShelf: orpc_renameShelf,
  reorderShelves: orpc_reorderShelves,
  saveLibraryLook: orpc_saveLibraryLook,
  setBookShelf: orpc_setBookShelf,
  startUpload: orpc_startUpload,
};
