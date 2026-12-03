import { schema_libraryLook } from "@jlmr/shared/modules/library/schemas/library-look";
import { err, ok, tryCatch } from "@jlmr/shared/result";

import type { orpcClient } from "@/integrations/orpc/client";

/** The user's books, shelves and library look from the server, in parallel. */
export async function service_serverLibrary_load(ctx: { orpc: typeof orpcClient }) {
  const [requestError, answers] = await tryCatch(() =>
    Promise.all([ctx.orpc.library.listBooks(), ctx.orpc.library.listShelves(), ctx.orpc.library.getLibraryLook()]),
  );
  if (requestError) return err({ reason: "server-library/load/request-failed" });
  const [[booksRejected, listed], [shelvesRejected, shelves], [lookRejected, look]] = answers;
  if (booksRejected || shelvesRejected) return err({ reason: "server-library/load/rejected" });

  // A look that fails to load falls back to the defaults. The books matter more than their look.
  return ok({
    books: listed.books,
    shelves: shelves.shelves,
    look: lookRejected ? schema_libraryLook.parse({}) : look.look,
  });
}
