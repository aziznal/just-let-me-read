import { tryCatchSync } from "@jlmr/shared/result";
import type { z } from "zod";

/** The stored value, or null when the key is missing, unreadable, or fails the schema. */
export function storedJson_read<Schema extends z.ZodType>(key: string, schema: Schema): z.infer<Schema> | null {
  const [readError, raw] = tryCatchSync(() => window.localStorage.getItem(key));
  if (readError || raw === null) return null;
  const [jsonError, json] = tryCatchSync(() => JSON.parse(raw) as unknown);
  if (jsonError) return null;
  return schema.safeParse(json).data ?? null;
}

/** Returns false when the browser refuses the write, such as a full or blocked storage. */
export function storedJson_write(key: string, value: unknown): boolean {
  const [writeError] = tryCatchSync(() => window.localStorage.setItem(key, JSON.stringify(value)));
  return writeError === null;
}
