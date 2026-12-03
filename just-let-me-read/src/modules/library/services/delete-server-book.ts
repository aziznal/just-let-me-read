import type { Schema_DeleteBook } from "@jlmr/shared/modules/library/schemas/book";
import { err, ok, tryCatch } from "@jlmr/shared/result";

import type { orpcClient } from "@/integrations/orpc/client";

/** Deletes a book from the server, so every other device removes its copy on its next sync. */
export async function service_serverLibrary_deleteBook(
  ctx: { orpc: typeof orpcClient },
  args: Schema_DeleteBook,
) {
  const [requestError, answer] = await tryCatch(() => ctx.orpc.library.deleteBook(args));
  if (requestError) return err({ reason: "server-library/delete-book/request-failed" });
  const [rejected] = answer;
  if (rejected) return err({ reason: "server-library/delete-book/rejected" });

  return ok(undefined);
}
