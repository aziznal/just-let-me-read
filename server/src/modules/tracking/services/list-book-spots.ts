import type { Schema_ListBookSpots } from "@jlmr/shared/modules/library/schemas/book";
import { constants_bookSpots } from "@jlmr/shared/modules/tracking/constants";
import { err, ok, tryCatch } from "@jlmr/shared/result";

import type { orpcClient } from "#/integrations/orpc/client.ts";
import { withTimeout } from "#/lib/with-timeout.ts";

/** Each device's spot in the book, from the server, newest device first. */
export async function service_bookSpots_list(
  ctx: { orpc: typeof orpcClient },
  args: { contentHash: Schema_ListBookSpots["contentHash"] },
) {
  const [requestError, result] = await tryCatch(() =>
    withTimeout(constants_bookSpots.REQUEST_TIMEOUT_MS, (signal) =>
      ctx.orpc.library.listBookSpots({ contentHash: args.contentHash }, { signal }),
    ),
  );
  // A timeout lands here too.
  if (requestError) return err({ reason: "book-spots/list/request-failed" });
  const [listError, data] = result;
  if (listError) return err({ reason: "book-spots/list/rejected" });

  return ok(data);
}
