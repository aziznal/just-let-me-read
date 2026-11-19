import type { Schema_Book } from "@jlmr/shared/modules/library/schemas/book";
import type { Schema_User } from "@jlmr/shared/modules/auth/schemas/user";

/** Where a user's copy of a book's PDF lives in storage. Derived, never stored (card 03 LS27). */
export function bookFile_key(userId: Schema_User["id"], contentHash: Schema_Book["contentHash"]) {
  return `users/${userId}/books/${contentHash}.pdf`;
}
