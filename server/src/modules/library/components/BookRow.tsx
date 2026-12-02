import type { Schema_Book } from "@jlmr/shared/modules/library/schemas/book";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

type BookRowProps = {
  title: string;
  pageCount: number | null;
  /** Null hides the label. */
  label: string | null;
  /** Null draws a dimmed row that opens nothing, such as a book whose file is not uploaded yet. */
  contentHash: Schema_Book["contentHash"] | null;
};

export function BookRow({ title, pageCount, label, contentHash }: BookRowProps) {
  const content = (
    <>
      <span className={`flex-1 truncate ${contentHash === null ? "text-faint" : ""}`}>{title}</span>
      {label !== null && <span className="text-small text-faint">{label}</span>}
      {pageCount !== null && <span className="text-muted">{pageCount} p.</span>}
    </>
  );
  return contentHash === null ? (
    <RowFrame>{content}</RowFrame>
  ) : (
    <Link to="/reader/$contentHash" params={{ contentHash }} className="block hover:bg-surface">
      <RowFrame>{content}</RowFrame>
    </Link>
  );
}

function RowFrame({ children }: { children: ReactNode }) {
  return <div className="flex items-center gap-4 border-b border-border px-4 py-3.5">{children}</div>;
}
