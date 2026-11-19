import { expo } from "@better-auth/expo";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";

import { db } from "#/integrations/drizzle/drizzle-client.ts";
import { env } from "#/lib/env.ts";
import { table_account, table_session, table_user, table_verification } from "#/modules/auth/db/index.ts";

// Docs: https://www.better-auth.com/docs/installation
export const auth = betterAuth({
  secret: env.BETTER_AUTH_SECRET,
  baseURL: env.BETTER_AUTH_URL,
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: { user: table_user, session: table_session, account: table_account, verification: table_verification },
  }),
  // PROJECT.md D14 and D15.
  emailAndPassword: { enabled: true, disableSignUp: !env.SIGNUP_ENABLED },
  // The Expo app sends its URL scheme as the origin. The scheme is set in the app's app.json.
  // Docs: https://www.better-auth.com/docs/integrations/expo
  plugins: [expo()],
  trustedOrigins: ["justletmeread://"],
});
