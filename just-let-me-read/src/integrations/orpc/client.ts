import { createORPCClient } from "@orpc/client";
import { RPCLink } from "@orpc/client/fetch";
import type { RouterClient } from "@orpc/server";
// A type-only import, so no server code reaches the phone bundle (PROJECT.md D11).
import type { Router } from "server/router";

import { authClient } from "@/integrations/better-auth/client";
import { env } from "@/lib/env";

// React Native keeps no cookie jar for the server, so each call sends the session cookie that
// the auth client stored.
// Docs: https://orpc.dev/docs/client/client-side
const link = new RPCLink({
  url: `${env.EXPO_PUBLIC_API_URL}/api/rpc`,
  headers: async () => ({ cookie: await authClient.getCookie() }),
});

export const orpcClient: RouterClient<Router> = createORPCClient(link);
