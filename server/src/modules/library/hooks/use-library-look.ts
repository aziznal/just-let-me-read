import { schema_libraryLook, type Schema_LibraryLook } from "@jlmr/shared/modules/library/schemas/library-look";
import { createContext, useContext } from "react";

// Covers and spines sit deep inside each view, so the look reaches them through context.
export const LibraryLookContext = createContext<Schema_LibraryLook>(schema_libraryLook.parse({}));

export function useLibraryLook(): Schema_LibraryLook {
  return useContext(LibraryLookContext);
}
