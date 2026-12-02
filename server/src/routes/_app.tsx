import { schema_user } from "@jlmr/shared/modules/auth/schemas/user";
import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";

import { authClient } from "#/integrations/better-auth/client.ts";

// Every signed-in page sits under this layout. The pages read the browser's device id and saved
// spots from localStorage, so they render in the browser only, and the session check runs there.
// A signed-out visitor goes to sign in before any page query fires.
// Docs: https://tanstack.com/start/latest/docs/framework/react/guide/selective-ssr
export const Route = createFileRoute("/_app")({
  ssr: false,
  beforeLoad: async () => {
    const { data } = await authClient.getSession();
    const userId = schema_user.shape.id.safeParse(data?.user.id);
    if (!userId.success) throw redirect({ to: "/sign-in" });
    return { userId: userId.data };
  },
  component: Outlet,
});
