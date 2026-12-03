import { CoverStyles } from "@jlmr/shared/modules/library/types/cover-style";
import { CoverTitlePositions, type CoverTitlePosition } from "@jlmr/shared/modules/library/types/cover-title-position";

import { constants_bookFont } from "../constants.ts";
import { useLibraryLook } from "../hooks/use-library-look.ts";
import { type LibraryBook, libraryBook_colors, libraryBook_progress, libraryBook_state } from "@jlmr/shared/modules/library/library-book";
import { BookProgressStates } from "@jlmr/shared/modules/library/types/book-progress-state";

const JUSTIFY: Record<CoverTitlePosition, string> = {
  [CoverTitlePositions.Top]: "justify-start",
  [CoverTitlePositions.Center]: "justify-center",
  [CoverTitlePositions.Bottom]: "justify-end",
};

type BookCoverProps = {
  book: LibraryBook;
  /** `thumb` draws only the colors, for covers too small to read. */
  size?: "thumb" | "full";
  className?: string;
};

/**
 * A cover drawn from the title in CSS alone, so a library of any size loads no images. The title
 * scales with the cover's width through container query units.
 */
export function BookCover({ book, size = "full", className = "" }: BookCoverProps) {
  const look = useLibraryLook();
  const colors = libraryBook_colors(book, look);
  const full = size === "full";
  const title = (
    <span className="line-clamp-5 font-semibold break-words" style={{ fontSize: "clamp(6px, 11cqw, 26px)", lineHeight: 1.15 }}>
      {book.title}
    </span>
  );

  return (
    <div
      className={`relative flex aspect-[2/3] shrink-0 flex-col overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,0.2),0_6px_16px_-6px_rgba(0,0,0,0.35)] ${book.uploaded ? "" : "opacity-40 grayscale"} ${className}`}
      style={{
        containerType: "inline-size",
        borderRadius: look.cornerRadius,
        fontFamily: constants_bookFont.FAMILIES[look.font],
        color: colors.ink,
        background:
          look.coverStyle === CoverStyles.Cloth
            ? `linear-gradient(90deg, ${colors.clothDark} 0 5%, rgba(255,255,255,0.12) 5% 6.5%, ${colors.cloth} 6.5%)`
            : colors.cloth,
      }}
    >
      {full && look.coverStyle === CoverStyles.Cloth && (
        <div className={`flex flex-1 flex-col gap-[6cqw] py-[9cqw] pr-[8cqw] pl-[13cqw] ${JUSTIFY[look.titlePosition]}`}>
          {title}
          <span className="h-px w-1/3 bg-current opacity-50" />
        </div>
      )}
      {full && look.coverStyle === CoverStyles.Band && (
        <div className={`flex flex-1 flex-col py-[12cqw] ${JUSTIFY[look.titlePosition]}`}>
          <div className="px-[9cqw] py-[7cqw]" style={{ background: colors.ink, color: colors.cloth }}>
            {title}
          </div>
        </div>
      )}
      {full && look.coverStyle === CoverStyles.Minimal && (
        <div className={`flex flex-1 flex-col p-[10cqw] ${JUSTIFY[look.titlePosition]}`}>
          <span className="line-clamp-4 break-words" style={{ fontSize: "clamp(5px, 9cqw, 20px)", lineHeight: 1.2 }}>
            {book.title}
          </span>
        </div>
      )}
      {full && look.coverStyle === CoverStyles.Frame && (
        <div
          className={`m-[7cqw] flex flex-1 flex-col items-center p-[7cqw] text-center ${JUSTIFY[look.titlePosition]}`}
          style={{ border: `1px solid ${colors.trim}`, outline: `1px solid ${colors.trim}`, outlineOffset: "-4cqw" }}
        >
          {title}
        </div>
      )}
      {full && look.showRibbon && libraryBook_state(book) === BookProgressStates.Reading && (
        <span
          aria-hidden
          className="absolute top-0 right-[12cqw] w-[9cqw] bg-ribbon"
          style={{
            // The ribbon hangs lower the further the reader got.
            height: `${18 + (libraryBook_progress(book) ?? 0) * 50}%`,
            clipPath: "polygon(0 0, 100% 0, 100% 100%, 50% 85%, 0 100%)",
          }}
        />
      )}
    </div>
  );
}
