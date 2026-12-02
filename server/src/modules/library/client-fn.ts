import { okOrThrow } from "@jlmr/shared/result";
import type { Schema_DeleteBook, Schema_EditBook, Schema_SetBookShelf } from "@jlmr/shared/modules/library/schemas/book";
import type { Schema_SaveLibraryLook } from "@jlmr/shared/modules/library/schemas/library-look";
import type {
  Schema_CreateShelf,
  Schema_DeleteShelf,
  Schema_RenameShelf,
  Schema_ReorderShelves,
} from "@jlmr/shared/modules/library/schemas/shelf";
import { mutationOptions, queryOptions } from "@tanstack/react-query";

import { orpcClient } from "#/integrations/orpc/client.ts";

// Docs: https://tanstack.com/query/latest/docs/framework/react/guides/query-options

export function clientFn_listBooks() {
  return queryOptions({
    queryKey: ["library", "listBooks"],
    queryFn: async ({ signal }) => okOrThrow(await orpcClient.library.listBooks(undefined, { signal })),
  });
}

export function clientFn_getLastRead() {
  return queryOptions({
    queryKey: ["library", "getLastRead"],
    queryFn: async ({ signal }) => okOrThrow(await orpcClient.library.getLastRead(undefined, { signal })),
  });
}

export function clientFn_deleteBook() {
  return mutationOptions({
    mutationFn: async (input: Schema_DeleteBook) => okOrThrow(await orpcClient.library.deleteBook(input)),
  });
}

export function clientFn_listShelves() {
  return queryOptions({
    queryKey: ["library", "listShelves"],
    queryFn: async ({ signal }) => okOrThrow(await orpcClient.library.listShelves(undefined, { signal })),
  });
}

export function clientFn_createShelf() {
  return mutationOptions({
    mutationFn: async (input: Schema_CreateShelf) => okOrThrow(await orpcClient.library.createShelf(input)),
  });
}

export function clientFn_renameShelf() {
  return mutationOptions({
    mutationFn: async (input: Schema_RenameShelf) => okOrThrow(await orpcClient.library.renameShelf(input)),
  });
}

export function clientFn_reorderShelves() {
  return mutationOptions({
    mutationFn: async (input: Schema_ReorderShelves) => okOrThrow(await orpcClient.library.reorderShelves(input)),
  });
}

export function clientFn_deleteShelf() {
  return mutationOptions({
    mutationFn: async (input: Schema_DeleteShelf) => okOrThrow(await orpcClient.library.deleteShelf(input)),
  });
}

export function clientFn_setBookShelf() {
  return mutationOptions({
    mutationFn: async (input: Schema_SetBookShelf) => okOrThrow(await orpcClient.library.setBookShelf(input)),
  });
}

export function clientFn_editBook() {
  return mutationOptions({
    mutationFn: async (input: Schema_EditBook) => okOrThrow(await orpcClient.library.editBook(input)),
  });
}

export function clientFn_getLibraryLook() {
  return queryOptions({
    queryKey: ["library", "getLibraryLook"],
    queryFn: async ({ signal }) => okOrThrow(await orpcClient.library.getLibraryLook(undefined, { signal })),
  });
}

export function clientFn_saveLibraryLook() {
  return mutationOptions({
    mutationFn: async (input: Schema_SaveLibraryLook) => okOrThrow(await orpcClient.library.saveLibraryLook(input)),
  });
}
