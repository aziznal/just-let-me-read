import { QueryClient } from "@tanstack/react-query";

// Docs: https://tanstack.com/query/latest/docs/framework/react/reference/QueryClient
export function queryClient_create() {
  return new QueryClient({
    defaultOptions: {
      // A failed request shows its error after one retry, so a down server is reported quickly.
      queries: { retry: 1 },
    },
  });
}
