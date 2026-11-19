import { schema_saveReadingSessions } from "@jlmr/shared/modules/reading-session/schemas/reading-session";
import { err, exhaustiveGuard, ok } from "@jlmr/shared/result";

import { procedure_protected } from "#/integrations/orpc/procedure.ts";
import { tryCatchDbTransaction } from "#/lib/try-catch-db.ts";
import { service_device_get } from "#/modules/device/services/get-device.ts";
import { service_library_saveBooks } from "#/modules/library/services/save-library-books.ts";

import { service_readingSession_save } from "./services/save-reading-sessions";

export const orpc_saveReadingSessions = procedure_protected
  .input(schema_saveReadingSessions)
  .handler(async ({ context: { auth, db }, input }) => {
    // The books and the sessions land together, so a failed session never leaves stray books.
    const [saveErr] = await tryCatchDbTransaction(db, async (tx) => {
      const [deviceErr] = await service_device_get({ db: tx }, { userId: auth.userId, deviceId: input.deviceId });
      if (deviceErr) return err(deviceErr);

      const [booksErr] = await service_library_saveBooks(
        { db: tx },
        { userId: auth.userId, books: input.sessions.map((session) => session.book) },
      );
      if (booksErr) return err(booksErr);

      return service_readingSession_save(
        { db: tx },
        { userId: auth.userId, deviceId: input.deviceId, sessions: input.sessions },
      );
    });

    if (saveErr) {
      const reason = saveErr.reason;

      switch (reason) {
        case "device/get/not-found":
          return err({ reason, message: "This device is not registered with the server." });
        case "device/get/load-failed":
        case "library/save-books/insert-failed":
        case "reading-session/save/upsert-failed":
        case "YOU-SHOULD-NOT-SEE-THIS-ERROR-CODE (try-catch-db-transaction)":
          return err({ reason, message: "The reading sessions cannot be saved." });
        default:
          return exhaustiveGuard(reason);
      }
    }

    return ok(undefined);
  });

export const router_readingSession = {
  save: orpc_saveReadingSessions,
};
