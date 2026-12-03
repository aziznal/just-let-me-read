import { type Schema_LibraryLook, schema_libraryLook } from "@jlmr/shared/modules/library/schemas/library-look";
import { createContext, useContext } from "react";

/** The user's library look, synced per account (card 11 LMD12). The defaults apply until the server answers. */
export const LibraryLookContext = createContext<Schema_LibraryLook>(schema_libraryLook.parse({}));

export function useLibraryLook(): Schema_LibraryLook {
  return useContext(LibraryLookContext);
}
