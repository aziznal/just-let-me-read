import { ORPCError, os } from "@orpc/server";

import { auth } from "#/integrations/better-auth/auth.ts";
import { schema_user } from "@jlmr/shared/modules/auth/schemas/user";

// Docs: https://www.better-auth.com/docs/concepts/session-management#get-session
export const middleware_auth = os.$context<{ headers: Headers }>().middleware(async ({ context, next }) => {
  const session = await auth.api.getSession({ headers: context.headers });
  if (!session) throw new ORPCError("UNAUTHORIZED");

  return next({ context: { auth: { userId: schema_user.shape.id.parse(session.user.id) } } });
});
