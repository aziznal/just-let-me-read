import { createFileRoute } from "@tanstack/react-router";

import { auth } from "#/integrations/better-auth/auth.ts";

// Docs: https://www.better-auth.com/docs/integrations/tanstack
export const Route = createFileRoute("/api/auth/$")({
  server: {
    handlers: {
      GET: ({ request }) => auth.handler(request),
      POST: ({ request }) => auth.handler(request),
    },
  },
});
