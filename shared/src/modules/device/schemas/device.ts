import { z } from "zod";

import { constants_textLength } from "../../../constants/text-length";

export const schema_device = z.object({
  id: z.uuid().brand<"device-id">(),
  /** Shown wherever the app says which device read a book, such as "last read on Tablet". */
  name: z.string().min(1).max(constants_textLength.NAME),
});
export type Schema_Device = z.infer<typeof schema_device>;

export const schema_registerDevice = schema_device.pick({ id: true, name: true });
export type Schema_RegisterDevice = z.infer<typeof schema_registerDevice>;
