import {
  schema_finishUpload,
  schema_getDownloadUrl,
  schema_listBookSpots,
  schema_startUpload,
} from "@jlmr/shared/modules/library/schemas/book";
import { err, exhaustiveGuard, ok } from "@jlmr/shared/result";

import { procedure_protected } from "#/integrations/orpc/procedure.ts";
import { service_library_finishUpload } from "#/modules/library/services/finish-library-upload.ts";
import { service_library_getDownloadUrl } from "#/modules/library/services/get-library-download-url.ts";
import { service_library_listBooks } from "#/modules/library/services/list-library-books.ts";
import { service_library_startUpload } from "#/modules/library/services/start-library-upload.ts";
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

export const router_library = {
  finishUpload: orpc_finishUpload,
  getDownloadUrl: orpc_getDownloadUrl,
  getLastRead: orpc_getLastRead,
  listBookSpots: orpc_listBookSpots,
  listBooks: orpc_listBooks,
  startUpload: orpc_startUpload,
};
