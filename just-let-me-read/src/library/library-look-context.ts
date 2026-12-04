import type { Schema_LibraryLook } from "@jlmr/shared/modules/library/schemas/library-look";
import { createContext, useContext } from "react";
import { constants_libraryLook } from "@jlmr/shared/modules/library/constants";

/** The user's library look, synced per account (card 11 LMD12). The defaults apply until the server answers. */
export const LibraryLookContext = createContext<Schema_LibraryLook>(constants_libraryLook.DEFAULT);

export function useLibraryLook(): Schema_LibraryLook {
  return useContext(LibraryLookContext);
}
