import { createEnv } from "@t3-oss/env-core";
import { z } from "zod";

// Expo writes each EXPO_PUBLIC_ value into the bundle at build time, and only for a direct
// process.env.EXPO_PUBLIC_X read, so runtimeEnv names every variable.
//
// Docs: https://docs.expo.dev/guides/environment-variables/
export const env = createEnv({
  clientPrefix: "EXPO_PUBLIC_",
  client: {
    EXPO_PUBLIC_API_URL: z.url(),
  },
  runtimeEnv: {
    EXPO_PUBLIC_API_URL: process.env.EXPO_PUBLIC_API_URL,
  },
  emptyStringAsUndefined: true,
});
