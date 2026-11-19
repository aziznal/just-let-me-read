import type { Schema_ListBookSpots } from "@jlmr/shared/modules/library/schemas/book";
import { err, ok, tryCatch } from "@jlmr/shared/result";

import type { orpcClient } from "@/integrations/orpc/client";

import { constants_bookSpots } from "../constants";

/** Each device's spot in the book, from the server, newest device first. */
export async function service_bookSpots_list(
  ctx: { orpc: typeof orpcClient },
  args: { contentHash: Schema_ListBookSpots["contentHash"] },
) {
  const [requestError, result] = await tryCatch(() =>
    Promise.race([
      ctx.orpc.library.listBookSpots({ contentHash: args.contentHash }),
      new Promise<never>((_, reject) => {
        setTimeout(() => reject(new Error("Timed out")), constants_bookSpots.REQUEST_TIMEOUT_MS);
      }),
    ]),
  );
  // A timeout lands here too. The caller treats both the same: open at this device's spot.
  if (requestError) return err({ reason: "book-spots/list/request-failed" });
  const [listError, data] = result;
  if (listError) return err({ reason: "book-spots/list/rejected" });

  return ok(data);
}
