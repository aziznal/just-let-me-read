/** A new book id, before `schema_libraryBook` brands it. Unique enough for one device's library: the time plus a random suffix. */
export function libraryBook_newId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}
