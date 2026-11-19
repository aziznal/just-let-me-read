import { z } from "zod";

export const schema_user = z.object({
  // better-auth generates 32-character ids.
  id: z.string().min(1).max(64).brand<"user-id">(),
});
export type Schema_User = z.infer<typeof schema_user>;
