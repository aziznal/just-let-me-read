import { z } from "zod";

import { constants_textLength } from "../../../constants/text-length";

/** A shelf the reader named. Each book sits on at most one shelf (card 11 LMD9). */
export const schema_shelf = z.object({
  id: z.uuid().brand<"shelf-id">(),
  name: z.string().trim().min(1).max(constants_textLength.NAME),
  /** Shelves show in ascending position. */
  position: z.int().min(0),
});
export type Schema_Shelf = z.infer<typeof schema_shelf>;

export const schema_createShelf = schema_shelf.pick({ name: true });
export type Schema_CreateShelf = z.infer<typeof schema_createShelf>;

export const schema_renameShelf = schema_shelf.pick({ id: true, name: true });
export type Schema_RenameShelf = z.infer<typeof schema_renameShelf>;

/** Every shelf id of the reader, in the new order. */
export const schema_reorderShelves = z.object({ ids: z.array(schema_shelf.shape.id).max(200) });
export type Schema_ReorderShelves = z.infer<typeof schema_reorderShelves>;

export const schema_deleteShelf = schema_shelf.pick({ id: true });
export type Schema_DeleteShelf = z.infer<typeof schema_deleteShelf>;
