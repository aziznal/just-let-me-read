import type { Schema_Book } from "@jlmr/shared/modules/library/schemas/book";
import { Link } from "@tanstack/react-router";

type ContinueReadingRowProps = {
  book: Pick<Schema_Book, "contentHash" | "title">;
  page: number;
  /** Null when the spot is this browser's. */
  deviceName: string | null;
};

export function ContinueReadingRow({ book, page, deviceName }: ContinueReadingRowProps) {
  return (
    <Link
      to="/reader/$contentHash"
      params={{ contentHash: book.contentHash }}
      className="flex flex-col gap-1 border-b border-border bg-surface px-4 py-3.5 hover:opacity-90"
    >
      <span className="text-small font-semibold text-muted uppercase">Continue reading</span>
      <span className="flex items-center gap-4">
        <span className="flex-1 truncate text-heading4">{book.title}</span>
        <span className="text-muted">
          p. {page + 1} · {deviceName === null ? "in this browser" : `on ${deviceName}`}
        </span>
      </span>
    </Link>
  );
}
