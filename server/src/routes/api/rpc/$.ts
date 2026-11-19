import { createFileRoute } from "@tanstack/react-router";
import { RPCHandler } from "@orpc/server/fetch";

import { router } from "#/integrations/orpc/router.ts";

const handler = new RPCHandler(router);

export const Route = createFileRoute("/api/rpc/$")({
  server: {
    handlers: {
      ANY: async ({ request }) => {
        const { response } = await handler.handle(request, { prefix: "/api/rpc", context: { headers: request.headers } });
        return response ?? new Response("Not found", { status: 404 });
      },
    },
  },
});
