import { okOrThrow } from "@jlmr/shared/result";
import { queryOptions } from "@tanstack/react-query";

import { orpcClient } from "#/integrations/orpc/client.ts";

// Docs: https://tanstack.com/query/latest/docs/framework/react/guides/query-options

export function clientFn_listBooks() {
  return queryOptions({
    queryKey: ["library", "listBooks"],
    queryFn: async ({ signal }) => okOrThrow(await orpcClient.library.listBooks(undefined, { signal })),
  });
}

export function clientFn_getLastRead() {
  return queryOptions({
    queryKey: ["library", "getLastRead"],
    queryFn: async ({ signal }) => okOrThrow(await orpcClient.library.getLastRead(undefined, { signal })),
  });
}
