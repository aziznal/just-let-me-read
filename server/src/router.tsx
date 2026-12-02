import { QueryClientProvider } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";

import { queryClient_create } from "#/integrations/tanstack-query/query-client.ts";

import { routeTree } from "./routeTree.gen";

export function getRouter() {
  const queryClient = queryClient_create();
  return createRouter({
    routeTree,
    scrollRestoration: true,
    context: { queryClient },
    Wrap: ({ children }) => <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>,
  });
}
