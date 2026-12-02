import { createORPCClient } from "@orpc/client";
import { RPCLink } from "@orpc/client/fetch";
import type { RouterClient } from "@orpc/server";

import type { Router } from "./router.ts";

// The browser client for the web app. The page and the API share one origin, so the browser sends
// the session cookie by itself. The URL is read per call, because `window` exists only in the browser.
// Docs: https://orpc.dev/docs/client/client-side
const link = new RPCLink({ url: () => `${window.location.origin}/api/rpc` });

export const orpcClient: RouterClient<Router> = createORPCClient(link);
