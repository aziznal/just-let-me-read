import { Progress } from "@base-ui/react/progress";

import { JlmrIconBookmark } from "#/lib/design-tokens/icons/JlmrIconBookmark.tsx";
import { JlmrIconBookOpen } from "#/lib/design-tokens/icons/JlmrIconBookOpen.tsx";
import { JlmrIconCircleCheck } from "#/lib/design-tokens/icons/JlmrIconCircleCheck.tsx";
import { JlmrIconHourglass } from "#/lib/design-tokens/icons/JlmrIconHourglass.tsx";

import { type LibraryBook, libraryBook_pagesLeft, libraryBook_percent, libraryBook_state } from "@jlmr/shared/modules/library/library-book";
import { BookProgressStates } from "@jlmr/shared/modules/library/types/book-progress-state";

/** One line with an icon, holding only what helps the reader pick the next book. */
export function BookStatus({ book, className = "" }: { book: LibraryBook; className?: string }) {
  const state = libraryBook_state(book);
  return (
    <span className={`flex items-center gap-1.5 text-small text-muted ${className}`}>
      {!book.uploaded && (
        <>
          <JlmrIconHourglass size="small" /> Not uploaded yet
        </>
      )}
      {book.uploaded && state === BookProgressStates.Reading && (
        <>
          <span className="text-accent">
            <JlmrIconBookOpen size="small" />
          </span>
          {libraryBook_percent(book)} · {libraryBook_pagesLeft(book)} pages left
        </>
      )}
      {book.uploaded && state === BookProgressStates.Unread && (
        <>
          <JlmrIconBookmark size="small" /> {book.pageCount} pages
        </>
      )}
      {book.uploaded && state === BookProgressStates.Finished && (
        <>
          <JlmrIconCircleCheck size="small" /> Finished
        </>
      )}
    </span>
  );
}

/** From 0 to 1. */
export function BookProgressBar({ value, className = "" }: { value: number; className?: string }) {
  return (
    <Progress.Root value={value * 100} className={className}>
      <Progress.Track className="block h-1 overflow-hidden rounded-full bg-foreground/10">
        <Progress.Indicator className="block bg-accent transition-[width] duration-normal" />
      </Progress.Track>
    </Progress.Root>
  );
}
