import type { Schema_LibraryLook } from "@jlmr/shared/modules/library/schemas/library-look";
import { createContext, useContext } from "react";
import { constants_libraryLook } from "@jlmr/shared/modules/library/constants";

// Covers and spines sit deep inside each view, so the look reaches them through context.
export const LibraryLookContext = createContext<Schema_LibraryLook>(constants_libraryLook.DEFAULT);

export function useLibraryLook(): Schema_LibraryLook {
  return useContext(LibraryLookContext);
}
