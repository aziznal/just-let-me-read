import { createEnv } from "@t3-oss/env-core";
import { z } from "zod";

// Add a variable here when the first code that reads it lands.
export const env = createEnv({
  server: {
    JLMR_SERVER_PORT: z.coerce.number().int().positive(),
    DATABASE_URL: z.url(),
    BETTER_AUTH_SECRET: z.string().min(32),
    BETTER_AUTH_URL: z.url(),
    SIGNUP_ENABLED: z.stringbool(),
    JLMR_MINIO_ROOT_USER: z.string().min(1),
    JLMR_MINIO_ROOT_PASSWORD: z.string().min(8),
    JLMR_MINIO_BUCKET: z.string().min(3),
    JLMR_MINIO_URL: z.url(),
    JLMR_MINIO_PUBLIC_URL: z.url(),
  },
  runtimeEnv: process.env,
  emptyStringAsUndefined: true,
});
