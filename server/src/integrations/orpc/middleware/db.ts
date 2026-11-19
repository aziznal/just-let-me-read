import { os } from "@orpc/server";

import { db } from "#/integrations/drizzle/drizzle-client.ts";

export const middleware_db = os.middleware(async ({ next }) => next({ context: { db } }));
