import { os } from "@orpc/server";

import { middleware_auth } from "./middleware/auth.ts";
import { middleware_db } from "./middleware/db.ts";

// The RPC route puts the request headers on the context, so a middleware can read the session.
const procedure_base = os.$context<{ headers: Headers }>().use(middleware_db);

export const procedure_public = procedure_base;
export const procedure_protected = procedure_base.use(middleware_auth);
