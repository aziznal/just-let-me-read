import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

import type { LibraryBook } from "@jlmr/shared/modules/library/library-book";

/** Opens a book. A book whose PDF has not reached the server opens nothing. */
export function BookLink({
  book,
  className,
  children,
}: {
  book: LibraryBook;
  className?: string;
  children: ReactNode;
}) {
  if (!book.uploaded) {
    return (
      <div className={className}>
        {children}
      </div>
    );
  }
  return (
    // draggable={false} stops the browser's own link drag, so a drag-scrolled row scrolls instead.
    <Link
      to="/reader/$contentHash"
      params={{ contentHash: book.contentHash }}
      className={className}
      draggable={false}
    >
      {children}
    </Link>
  );
}
