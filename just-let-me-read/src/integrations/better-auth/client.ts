import { expoClient } from "@better-auth/expo/client";
import { createAuthClient } from "better-auth/react";
import * as SecureStore from "expo-secure-store";

import { env } from "@/lib/env";

// expoClient keeps the session cookie in SecureStore, Android's encrypted storage.
// Docs: https://www.better-auth.com/docs/integrations/expo
export const authClient = createAuthClient({
  baseURL: env.EXPO_PUBLIC_API_URL,
  plugins: [expoClient({ scheme: "justletmeread", storagePrefix: "jlmr", storage: SecureStore })],
});
