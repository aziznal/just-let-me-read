import { CoverStyles } from "@jlmr/shared/modules/library/types/cover-style";
import { CoverTitlePositions, type CoverTitlePosition } from "@jlmr/shared/modules/library/types/cover-title-position";
import { SpineTitleDirections } from "@jlmr/shared/modules/library/types/spine-title-direction";

import { JlmrIconCircleCheck } from "#/lib/design-tokens/icons/JlmrIconCircleCheck.tsx";

import { constants_bookFont, constants_bookSpine } from "../constants.ts";
import { useLibraryLook } from "../hooks/use-library-look.ts";
import { type LibraryBook, libraryBook_colors, libraryBook_spineSize, libraryBook_state } from "@jlmr/shared/modules/library/library-book";
import { BookProgressStates } from "@jlmr/shared/modules/library/types/book-progress-state";

const ALIGN: Record<CoverTitlePosition, string> = {
  [CoverTitlePositions.Top]: "items-start",
  [CoverTitlePositions.Center]: "items-center",
  [CoverTitlePositions.Bottom]: "items-end",
};

/**
 * How many lines a spine title takes, and at what size. A title wraps onto another line only
 * while the spine is thick enough to keep the font readable.
 */
function bookSpine_titleFit(title: string, width: number, height: number, scale: number) {
  const across = width - 6;
  const along = height * constants_bookSpine.TITLE_SHARE;
  let lines = 1;
  let font = Math.max(Math.min(width * 0.42, constants_bookSpine.MAX_FONT * scale), constants_bookSpine.MIN_FONT);
  while (lines < constants_bookSpine.MAX_LINES && (title.length * font * constants_bookSpine.CHAR_WIDTH) / lines > along) {
    const wider = Math.min(font, across / ((lines + 1) * constants_bookSpine.LINE_HEIGHT));
    if (wider < constants_bookSpine.MIN_FONT) break;
    lines += 1;
    font = wider;
  }
  return { lines, font };
}

/** A book seen spine out on a shelf. */
export function BookSpine({ book }: { book: LibraryBook }) {
  const look = useLibraryLook();
  const colors = libraryBook_colors(book, look);
  const { width, height } = libraryBook_spineSize(book, look);
  const state = libraryBook_state(book);
  const fit = bookSpine_titleFit(book.title, width, height, look.bookScale);
  const label = look.coverStyle === CoverStyles.Band;

  return (
    <div
      className="relative flex shrink-0 justify-center overflow-visible"
      style={{
        width,
        height,
        borderRadius: Math.min(look.cornerRadius, 3),
        fontFamily: constants_bookFont.FAMILIES[look.font],
        color: colors.ink,
        background: `linear-gradient(90deg, ${colors.clothDark}, ${colors.cloth} 22%, ${colors.cloth} 70%, ${colors.clothDark})`,
        boxShadow: "inset 0 0 0 0.5px rgba(0,0,0,0.25), 2px 0 3px -1px rgba(0,0,0,0.25)",
        opacity: book.uploaded ? 1 : 0.45,
      }}
    >
      {(look.coverStyle === CoverStyles.Cloth || look.coverStyle === CoverStyles.Frame) && (
        <>
          <span aria-hidden className="absolute inset-x-0 top-[7%] h-[3px] border-y" style={{ borderColor: colors.trim }} />
          <span aria-hidden className="absolute inset-x-0 bottom-[7%] h-[3px] border-y" style={{ borderColor: colors.trim }} />
        </>
      )}
      <span className={`absolute inset-x-0 top-[14%] bottom-[14%] flex justify-center ${ALIGN[look.titlePosition]}`}>
        <span
          // The band style draws the title on a solid label, like a library sticker.
          className={`overflow-hidden font-semibold break-words ${label ? "rounded-[2px] px-[3px] py-[6px]" : ""}`}
          style={{
            writingMode: "vertical-rl",
            transform: look.spineTitleDirection === SpineTitleDirections.Up ? "rotate(180deg)" : undefined,
            fontSize: fit.font,
            lineHeight: constants_bookSpine.LINE_HEIGHT,
            maxHeight: "100%",
            // Line clamping counts lines along the block axis, which runs across the spine here.
            display: "-webkit-box",
            WebkitBoxOrient: "block-axis",
            WebkitLineClamp: fit.lines,
            ...(label ? { background: colors.ink, color: colors.cloth } : {}),
          }}
        >
          {book.title}
        </span>
      </span>
      {look.showRibbon && state === BookProgressStates.Reading && (
        <span
          aria-hidden
          className="absolute left-1/2 w-[5px] -translate-x-1/2 bg-ribbon"
          style={{
            top: -8 * look.bookScale,
            height: 14 * look.bookScale,
            clipPath: "polygon(0 0, 100% 0, 100% 100%, 50% 80%, 0 100%)",
          }}
        />
      )}
      {state === BookProgressStates.Finished && (
        <span aria-hidden className="absolute bottom-[2%] scale-75" style={{ color: colors.trim }}>
          <JlmrIconCircleCheck size="small" />
        </span>
      )}
    </div>
  );
}
